import React from 'react';
import { SECTIONS } from '../data/theme.js';
import '../styles/account.css';

const { Icon, tint } = SECTIONS.account;

/** כפתור החשבון. נקודה ירוקה: מחובר ומסונכרן. צהובה: אין חיבור או שהסנכרון נכשל. */
export default function AccountButton({ active, status, className, onClick }) {
  const dot = { synced: 'ok', syncing: 'ok', offline: 'warning', error: 'warning' }[status];
  return (
    <button
      type="button"
      className={`btn account-button ${className}${active ? ' account-button--active' : ''}`}
      style={{ '--tint': tint }}
      aria-label="חשבון וסנכרון"
      data-active-tab={active || undefined}
      onClick={onClick}
    >
      <Icon width="24" height="24" aria-hidden="true" />
      {dot && <span className={`account-button__dot account-button__dot--${dot}`} />}
    </button>
  );
}
