import { useEffect, useRef } from 'react';
import { answerPhone } from './connection.js';

const SILENCE_MS = 1500;
const STATE_INTERVAL_MS = 300; // חוזרים על המצב, כי עדכון בחיבור הזה יכול ללכת לאיבוד

/**
 * הטלוויזיה: מקבלת את מה שהטלפון שולח מהחיישנים, בכל מסך.
 * state - המצב של האימון בטלוויזיה, שנשלח בחזרה לטלפון (ראו follow ב-useMotionSender)
 * מחזיר subscribe(onPose). כשהטלפון מפסיק לשלוח מתקבל null. מחזיר פונקציית ביטול
 */
export function useMotionReceiver(link, enabled, state) {
  const listeners = useRef(new Set());
  const latest = useRef(state);
  latest.current = state;

  useEffect(() => {
    if (!enabled) return undefined;
    let silence;
    const emit = (pose) => listeners.current.forEach((listener) => listener(pose));
    const phone = answerPhone(link, (pose) => {
      emit(pose);
      clearTimeout(silence);
      silence = setTimeout(() => emit(null), SILENCE_MS);
    });
    const timer = setInterval(() => phone.send(latest.current), STATE_INTERVAL_MS);
    return () => {
      clearTimeout(silence);
      clearInterval(timer);
      phone.stop();
    };
  }, [enabled]);

  return useRef((onPose) => {
    listeners.current.add(onPose);
    return () => listeners.current.delete(onPose);
  }).current;
}
