import { useEffect, useRef, useState } from 'react';
import { callTv } from './connection.js';
import { getRepAxis } from './repExercises.js';
import { askPermission, startSensors } from './sensors.js';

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
 * guessing - הטלפון גם מזהה את התרגיל שעושים
 * status - 'off' | 'connecting' | 'on'
 * error  - null | 'sensors' | 'tv' | 'network' | 'closed'
 */
export function useMotionSender(link, exerciseId) {
  const [status, setStatus] = useState('off');
  const [error, setError] = useState(null);
  const [count, setCount] = useState(0);
  const [guessing, setGuessing] = useState(false);
  const session = useRef(null);
  const exerciseRef = useRef(exerciseId);
  exerciseRef.current = exerciseId;

  const stop = (reason = null) => {
    session.current?.end();
    session.current = null;
    setStatus('off');
    setError(reason);
  };

  const changeGuessing = (next) => {
    setGuessing(next);
    session.current?.sensors?.setGuessing(next);
  };

  const start = async (withGuessing = false) => {
    stop();
    setGuessing(withGuessing);
    const abort = new AbortController();
    const cleanups = [];
    const current = {
      end: () => {
        abort.abort();
        cleanups.splice(0).forEach((clean) => clean());
      },
    };
    session.current = current;
    setStatus('connecting');
    try {
      await askPermission();
      if (abort.signal.aborted) return;
      const sensors = startSensors(setCount);
      sensors.setExercise(exerciseRef.current, getRepAxis(exerciseRef.current));
      sensors.setGuessing(withGuessing);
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
    guessing,
    start,
    setGuessing: changeGuessing,
    stop: () => stop(),
    center: () => session.current?.sensors.center(),
    resetReps: () => session.current?.sensors.resetReps(),
  };
}
