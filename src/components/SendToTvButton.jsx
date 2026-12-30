import React, { useEffect, useRef, useState } from 'react';
import { MonitorUp } from 'lucide-react';
import '../styles/send-to-tv.css';

const MESSAGE_MS = 4000;

const MESSAGES = {
  sending: 'שולח לטלוויזיה…',
  sent: '✓ הופעל בטלוויזיה',
  empty: 'קודם מפעילים תחנת רדיו או מתחילים אימון, ואז שולחים',
  error: 'הטלוויזיה לא ענתה. האפליקציה צריכה להיות פתוחה בה ומחוברת לאותו חשבון',
};

/** שולח לטלוויזיה את הרדיו ואת האימון שפתוחים עכשיו בטלפון. */
export default function SendToTvButton({ getSession, onSend, className }) {
  const [status, setStatus] = useState('idle');
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = (next) => {
    clearTimeout(timer.current);
    setStatus(next);
    if (next !== 'sending') timer.current = setTimeout(() => setStatus('idle'), MESSAGE_MS);
  };

  const send = async () => {
    if (status === 'sending') return;
    const session = getSession();
    if (!session) {
      show('empty');
      return;
    }
    show('sending');
    try {
      await onSend(session);
      show('sent');
    } catch {
      show('error');
    }
  };

  return (
    <>
      <button
        type="button"
        className={`btn send-to-tv send-to-tv--${status} ${className}`}
        aria-label="שליחה לטלוויזיה"
        onClick={send}
      >
        <MonitorUp width="24" height="24" aria-hidden="true" />
      </button>
      <div className="send-to-tv__message" role="status">
        {MESSAGES[status]}
      </div>
    </>
  );
}
