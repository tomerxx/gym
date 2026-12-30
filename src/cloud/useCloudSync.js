import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  applyChanges,
  flatten,
  fromDocument,
  getChanges,
  mergeFirstTime,
  toDocument,
  unflatten,
} from './syncData.js';

/*
 * נשמר במכשיר: { signedIn, uid, synced }
 * uid    - החשבון שהנתונים במכשיר שייכים לו, גם אחרי יציאה ממנו
 * synced - הנתונים כפי שהיו בסנכרון האחרון. לפיהם יודעים מה השתנה במכשיר מאז, גם בלי אינטרנט
 */
const STORAGE_KEY = 'home_gym_cloud_v1';
const WRITE_DELAY_MS = 800;

function readRecord() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function updateRecord(changes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readRecord(), ...changes }));
  } catch {
    // האחסון חסום או מלא: ממשיכים לעבוד בלי שמירה
  }
}

const loadFirebase = () => import('./firebase.js');

/**
 * חשבון וסנכרון בין מכשירים.
 * data    - הנתונים הנוכחיים, במבנה של flatten
 * onApply - קבלת נתונים מהחשבון
 * status  - 'signedOut' | 'loading' | 'syncing' | 'synced' | 'offline' | 'error'
 */
export function useCloudSync({ data, onApply }) {
  const [enabled, setEnabled] = useState(() => Boolean(readRecord().signedIn));
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(enabled ? 'loading' : 'signedOut');
  const latest = useRef({});
  latest.current = { data, onApply };
  // פעיל רק אחרי שהתקבלו הנתונים הראשונים מהחשבון
  const pushRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    let stop = () => {};
    loadFirebase()
      .then((firebase) => {
        if (!active) return;
        stop = firebase.watchUser((next) => {
          setUser(next && { uid: next.uid, email: next.email });
          updateRecord({ signedIn: Boolean(next) });
          if (!next) setStatus('signedOut');
        });
      })
      .catch(() => active && setStatus('offline'));
    return () => {
      active = false;
      stop();
    };
  }, [enabled]);

  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return undefined;
    let active = true;
    let stop = () => {};
    let base = null;
    let timer;
    setStatus('syncing');

    const saveBase = (next) => {
      base = next;
      updateRecord({ uid, synced: next });
    };

    loadFirebase().then((firebase) => {
      if (!active) return;

      const push = () => {
        clearTimeout(timer);
        const changes = getChanges(base, flatten(latest.current.data));
        if (Object.keys(changes).length === 0) return;
        setStatus((prev) => (prev === 'offline' ? prev : 'syncing'));
        firebase
          .writeData(uid, toDocument(changes, firebase.REMOVED))
          .catch(() => active && setStatus('error'));
      };

      const receive = (remoteData) => {
        const record = readRecord();
        const local = flatten(latest.current.data);
        const known = base ?? (record.uid === uid ? record.synced : null);
        const belongsToOther = !base && record.uid && record.uid !== uid;
        const remote = remoteData ? fromDocument(remoteData) : {};

        let merged;
        if (!remoteData) merged = local; // חשבון חדש: מה שבמכשיר עולה אליו
        else if (belongsToOther) merged = remote; // לא מערבבים בין חשבונות
        else if (known) merged = applyChanges(remote, getChanges(known, local));
        else merged = mergeFirstTime(remote, local);

        if (Object.keys(getChanges(local, merged)).length > 0) {
          // קודם נשמרים הנתונים ורק אחריהם saveBase. להפך, סגירה באמצע הייתה נראית כמו שינוי במכשיר
          flushSync(() => latest.current.onApply(unflatten(merged)));
        }
        saveBase(remote);
        push();
      };

      stop = firebase.watchData(
        uid,
        ({ data: remoteData, fromCache, pending }) => {
          if (fromCache) setStatus('offline');
          else if (pending) setStatus('syncing');
          else {
            setStatus('synced');
            receive(remoteData);
          }
        },
        () => setStatus('error')
      );
      pushRef.current = () => {
        clearTimeout(timer);
        if (base) timer = setTimeout(push, WRITE_DELAY_MS);
      };
    });

    return () => {
      active = false;
      clearTimeout(timer);
      stop();
      pushRef.current = null;
    };
  }, [uid]);

  const { programs, favoriteIds, hidden, users, listedIds, weights } = data;
  useEffect(() => {
    pushRef.current?.();
  }, [programs, favoriteIds, hidden, users, listedIds, weights]);

  const run = (action) => async (...args) => {
    const firebase = await loadFirebase();
    await firebase[action](...args);
    setEnabled(true);
  };

  return {
    status,
    email: user?.email ?? null,
    logIn: run('logIn'),
    register: run('register'),
    resetPassword: async (email) => (await loadFirebase()).resetPassword(email),
    logOut: async () => (await loadFirebase()).logOut(),
  };
}
