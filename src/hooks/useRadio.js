import { useCallback, useEffect, useRef, useState } from 'react';
import { findStation } from '../data/stations.js';

const RETRY_MS = 3000;
const MAX_RETRIES = 4;
const isHls = (url) => /\.m3u8(\?|$)/.test(url);

/**
 * נגן הרדיו. הוא חי ב-App ולא במסך, ולכן המוזיקה ממשיכה בזמן מעבר בין מסכים ובאימון.
 * status - 'idle' (לא נבחרה תחנה) | 'loading' | 'playing' | 'paused' | 'error'
 */
export function useRadio({ pauseWhenHidden }) {
  const [stationId, setStationId] = useState(null);
  const [status, setStatus] = useState('idle');
  const audioRef = useRef(null);
  const retry = useRef({ count: 0, timer: null });
  const current = useRef(null); // התחנה שאמורה להתנגן כרגע
  const hlsRef = useRef(null);
  const attempt = useRef(0); // מזהה ניסיון החיבור האחרון, כדי להתעלם מטעינה שהתחלפה באמצע
  const onBroken = useRef(() => {});

  const disconnect = useCallback(() => {
    clearTimeout(retry.current.timer);
    attempt.current += 1;
    hlsRef.current?.destroy();
    hlsRef.current = null;
    const audio = audioRef.current;
    if (!audio?.hasAttribute('src')) return;
    audio.pause();
    // בלי זה הדפדפן ממשיך להוריד את השידור
    audio.removeAttribute('src');
    audio.load();
  }, []);

  const connect = useCallback(async () => {
    const id = current.current;
    const { url } = findStation(id);
    disconnect();
    const thisAttempt = attempt.current;
    setStatus('loading');
    const audio = audioRef.current;
    const start = () =>
      audio.play().catch((error) => {
        // תקלות רשת מטופלות באירוע error. כאן רק דפדפן שחוסם ניגון
        if (error.name === 'NotAllowedError' && attempt.current === thisAttempt) setStatus('error');
      });

    if (!isHls(url)) {
      audio.src = url;
      start();
      return;
    }
    // תחנות "כאן" משדרות ב-HLS. הנגן שלו נטען רק כשבוחרים תחנה כזו
    try {
      const { default: Hls } = await import('hls.js/light');
      if (attempt.current !== thisAttempt) return;
      if (Hls.isSupported()) {
        const hls = new Hls();
        hlsRef.current = hls;
        hls.on(Hls.Events.ERROR, (_, { fatal }) => fatal && onBroken.current());
        hls.loadSource(url);
        hls.attachMedia(audio);
      } else {
        audio.src = url; // אייפון מנגן HLS בעצמו
      }
      start();
    } catch {
      if (attempt.current === thisAttempt) onBroken.current();
    }
  }, [disconnect]);

  const play = (id) => {
    current.current = id;
    retry.current.count = 0;
    setStationId(id);
    connect();
  };

  // שידור חי לא נשמר בצד: השהיה מתנתקת, והמשך מתחבר מחדש לשידור
  const toggle = () => {
    if (!stationId) return;
    if (status === 'paused' || status === 'error') {
      play(stationId);
    } else {
      current.current = null;
      disconnect();
      setStatus('paused');
    }
  };

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    const handlePlaying = () => {
      retry.current.count = 0;
      setStatus('playing');
    };
    const handleWaiting = () => current.current && setStatus('loading');
    // שידור חי שנקטע לא חוזר לבד, ולכן מתחברים אליו מחדש
    const handleBroken = () => {
      if (!current.current) return;
      clearTimeout(retry.current.timer);
      if (retry.current.count === MAX_RETRIES) {
        setStatus('error');
        return;
      }
      retry.current.count += 1;
      setStatus('loading');
      retry.current.timer = setTimeout(connect, RETRY_MS);
    };
    onBroken.current = handleBroken;
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('error', handleBroken);
    audio.addEventListener('ended', handleBroken);
    return () => {
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('error', handleBroken);
      audio.removeEventListener('ended', handleBroken);
      disconnect();
    };
  }, [connect, disconnect]);

  // בטלוויזיה המוזיקה נעצרת כשיוצאים מהאפליקציה וחוזרת איתה. בטלפון היא ממשיכה גם במסך כבוי
  useEffect(() => {
    if (!pauseWhenHidden) return undefined;
    const handleVisibility = () => {
      if (!current.current) return;
      if (document.hidden) disconnect();
      else connect();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [pauseWhenHidden, connect, disconnect]);

  return { stationId, status, play, toggle };
}
