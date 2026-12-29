import React from 'react';
import '../styles/header.css';

export default function Header({
  screen,
  programCount,
  canResume,
  canGoBack,
  onNavigate,
  onBack,
}) {
  const tabClass = (name) => `btn header__tab${screen === name ? ' header__tab--active' : ''}`;

  return (
    <header className="header">
      <nav className="header__nav">
        <button type="button" className={tabClass('programs')} onClick={() => onNavigate('programs')}>
          התוכניות שלי ({programCount})
        </button>
        <button
          type="button"
          className={tabClass('exercises')}
          onClick={() => onNavigate('exercises')}
        >
          תרגילים לפי שריר
        </button>
        <button type="button" className={tabClass('body')} onClick={() => onNavigate('body')}>
          מפת הגוף
        </button>
        <button
          type="button"
          className={tabClass('trainees')}
          onClick={() => onNavigate('trainees')}
        >
          מתאמנים
        </button>
        {canResume && (
          <button type="button" className="btn header__resume" onClick={() => onNavigate('workout')}>
            המשך אימון
          </button>
        )}
        {canGoBack && (
          <button type="button" className="btn header__back" onClick={onBack}>
            → חזרה
          </button>
        )}
        <span className="header__version">{__APP_VERSION__}</span>
      </nav>
      <div className="header__hint">חצים לניווט • אישור לבחירה • חזרה למסך קודם</div>
    </header>
  );
}
