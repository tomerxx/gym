import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { deleteField, doc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';

/*
 * החיבור ל-Firebase. הקובץ נטען רק כשצריך חשבון, כדי לא להכביד על מי שלא מחובר.
 * הפרטים כאן אינם סודיים. מה ששומר על הנתונים הוא ה-Rules של Firestore: כל משתמש ניגש רק לשלו.
 */
const app = initializeApp({
  apiKey: 'AIzaSyCSO-ojfTIF4ysr6GX1RPSRKr92znYEnVk',
  authDomain: 'home-gym-dd82d.firebaseapp.com',
  projectId: 'home-gym-dd82d',
  storageBucket: 'home-gym-dd82d.firebasestorage.app',
  messagingSenderId: '462604349992',
  appId: '1:462604349992:web:1673044338430fffaabb1d',
});

const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
});
auth.languageCode = 'he'; // השפה של המייל לאיפוס סיסמה

const db = getFirestore(app);
const userDoc = (uid) => doc(db, 'users', uid, 'data', 'gym');

export const REMOVED = deleteField();

export const watchUser = (onChange) => onAuthStateChanged(auth, onChange);
export const logIn = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const register = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email);
export const logOut = () => signOut(auth);

/** onChange({ data, fromCache, pending }). data הוא undefined כשעוד לא נשמר כלום בחשבון */
export const watchData = (uid, onChange, onError) =>
  onSnapshot(
    userDoc(uid),
    { includeMetadataChanges: true },
    (snapshot) =>
      onChange({
        data: snapshot.data(),
        fromCache: snapshot.metadata.fromCache,
        pending: snapshot.metadata.hasPendingWrites,
      }),
    onError
  );

/** מעדכן רק את השדות שנשלחו */
export const writeData = (uid, data) => setDoc(userDoc(uid), data, { merge: true });

/** מחליף שדה אחד בשלמותו */
export const writeField = (uid, field, value) =>
  setDoc(userDoc(uid), { [field]: value }, { mergeFields: [field] });
