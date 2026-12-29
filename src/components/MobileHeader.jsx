import React from 'react';
import MusicToggle from './MusicToggle.jsx';
import NowPlaying from './NowPlaying.jsx';
import { SECTIONS } from '../data/theme.js';

const TABS = [
  { id: 'programs', name: 'תוכניות', title: 'התוכניות שלי' },
  { id: 'exercises', name: 'תרגילים', title: 'תרגילים' },
  { id: 'body', name: 'מפת הגוף', title: 'מפת הגוף' },
  { id: 'trainees', name: 'מתאמנים', title: 'מתאמנים' },
  { id: 'music', name: 'מוזיקה', title: 'מוזיקה' },
];

const OTHER_TITLES = { users: 'התחלת אימון', workout: 'אימון', summary: 'סיכום' };

/** הכותרת והתפריט בטלפון: שורה דקה למעלה, וחמש הקטגוריות בתחתית המסך. */
export default function MobileHeader({
  screen,
  stationId,
  musicStatus,
  onToggleMusic,
  canResume,
  canGoBack,
  onNavigate,
  onBack,
}) {
  const tab = TABS.find(({ id }) => id === screen);
  const { tint } = SECTIONS[tab?.id ?? 'programs'];

  return (
    <>
      <header className="mobile-top">
        {canGoBack && (
          <button type="button" className="btn mobile-top__back" aria-label="חזרה" onClick={onBack}>
            →
          </button>
        )}
        <div className="mobile-top__heading">
          <div className="mobile-top__title" style={{ color: tint }}>
            {tab?.title ?? OTHER_TITLES[screen]}
          </div>
          <NowPlaying stationId={stationId} status={musicStatus} />
        </div>
        {canResume && (
          <button
            type="button"
            className="btn mobile-top__resume"
            onClick={() => onNavigate('workout')}
          >
            המשך אימון
          </button>
        )}
        <MusicToggle
          status={musicStatus}
          onToggle={onToggleMusic}
          className="mobile-top__music-toggle"
        />
        <span className="mobile-top__version">{__APP_VERSION__}</span>
      </header>

      {/* באימון ובהתחלת אימון המקום בתחתית שמור לכפתורים של המסך */}
      {tab && (
        <nav className="mobile-nav" aria-label="תפריט ראשי">
          {TABS.map(({ id, name }) => {
            const { Icon, tint: tabTint } = SECTIONS[id];
            return (
              <button
                key={id}
                type="button"
                className={`mobile-nav__tab${id === screen ? ' mobile-nav__tab--active' : ''}`}
                style={{ '--tint': tabTint }}
                aria-current={id === screen ? 'page' : undefined}
                onClick={() => onNavigate(id)}
              >
                <Icon aria-hidden="true" />
                {name}
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
}
