import React from 'react';
import { SpeakerIcon } from '../components/NowPlaying.jsx';
import SectionTitle, { IconChip } from '../components/SectionTitle.jsx';
import { STATIONS } from '../data/stations.js';
import { SECTIONS, STATION_THEME } from '../data/theme.js';
import '../styles/music.css';

const STATUS_TEXT = {
  loading: 'מתחבר…',
  playing: 'מתנגן עכשיו',
  paused: 'מושהה',
  error: 'התחנה לא זמינה כרגע',
};

/** "מוזיקה": בחירת תחנת רדיו. הניגון עצמו ב-useRadio וממשיך גם במסכים האחרים. */
export default function MusicScreen({ stationId, status, onPlay }) {
  return (
    <main className="music panel">
      <SectionTitle as="h1" {...SECTIONS.music} className="music__title">
        מוזיקה
      </SectionTitle>
      <p className="music__hint">
        בוחרים תחנה, והיא ממשיכה להתנגן בכל האפליקציה. משתיקים וממשיכים בכפתור שלמעלה.
      </p>

      <ul className="music__list">
        {STATIONS.map(({ id, name, genre }, i) => {
          const active = id === stationId;
          const { Icon, tint } = STATION_THEME[id];
          return (
            <li key={id}>
              <button
                type="button"
                className={`btn station${active ? ' station--active' : ''}`}
                style={{ '--tint': tint }}
                aria-current={active || undefined}
                data-autofocus={(stationId ? active : i === 0) || undefined}
                // תחנה מושהית, או כזו שנכשלה או נתקעה: לחיצה נוספת מנסה שוב
                onClick={() => (active && status === 'playing') || onPlay(id)}
              >
                <IconChip Icon={Icon} tint={tint} />
                <span className="station__text">
                  <span className="station__name">
                    <bdi>{name}</bdi>
                  </span>
                  <span
                    className={`station__info${active && status === 'error' ? ' station__info--error' : ''}`}
                    aria-live="polite"
                  >
                    {active ? STATUS_TEXT[status] : genre}
                  </span>
                </span>
                {active && <SpeakerIcon playing={status === 'playing'} />}
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
