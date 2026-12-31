import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '../styles/music-controls.css';

const PLAY = 'M7 4.5v15l12.5-7.5Z';
const PAUSE = 'M6 4.5h4.5v15H6ZM13.5 4.5H18v15h-4.5Z';

/**
 * תחנה קודמת, פליי/פאוז ותחנה הבאה. מוצג בכל המסכים, אחרי שבחרו תחנה.
 * onChange(step): ‏1 לתחנה הבאה, ‎-1 לקודמת
 */
export default function MusicControls({ status, onToggle, onChange }) {
  const stopped = status === 'paused' || status === 'error';
  return (
    // כמו בכל נגן, "הבא" הוא מימין גם בעברית
    <div className="music-controls" dir="ltr">
      <button
        type="button"
        className="btn music-controls__arrow"
        aria-label="התחנה הקודמת"
        onClick={() => onChange(-1)}
      >
        <ChevronLeft aria-hidden="true" />
      </button>
      <button
        type="button"
        className="btn music-controls__toggle"
        aria-label={stopped ? 'הפעלת המוזיקה' : 'השהיית המוזיקה'}
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <path d={stopped ? PLAY : PAUSE} />
        </svg>
      </button>
      <button
        type="button"
        className="btn music-controls__arrow"
        aria-label="התחנה הבאה"
        onClick={() => onChange(1)}
      >
        <ChevronRight aria-hidden="true" />
      </button>
    </div>
  );
}
