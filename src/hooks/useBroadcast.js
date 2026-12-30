import { useEffect, useRef, useState } from 'react';

const IDLE_LIMIT_MS = 5 * 60 * 1000; // בלי נגיעה בטלפון
const SEND_DELAY_MS = 100;
const NOTICE_MS = 5000;

const NOTICES = {
  idle: 'השידור נכבה אחרי 5 דקות בלי נגיעה. אפשר להדליק אותו שוב.',
  error: 'הטלוויזיה לא ענתה. האפליקציה צריכה להיות פתוחה בה ומחוברת לאותו חשבון.',
};

/**
 * שידור מהטלפון לטלוויזיה: כל עוד הוא דלוק, כל שינוי במסך של הטלפון נשלח אליה.
 * view   - מה שמוצג עכשיו בטלפון, כטקסט. null כשאין מה לשלוח
 * busy   - הטלפון סופר חזרות. לא נוגעים בו, אבל הוא בשימוש
 * onSend - שולח לטלוויזיה, ונכשל כשהיא לא ענתה
 * status - 'off' | 'connecting' | 'on'
 */
export function useBroadcast({ view, onSend, busy }) {
  const [status, setStatus] = useState('off');
  const [notice, setNotice] = useState(null);
  const latest = useRef({});
  latest.current = { view, onSend, busy };
  // השידור הנוכחי: { id, sent, sending }. null כשהוא כבוי
  const current = useRef(null);
  const noticeTimer = useRef();

  const stop = (reason) => {
    current.current = null;
    setStatus('off');
    clearTimeout(noticeTimer.current);
    setNotice(reason ? NOTICES[reason] : null);
    if (reason) noticeTimer.current = setTimeout(() => setNotice(null), NOTICE_MS);
  };

  // שליחה אחת בכל פעם. מה שהשתנה בזמן השליחה נשלח אחריה, רק במצב האחרון שלו
  const flush = async () => {
    const broadcast = current.current;
    if (!broadcast || broadcast.sending) return;
    broadcast.sending = true;
    try {
      while (current.current === broadcast && latest.current.view !== broadcast.sent) {
        const next = latest.current.view;
        if (next) await latest.current.onSend({ broadcastId: broadcast.id, view: next });
        broadcast.sent = next;
        if (current.current === broadcast) setStatus('on');
      }
    } catch {
      if (current.current === broadcast) stop('error');
    } finally {
      broadcast.sending = false;
    }
  };

  const start = () => {
    stop();
    current.current = { id: Math.random().toString(36).slice(2), sent: undefined, sending: false };
    setStatus('connecting');
    flush();
  };

  const active = status !== 'off';

  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(flush, SEND_DELAY_MS);
    return () => clearTimeout(timer);
  }, [active, view]);

  useEffect(() => {
    if (!active) return undefined;
    let lastTouch = Date.now();
    const checkIdle = () => {
      if (latest.current.busy) lastTouch = Date.now();
      if (Date.now() - lastTouch < IDLE_LIMIT_MS) return false;
      stop('idle');
      return true;
    };
    // טיימר נעצר כשהטלפון נעול, ולכן בודקים גם בנגיעה הראשונה אחרי שחוזרים
    const handleTouch = () => {
      if (!checkIdle()) lastTouch = Date.now();
    };
    const timer = setInterval(checkIdle, 1000);
    const events = ['pointerdown', 'touchmove', 'keydown', 'input'];
    events.forEach((name) => window.addEventListener(name, handleTouch, { capture: true, passive: true }));
    return () => {
      clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, handleTouch, { capture: true }));
    };
  }, [active]);

  useEffect(
    () => () => {
      current.current = null;
      clearTimeout(noticeTimer.current);
    },
    []
  );

  return { status, notice, toggle: () => (active ? stop() : start()) };
}
