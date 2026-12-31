import React from 'react';
import { SECTIONS } from '../data/theme.js';
import '../styles/new-interface.css';

const { Icon, tint } = SECTIONS.settings;

export default function SettingsButton({ active, className, onClick }) {
  return (
    <button
      type="button"
      className={`btn settings-button ${className}${active ? ' settings-button--active' : ''}`}
      style={{ '--tint': tint }}
      aria-label="הגדרות"
      data-active-tab={active || undefined}
      onClick={onClick}
    >
      <Icon width="24" height="24" aria-hidden="true" />
    </button>
  );
}
