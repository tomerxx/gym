import { useEffect, useRef } from 'react';
import { answerPhone } from './connection.js';

const SILENCE_MS = 1500;

/**
 * הטלוויזיה: מקבלת את מה שהטלפון שולח מהחיישנים, בכל מסך.
 * מחזיר subscribe(onPose). כשהטלפון מפסיק לשלוח מתקבל null. מחזיר פונקציית ביטול
 */
export function useMotionReceiver(link, enabled) {
  const listeners = useRef(new Set());

  useEffect(() => {
    if (!enabled) return undefined;
    let silence;
    const emit = (pose) => listeners.current.forEach((listener) => listener(pose));
    const stop = answerPhone(link, (pose) => {
      emit(pose);
      clearTimeout(silence);
      silence = setTimeout(() => emit(null), SILENCE_MS);
    });
    return () => {
      clearTimeout(silence);
      stop();
    };
  }, [enabled]);

  return useRef((onPose) => {
    listeners.current.add(onPose);
    return () => listeners.current.delete(onPose);
  }).current;
}
