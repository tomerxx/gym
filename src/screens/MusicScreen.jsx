import React from 'react';
import { STATIONS } from '../data/stations.js';
import '../styles/music.css';

const STATUS_TEXT = {
  loading: 'מתחבר…',
  playing: '♪ מתנגן עכשיו',
  paused: 'מושהה',
  error: 'התחנה לא זמינה כרגע',
};

/** "מוזיקה": בחירת תחנת רדיו. הניגון עצמו ב-useRadio וממשיך גם במסכים האחרים. */
export default function MusicScreen({ stationId, status, onPlay }) {
  return (
    <main className="music panel">
      <h1 className="music__title">מוזיקה</h1>
      <p className="music__hint">
        בוחרים תחנה, והיא ממשיכה להתנגן בכל האפליקציה. משתיקים וממשיכים בכפתור שלמעלה.
      </p>

      <ul className="music__list">
        {STATIONS.map(({ id, name, genre }, i) => {
          const active = id === stationId;
          return (
            <li key={id}>
              <button
                type="button"
                className={`btn station${active ? ' station--active' : ''}`}
                aria-current={active || undefined}
                data-autofocus={(stationId ? active : i === 0) || undefined}
                // תחנה מושהית, או כזו שנכשלה או נתקעה: לחיצה נוספת מנסה שוב
                onClick={() => (active && status === 'playing') || onPlay(id)}
              >
                <span className="station__name">
                  <bdi>{name}</bdi>
                </span>
                <span
                  className={`station__info${active && status === 'error' ? ' station__info--error' : ''}`}
                  aria-live="polite"
                >
                  {active ? STATUS_TEXT[status] : genre}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
