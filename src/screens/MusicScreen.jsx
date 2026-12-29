import React from 'react';
import { SpeakerIcon } from '../components/NowPlaying.jsx';
import SectionTitle from '../components/SectionTitle.jsx';
import { STATION_GROUPS } from '../data/stations.js';
import { SECTIONS, stationLogo, stationTheme } from '../data/theme.js';
import '../styles/music.css';

const STATUS_TEXT = {
  loading: 'מתחבר…',
  playing: 'מתנגן עכשיו',
  paused: 'מושהה',
  error: 'התחנה לא זמינה כרגע',
};

function StationBanner({ id, freq, Icon }) {
  const logo = stationLogo(id);
  if (logo) {
    return (
      <span className="station__banner station__banner--logo">
        <img src={logo} alt="" loading="lazy" />
      </span>
    );
  }
  return (
    <span className="station__banner" aria-hidden="true">
      {freq ? <bdi className="station__mark">{freq}</bdi> : <Icon />}
    </span>
  );
}

/** "מוזיקה": בחירת תחנת רדיו. הניגון עצמו ב-useRadio וממשיך גם במסכים האחרים. */
export default function MusicScreen({ stationId, status, onPlay }) {
  return (
    <main className="music">
      <SectionTitle as="h1" {...SECTIONS.music} className="music__title">
        מוזיקה
      </SectionTitle>
      <p className="music__hint">
        בוחרים תחנה, והיא ממשיכה להתנגן בכל האפליקציה. משתיקים וממשיכים בכפתור שלמעלה.
      </p>

      <div className="music__groups">
        {STATION_GROUPS.map((group, g) => (
          <section key={group.id} className={`panel music__group music__group--${group.id}`}>
            <h2 className="music__group-title">{group.title}</h2>
            <ul className="music__list">
              {group.stations.map((station, i) => {
                const { id, name, freq, genre } = station;
                const active = id === stationId;
                const { Icon, tint } = stationTheme(id, i);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className={`btn station${active ? ' station--active' : ''}`}
                      style={{ '--tint': tint }}
                      aria-current={active || undefined}
                      data-autofocus={(stationId ? active : g + i === 0) || undefined}
                      // תחנה מושהית, או כזו שנכשלה או נתקעה: לחיצה נוספת מנסה שוב
                      onClick={() => (active && status === 'playing') || onPlay(id)}
                    >
                      <StationBanner id={id} freq={freq} Icon={Icon} />
                      <span className="station__text">
                        <span className="station__name">
                          <bdi>{name}</bdi>
                        </span>
                        <span
                          className={`station__info${active && status === 'error' ? ' station__info--error' : ''}`}
                          aria-live="polite"
                        >
                          {active ? (
                            STATUS_TEXT[status]
                          ) : (
                            <>
                              {freq && (
                                <>
                                  <bdi className="station__freq">{freq} FM</bdi>
                                  {' • '}
                                </>
                              )}
                              {genre}
                            </>
                          )}
                        </span>
                      </span>
                      {active && <SpeakerIcon playing={status === 'playing'} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
