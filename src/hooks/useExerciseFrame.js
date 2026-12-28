import { useEffect, useRef, useState } from 'react';

const FRAME_MS = 1000; // הזמן בין החלפת תמונה לתמונה

// שעון אחד לכל הכרטיסים, כדי שכולם יתחלפו יחד
const listeners = new Set();
let frame = 0;
let timer = null;

function subscribe(listener) {
  listeners.add(listener);
  timer ??= setInterval(() => {
    frame = frame === 0 ? 1 : 0;
    listeners.forEach((notify) => notify(frame));
  }, FRAME_MS);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = null;
    }
  };
}

/** מחזיר 0 או 1 לסירוגין. enabled=false מציג את שלב 1; paused מקפיא את השלב הנוכחי. */
export function useExerciseFrame({ enabled, paused }) {
  const [current, setCurrent] = useState(frame);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    if (!enabled) return undefined;
    return subscribe((next) => {
      if (!pausedRef.current) setCurrent(next);
    });
  }, [enabled]);

  return enabled ? current : 0;
}
