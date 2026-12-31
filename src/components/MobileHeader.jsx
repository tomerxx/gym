import React from 'react';
import AccountButton from './AccountButton.jsx';
import { BroadcastBar, BroadcastButton } from './Broadcast.jsx';
import MusicControls from './MusicControls.jsx';
import NowPlaying from './NowPlaying.jsx';
import SettingsButton from './SettingsButton.jsx';
import { NEW_TABS, activeTab } from '../data/interface.js';
import { SECTIONS } from '../data/theme.js';

const TABS = [
  { id: 'programs', name: 'תוכניות', title: 'התוכניות שלי' },
  { id: 'exercises', name: 'תרגילים', title: 'תרגילים' },
  { id: 'body', name: 'מפת הגוף', title: 'מפת הגוף' },
  { id: 'trainees', name: 'מתאמנים', title: 'מתאמנים' },
  { id: 'music', name: 'מוזיקה', title: 'מוזיקה' },
  { id: 'sensors', name: 'חיישנים', title: 'חיישנים' },
];

const OTHER_TITLES = {
  home: 'אימון',
  more: 'עוד',
  create: 'תוכנית חדשה',
  settings: 'הגדרות',
  account: 'חשבון',
  aerobic: 'אירובי',
  users: 'התחלת אימון',
  workout: 'אימון',
  summary: 'סיכום',
};

/** הכותרת והתפריט בטלפון: שורה דקה למעלה, והקטגוריות בתחתית המסך. */
export default function MobileHeader({
  newInterface,
  screen,
  stationId,
  musicStatus,
  onToggleMusic,
  onChangeStation,
  syncStatus,
  broadcast,
  canResume,
  canGoBack,
  onNavigate,
  onBack,
}) {
  const tab = TABS.find(({ id }) => id === screen);
  const { tint } = SECTIONS[screen] ?? SECTIONS.programs;
  // באימון ובהתחלת אימון המקום בתחתית שמור לכפתורים של המסך, והמקום למעלה לכותרת
  const active = newInterface ? activeTab(screen) : screen;
  const isMain = newInterface ? Boolean(active) : Boolean(tab) || ['account', 'settings'].includes(screen);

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
        </div>
        {canResume && (
          <button
            type="button"
            className="btn mobile-top__resume"
            aria-label="המשך אימון"
            onClick={() => onNavigate('workout')}
          >
            המשך
          </button>
        )}
        {syncStatus !== 'signedOut' && (
          <BroadcastButton broadcast={broadcast} className="mobile-top__broadcast" />
        )}
        {isMain && (
          <AccountButton
            active={screen === 'account'}
            status={syncStatus}
            className="mobile-top__account"
            onClick={() => onNavigate('account')}
          />
        )}
        {isMain && !newInterface && !canResume && (
          <SettingsButton
            active={screen === 'settings'}
            className="mobile-top__account"
            onClick={() => onNavigate('settings')}
          />
        )}
        {/* כשיש אימון להמשך, המקום שלו */}
        {!canResume && <span className="mobile-top__version">{__APP_VERSION__}</span>}
        <div className="mobile-top__music">
          <MusicControls
            status={musicStatus}
            onToggle={onToggleMusic}
            onChange={onChangeStation}
          />
          <NowPlaying
            stationId={stationId}
            status={musicStatus}
            note={broadcast.status === 'on' && musicStatus === 'playing' && 'בטלוויזיה'}
          />
        </div>
        <BroadcastBar broadcast={broadcast} />
      </header>

      {isMain && (
        <nav className={`mobile-nav${newInterface ? ' mobile-nav--new' : ''}`} aria-label="תפריט ראשי">
          {(newInterface ? NEW_TABS : TABS).map(({ id, name }) => {
            const { Icon, tint: tabTint } = SECTIONS[id];
            return (
              <button
                key={id}
                type="button"
                className={`mobile-nav__tab${id === active ? ' mobile-nav__tab--active' : ''}`}
                style={{ '--tint': tabTint }}
                aria-current={id === active ? 'page' : undefined}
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
