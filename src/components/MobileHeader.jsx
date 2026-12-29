import React from 'react';

const ICONS = {
  programs: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  exercises: 'M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11',
  body: 'M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM5 10.5l4.5-1h5l4.5 1M9.5 9.5V15l-1 7M14.5 9.5V15l1 7M9.5 15h5',
  trainees:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8',
};

const TABS = [
  { id: 'programs', name: 'תוכניות', title: 'התוכניות שלי' },
  { id: 'exercises', name: 'תרגילים', title: 'תרגילים' },
  { id: 'body', name: 'מפת הגוף', title: 'מפת הגוף' },
  { id: 'trainees', name: 'מתאמנים', title: 'מתאמנים' },
];

const OTHER_TITLES = { users: 'התחלת אימון', workout: 'אימון', summary: 'סיכום' };

/** הכותרת והתפריט בטלפון: שורה דקה למעלה, וארבע הקטגוריות בתחתית המסך. */
export default function MobileHeader({ screen, canResume, canGoBack, onNavigate, onBack }) {
  const tab = TABS.find(({ id }) => id === screen);

  return (
    <>
      <header className="mobile-top">
        {canGoBack && (
          <button type="button" className="btn mobile-top__back" aria-label="חזרה" onClick={onBack}>
            →
          </button>
        )}
        <div className="mobile-top__title">{tab?.title ?? OTHER_TITLES[screen]}</div>
        {canResume && (
          <button
            type="button"
            className="btn mobile-top__resume"
            onClick={() => onNavigate('workout')}
          >
            המשך אימון
          </button>
        )}
        <span className="mobile-top__version">{__APP_VERSION__}</span>
      </header>

      {/* באימון ובהתחלת אימון המקום בתחתית שמור לכפתורים של המסך */}
      {tab && (
        <nav className="mobile-nav" aria-label="תפריט ראשי">
          {TABS.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              className={`mobile-nav__tab${id === screen ? ' mobile-nav__tab--active' : ''}`}
              aria-current={id === screen ? 'page' : undefined}
              onClick={() => onNavigate(id)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[id]} />
              </svg>
              {name}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
