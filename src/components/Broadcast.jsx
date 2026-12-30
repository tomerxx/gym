import React from 'react';
import { Cast } from 'lucide-react';
import '../styles/broadcast.css';

/** מדליק ומכבה את השידור לטלוויזיה. */
export function BroadcastButton({ broadcast, className }) {
  const active = broadcast.status !== 'off';
  return (
    <button
      type="button"
      className={`btn broadcast-button${active ? ' broadcast-button--active' : ''} ${className}`}
      aria-label="שידור לטלוויזיה"
      aria-pressed={active}
      onClick={broadcast.toggle}
    >
      <Cast width="24" height="24" aria-hidden="true" />
    </button>
  );
}

/** הפס שמראה שהטלפון משדר, או למה השידור נכבה. */
export function BroadcastBar({ broadcast }) {
  const { status, notice, toggle } = broadcast;
  if (status === 'off') {
    return (
      <div className="broadcast-notice" role="status">
        {notice}
      </div>
    );
  }
  return (
    <div className="broadcast-bar" role="status">
      <span className={`broadcast-bar__dot broadcast-bar__dot--${status}`} aria-hidden="true" />
      <span className="broadcast-bar__text">
        {status === 'on' ? 'משדר לטלוויזיה' : 'מתחבר לטלוויזיה…'}
      </span>
      <button type="button" className="btn broadcast-bar__stop" onClick={toggle}>
        עצירה
      </button>
    </div>
  );
}
