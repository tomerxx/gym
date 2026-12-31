import React from 'react';
import AccountButton from './AccountButton.jsx';
import Clock from './Clock.jsx';
import MusicControls from './MusicControls.jsx';
import NowPlaying from './NowPlaying.jsx';
import PhoneButton from './PhoneButton.jsx';
import SettingsButton from './SettingsButton.jsx';
import { NEW_TABS, activeTab } from '../data/interface.js';
import { SECTIONS } from '../data/theme.js';
import '../styles/header.css';

const TABS = [
  { id: 'programs', name: 'תוכניות' },
  { id: 'exercises', name: 'תרגילים' },
  { id: 'body', name: 'מפת הגוף' },
  { id: 'trainees', name: 'מתאמנים' },
  { id: 'aerobic', name: 'אירובי' },
  { id: 'sensors', name: 'חיישנים', iconOnly: true },
];
const MUSIC_TAB = { id: 'music', name: 'מוזיקה' };

export default function Header({
  newInterface,
  screen,
  programCount,
  stationId,
  musicStatus,
  onToggleMusic,
  onChangeStation,
  syncStatus,
  canResume,
  canGoBack,
  onNavigate,
  onBack,
}) {
  const renderTab = ({ id, name, iconOnly }) => {
    const { Icon, tint } = SECTIONS[id];
    const active = (newInterface ? activeTab(screen) : screen) === id;
    return (
      <button
        key={id}
        type="button"
        className={`btn header__tab${active ? ' header__tab--active' : ''}`}
        style={{ '--tint': tint }}
        aria-label={iconOnly ? name : undefined}
        // לכאן מגיע הפוקוס בלחיצה על "חזרה" מתוך המסך
        data-active-tab={active || undefined}
        onClick={() => onNavigate(id)}
      >
        <Icon className="header__icon" aria-hidden="true" />
        {!iconOnly && name}
        {id === 'programs' && !newInterface && ` (${programCount})`}
      </button>
    );
  };

  return (
    <header className="header">
      <nav className="header__nav">
        <AccountButton
          // בממשק החדש הלשונית המסומנת היא "עוד"
          active={screen === 'account' && !newInterface}
          status={syncStatus}
          className="header__account"
          onClick={() => onNavigate('account')}
        />
        {/* כשיש אימון להמשך, המקום שלו */}
        {!newInterface && !canResume && (
          <SettingsButton
            active={screen === 'settings'}
            className="header__account"
            onClick={() => onNavigate('settings')}
          />
        )}
        {(newInterface ? NEW_TABS : TABS).map(renderTab)}
        {/* המוזיקה, הפליי והתחנה תחומים יחד ברקע אחד */}
        <div className={`header__music${canResume ? ' header__music--compact' : ''}`}>
          {!newInterface && renderTab(MUSIC_TAB)}
          <MusicControls
            status={musicStatus}
            onToggle={onToggleMusic}
            onChange={onChangeStation}
          />
          <NowPlaying stationId={stationId} status={musicStatus} />
        </div>
        {canResume && (
          <button type="button" className="btn header__resume" aria-label="המשך אימון" onClick={() => onNavigate('workout')}>
            המשך
          </button>
        )}
        {canGoBack && (
          <button type="button" className="btn header__back" aria-label="חזרה" onClick={onBack}>
            →
          </button>
        )}
        <Clock className="header__clock" />
      </nav>
      <div className="header__hint">
        <span>חצים לניווט • אישור לבחירה • חזרה למסך קודם</span>
        <span className="header__version">
          <PhoneButton />
          {__APP_VERSION__}
        </span>
      </div>
    </header>
  );
}
