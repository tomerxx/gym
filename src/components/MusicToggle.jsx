import React from 'react';

const PLAY = 'M7 4.5v15l12.5-7.5Z';
const PAUSE = 'M6 4.5h4.5v15H6ZM13.5 4.5H18v15h-4.5Z';

/** כפתור פליי/פאוז של המוזיקה. מוצג בכל המסכים, אחרי שבחרו תחנה. */
export default function MusicToggle({ status, onToggle, className }) {
  if (status === 'idle') return null;
  const stopped = status === 'paused' || status === 'error';
  return (
    <button
      type="button"
      className={`btn ${className}`}
      aria-label={stopped ? 'הפעלת המוזיקה' : 'השהיית המוזיקה'}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
        <path d={stopped ? PLAY : PAUSE} />
      </svg>
    </button>
  );
}
