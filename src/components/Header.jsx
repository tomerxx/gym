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
  const tabProps = (name) => ({
    className: `btn header__tab${screen === name ? ' header__tab--active' : ''}`,
    // לכאן מגיע הפוקוס בלחיצה על "חזרה" מתוך המסך
    'data-active-tab': screen === name || undefined,
  });

  return (
    <header className="header">
      <nav className="header__nav">
        <button type="button" {...tabProps('programs')} onClick={() => onNavigate('programs')}>
          התוכניות שלי ({programCount})
        </button>
        <button
          type="button"
          {...tabProps('exercises')}
          onClick={() => onNavigate('exercises')}
        >
          תרגילים לפי שריר
        </button>
        <button type="button" {...tabProps('body')} onClick={() => onNavigate('body')}>
          מפת הגוף
        </button>
        <button
          type="button"
          {...tabProps('trainees')}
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
