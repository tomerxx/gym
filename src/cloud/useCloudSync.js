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

const FAST_WRITE_DELAY_MS = 150; // בזמן שידור לטלוויזיה

/*
 * שידור מהטלפון לטלוויזיה: { id, at, broadcastId, view } בשדה remote, והטלוויזיה מאשרת שקיבלה
 * ב-remoteAck. שני השדות באותו מסמך של הנתונים, ו-fromDocument מתעלם מהם.
 */
const SEND_TIMEOUT_MS = 8000;
const REMOTE_MAX_AGE_MS = 5 * 60 * 1000; // טלוויזיה שנפתחת אחר כך לא תפעיל שידור ישן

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
 * onRemote - קבלת מה שמשודר מהטלפון. בלי הפונקציה הזאת המכשיר לא מקבל שידורים
 * fast    - שינויים בנתונים עולים כמעט מיד
 * status  - 'signedOut' | 'loading' | 'syncing' | 'synced' | 'offline' | 'error'
 */
export function useCloudSync({ data, onApply, onRemote, fast }) {
  const [enabled, setEnabled] = useState(() => Boolean(readRecord().signedIn));
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(enabled ? 'loading' : 'signedOut');
  const latest = useRef({});
  latest.current = { data, onApply, onRemote, fast };
  // פעיל רק אחרי שהתקבלו הנתונים הראשונים מהחשבון
  const pushRef = useRef(null);
  // השליחה שמחכה לאישור: { id, resolve }
  const sentRef = useRef(null);
  // המסמך האחרון מהחשבון, ומי שמחכה לשדות נוספים בו: { field, onChange }
  const documentRef = useRef({});
  const watchersRef = useRef(new Set());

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
  const uidRef = useRef(null);
  uidRef.current = uid;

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

      const receiveRemote = ({ remote, remoteAck } = {}) => {
        if (remoteAck && remoteAck.id === sentRef.current?.id) sentRef.current.resolve();
        const { onRemote: handle } = latest.current;
        if (!handle || !remote || remote.id === readRecord().remoteId) return;
        updateRecord({ remoteId: remote.id });
        if (Date.now() - remote.at > REMOTE_MAX_AGE_MS) return;
        handle(remote.broadcastId, JSON.parse(remote.view));
        firebase.writeField(uid, 'remoteAck', { id: remote.id }).catch(() => {});
      };

      stop = firebase.watchData(
        uid,
        ({ data: remoteData, fromCache, pending }) => {
          if (fromCache) setStatus('offline');
          else if (pending) setStatus('syncing');
          else {
            setStatus('synced');
            receive(remoteData);
            receiveRemote(remoteData);
            documentRef.current = remoteData ?? {};
            watchersRef.current.forEach(({ field, onChange }) => onChange(documentRef.current[field]));
          }
        },
        () => setStatus('error')
      );
      pushRef.current = (now) => {
        clearTimeout(timer);
        if (!base) return;
        if (now) push();
        else timer = setTimeout(push, latest.current.fast ? FAST_WRITE_DELAY_MS : WRITE_DELAY_MS);
      };
    });

    return () => {
      active = false;
      clearTimeout(timer);
      stop();
      pushRef.current = null;
      documentRef.current = {};
    };
  }, [uid]);

  const { programs, favoriteIds, hidden, users, listedIds, weights, workoutLog } = data;
  useEffect(() => {
    pushRef.current?.();
  }, [programs, favoriteIds, hidden, users, listedIds, weights, workoutLog]);

  const run = (action) => async (...args) => {
    const firebase = await loadFirebase();
    await firebase[action](...args);
    setEnabled(true);
  };

  /** שולח לטלוויזיה, ומסתיים כשהיא מאשרת שקיבלה. נכשל כשאין תשובה */
  const sendRemote = async ({ broadcastId, view }) => {
    if (!uid || !['synced', 'syncing'].includes(status)) throw new Error('offline');
    const firebase = await loadFirebase();
    pushRef.current?.(true); // קודם תוכניות, מתאמנים ומשקלים שעוד לא עלו
    const id = Math.random().toString(36).slice(2);
    await new Promise((resolve, reject) => {
      sentRef.current = { id, resolve };
      setTimeout(() => reject(new Error('timeout')), SEND_TIMEOUT_MS);
      firebase.writeField(uid, 'remote', { id, at: Date.now(), broadcastId, view }).catch(reject);
    });
  };

  /** שדות להיכרות בין המכשירים, מחוץ לנתונים. fromDocument מתעלם מהם */
  const link = {
    send: async (field, value) => (await loadFirebase()).writeField(uidRef.current, field, value),
    watch: (field, onChange) => {
      const watcher = { field, onChange };
      watchersRef.current.add(watcher);
      onChange(documentRef.current[field]);
      return () => watchersRef.current.delete(watcher);
    },
  };

  return {
    status,
    sendRemote,
    link,
    email: user?.email ?? null,
    logIn: run('logIn'),
    register: run('register'),
    resetPassword: async (email) => (await loadFirebase()).resetPassword(email),
    logOut: async () => (await loadFirebase()).logOut(),
  };
}
