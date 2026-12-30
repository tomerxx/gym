import { useEffect, useRef, useState } from 'react';
import { callTv } from './connection.js';
import { askPermission, startSensors } from './sensors.js';

const SEND_INTERVAL_MS = 16;

/**
 * הטלפון: קורא את החיישנים ושולח אותם לטלוויזיה כל עוד המסך פתוח.
 * status - 'off' | 'connecting' | 'on'
 * error  - null | 'sensors' | 'tv' | 'network' | 'closed'
 */
export function useMotionSender(link) {
  const [status, setStatus] = useState('off');
  const [error, setError] = useState(null);
  const session = useRef(null);

  const stop = (reason = null) => {
    session.current?.end();
    session.current = null;
    setStatus('off');
    setError(reason);
  };

  const start = async () => {
    stop();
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
      const sensors = startSensors();
      current.sensors = sensors;
      cleanups.push(sensors.stop);
      await sensors.ready;
      if (abort.signal.aborted) return;
      const tv = await callTv(link, { signal: abort.signal, onClose: () => stop('closed') });
      cleanups.push(tv.close);
      if (abort.signal.aborted) {
        current.end();
        return;
      }
      sensors.center();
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

  return {
    status,
    error,
    start,
    stop: () => stop(),
    center: () => session.current?.sensors.center(),
    resetReps: () => session.current?.sensors.resetReps(),
  };
}
