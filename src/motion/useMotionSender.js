import { useEffect, useRef, useState } from 'react';
import { callTv } from './connection.js';
import { getRepAxis } from './repExercises.js';
import { askPermission, startSensors } from './sensors.js';
import { createSignal } from './signal.js';

const SEND_INTERVAL_MS = 16;

export const MOTION_ERRORS = {
  sensors: 'לא הצלחתי לקרוא את החיישנים בטלפון הזה.',
  tv: 'הטלוויזיה לא ענתה. האפליקציה צריכה להיות פתוחה בה ומחוברת לאותו חשבון.',
  network: 'הטלוויזיה ענתה, אבל לא נוצר חיבור ישיר. כדאי לבדוק ששני המכשירים באותה רשת Wi-Fi.',
  closed: 'החיבור לטלוויזיה נסגר.',
};

/**
 * הטלפון: קורא את החיישנים ושולח אותם לטלוויזיה.
 * exerciseId - התרגיל הנוכחי באימון, או null. הספירה מתחילה מחדש כשהוא מתחלף
 * count  - החזרות שנספרו בו
 * mode - 'phone' | 'guess' (הטלפון גם מזהה את התרגיל) | 'dance' (הדמות רוקדת)
 * lesson - הדמות רוקדת יחד עם המדריכה
 * danceStep - השלב בכיול של הדמות: 'down' | 'point' | 'on'
 * status - 'off' | 'connecting' | 'on'
 * error  - null | 'sensors' | 'tv' | 'network' | 'closed'
 */
export function useMotionSender(link, exerciseId) {
  const [status, setStatus] = useState('off');
  const [error, setError] = useState(null);
  const [count, setCount] = useState(0);
  const [mode, setMode] = useState('phone');
  const [danceStep, setDanceStep] = useState('down');
  const [lesson, setLesson] = useState(false);
  const session = useRef(null);
  const exerciseRef = useRef(exerciseId);
  exerciseRef.current = exerciseId;

  const stop = (reason = null) => {
    session.current?.end();
    session.current = null;
    setStatus('off');
    setError(reason);
  };

  // גם לכיול מחדש של הדמות
  const applyMode = (current, next, side) => {
    current.sensors.setGuessing(next === 'guess');
    setDanceStep('down');
    current.sensors.setDance(next === 'dance' ? side : null, (step) => {
      setDanceStep(step);
      current.signal?.play(step === 'on' ? 1300 : 900, step === 'on' ? 0.6 : 0.2);
    });
  };

  const changeMode = (next, side) => {
    setMode(next);
    if (session.current?.sensors) applyMode(session.current, next, side);
  };

  const changeLesson = (next) => {
    setLesson(next);
    session.current?.sensors?.setLesson(next);
  };

  /** side - היד שעליה הטלפון, רק ב-'dance' */
  const start = async (nextMode = 'phone', side = null) => {
    stop();
    setLesson(false); // מתחילים בלי המדריכה, עד שקוראים לה
    setMode(nextMode);
    const abort = new AbortController();
    const cleanups = [];
    const current = {
      end: () => {
        abort.abort();
        cleanups.splice(0).forEach((clean) => clean());
      },
    };
    session.current = current;
    if (nextMode === 'dance') {
      current.signal = createSignal();
      cleanups.push(current.signal.close);
    }
    setStatus('connecting');
    try {
      await askPermission();
      if (abort.signal.aborted) return;
      const sensors = startSensors(setCount);
      sensors.setExercise(exerciseRef.current, getRepAxis(exerciseRef.current));
      current.sensors = sensors;
      cleanups.push(sensors.stop);
      await sensors.ready;
      if (abort.signal.aborted) return;
      const tv = await callTv(link, {
        signal: abort.signal,
        // באימון הטלוויזיה כבר במסך הנכון
        workout: Boolean(exerciseRef.current),
        onClose: () => stop('closed'),
      });
      cleanups.push(tv.close);
      if (abort.signal.aborted) {
        current.end();
        return;
      }
      sensors.center();
      sensors.resetReps();
      applyMode(current, nextMode, side);
      const timer = setInterval(() => tv.send(sensors.read()), SEND_INTERVAL_MS);
      cleanups.push(() => clearInterval(timer));
      setStatus('on');
      // מסך שנכבה עוצר את החיישנים
      const lock = await navigator.wakeLock?.request('screen').catch(() => null);
      if (lock) {
        if (abort.signal.aborted) lock.release();
        else cleanups.push(() => lock.release());
      }
    } catch (failure) {
      if (session.current === current) stop(failure.message);
    }
  };

  useEffect(() => () => session.current?.end(), []);

  useEffect(() => {
    session.current?.sensors?.setExercise(exerciseId, getRepAxis(exerciseId));
  }, [exerciseId]);

  return {
    status,
    error,
    count,
    mode,
    danceStep,
    lesson,
    setLesson: changeLesson,
    start,
    setMode: changeMode,
    stop: () => stop(),
    center: () => session.current?.sensors.center(),
    resetReps: () => session.current?.sensors.resetReps(),
  };
}
