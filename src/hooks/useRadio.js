import { useCallback, useEffect, useRef, useState } from 'react';
import { findStation, neighborStation } from '../data/stations.js';

const RETRY_MS = 3000;
const MAX_RETRIES = 4;
const STATION_KEY = 'home_gym_station';
const FIRST_STATION = 'glglz';
const isHls = (url) => /\.m3u8(\?|$)/.test(url);

function loadStation() {
  try {
    const id = localStorage.getItem(STATION_KEY);
    return findStation(id) ? id : FIRST_STATION;
  } catch {
    return FIRST_STATION;
  }
}

/**
 * נגן הרדיו. הוא חי ב-App ולא במסך, ולכן המוזיקה ממשיכה בזמן מעבר בין מסכים ובאימון.
 * muted - המוזיקה מתנגנת בטלוויזיה: הכפתורים עובדים כרגיל, אבל בלי צליל במכשיר הזה.
 *   כשזה נגמר המכשיר נשאר מושהה, כדי שלא יתחיל לנגן יחד עם הטלוויזיה
 * התחנה האחרונה נזכרת, ומופיעה מושהית כשפותחים את האפליקציה.
 * status - 'loading' | 'playing' | 'paused' | 'error'
 */
export function useRadio({ pauseWhenHidden, muted = false }) {
  const [stationId, setStationId] = useState(loadStation);
  const [status, setStatus] = useState('paused');
  useEffect(() => {
    try {
      localStorage.setItem(STATION_KEY, stationId);
    } catch {
      // בלי אחסון פשוט לא זוכרים
    }
  }, [stationId]);

  const audioRef = useRef(null);
  const retry = useRef({ count: 0, timer: null });
  const current = useRef(null); // התחנה שאמורה להתנגן כרגע
  const hlsRef = useRef(null);
  const attempt = useRef(0); // מזהה ניסיון החיבור האחרון, כדי להתעלם מטעינה שהתחלפה באמצע
  const onBroken = useRef(() => {});
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  // מושהה בלי שהמשתמש ביקש: בפתיחה, או אחרי סוף השידור. אסור לעצור בגלל זה את הטלוויזיה
  const [idle, setIdle] = useState(true);
  const blocked = useRef(false); // הדפדפן חסם ניגון שהתחיל בלי לחיצה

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
    blocked.current = false;
    if (mutedRef.current) {
      setStatus('playing');
      return;
    }
    const thisAttempt = attempt.current;
    setStatus('loading');
    const audio = audioRef.current;
    const start = () =>
      audio.play().catch((error) => {
        // תקלות רשת מטופלות באירוע error. כאן רק דפדפן שחוסם ניגון
        if (error.name === 'NotAllowedError' && attempt.current === thisAttempt) {
          blocked.current = true;
          setStatus('error');
        }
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
    setIdle(false);
    setStationId(id);
    // הגיע מהטלפון כשהאפליקציה ברקע: יתחיל כשחוזרים אליה
    if (pauseWhenHidden && document.hidden) setStatus('loading');
    else connect();
  };

  const pause = () => {
    current.current = null;
    disconnect();
    setIdle(false);
    setStatus('paused');
  };

  useEffect(() => {
    if (!current.current) return;
    if (muted) {
      connect(); // מנתק את הצליל
    } else {
      pause();
      setIdle(true);
    }
  }, [muted]);

  /** מצב שהגיע ממכשיר אחר */
  const applyRemote = ({ stationId: id, playing }) => {
    if (!findStation(id)) return;
    if (!playing) {
      setStationId(id);
      pause();
    } else if (id !== stationId || !['playing', 'loading'].includes(status)) {
      play(id);
    }
  };

  // שידור חי לא נשמר בצד: השהיה מתנתקת, והמשך מתחבר מחדש לשידור
  const toggle = () => {
    if (status === 'paused' || status === 'error') {
      play(stationId);
    } else {
      pause();
    }
  };

  /** step: ‏1 לתחנה הבאה, ‎-1 לקודמת. מנגן גם אם המוזיקה הייתה מושהית */
  const changeStation = (step) => play(neighborStation(stationId, step).id);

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

  // דפדפן מרשה לנגן רק אחרי לחיצה במכשיר עצמו. load בזמן לחיצה פותח את הנגן,
  // וכך אפשר להפעיל אותו אחר כך מהטלפון. ניגון שכבר נחסם מתחיל בלחיצה הזאת
  useEffect(() => {
    let unlocked = false;
    const unlock = () => {
      if (blocked.current && current.current) {
        blocked.current = false;
        audioRef.current.load();
        connect();
      } else if (!unlocked && !audioRef.current.hasAttribute('src') && !hlsRef.current) {
        unlocked = true;
        audioRef.current.load();
      }
    };
    window.addEventListener('keydown', unlock);
    window.addEventListener('click', unlock);
    return () => {
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('click', unlock);
    };
  }, [connect]);

  // בטלוויזיה המוזיקה נעצרת כשיוצאים מהאפליקציה וחוזרת איתה.
  // בטלפון היא ממשיכה גם במסך כבוי, ובמחשב גם בכרטיסייה אחרת או בחלון ממוזער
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

  return { stationId, status, play, toggle, changeStation, applyRemote, idle };
}
