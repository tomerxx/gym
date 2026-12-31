import React from 'react';
import SectionTitle from '../components/SectionTitle.jsx';
import { BEFORE_EXPERIMENT } from '../data/interface.js';
import { SECTIONS } from '../data/theme.js';
import '../styles/users.css';
import '../styles/new-interface.css';

export default function SettingsScreen({ newInterface, onNewInterfaceChange }) {
  return (
    <main className="users panel">
      <SectionTitle as="h1" {...SECTIONS.settings} className="users__title">
        הגדרות
      </SectionTitle>
      <button
        type="button"
        role="switch"
        className={`btn setting${newInterface ? ' setting--on' : ''}`}
        aria-checked={newInterface}
        data-autofocus
        onClick={() => onNewInterfaceChange(!newInterface)}
      >
        <span className="setting__text">
          <span className="setting__name">שינוי ממשק (ניסוי)</span>
          <span className="setting__hint">
            {newInterface ? 'עכשיו מוצג הממשק החדש' : 'עכשיו מוצג הממשק הרגיל'}
          </span>
        </span>
        <span className="setting__switch" aria-hidden="true" />
      </button>
      <div className="users__hint">
        הקוד לפני הניסוי: {BEFORE_EXPERIMENT.version}, קומיט{' '}
        <bdi className="setting__commit">{BEFORE_EXPERIMENT.commit}</bdi>
      </div>
      <div className="users__hint">הבחירה נשמרת רק במכשיר הזה.</div>
    </main>
  );
}
