import React from 'react';
import { Heart } from 'lucide-react';

export default function FavoriteButton({ active, programName, onToggle, onFocus }) {
  return (
    <button
      type="button"
      className={`btn favorite-button${active ? ' favorite-button--active' : ''}`}
      aria-pressed={active}
      aria-label={`${programName} במועדפות`}
      onClick={onToggle}
      onFocus={onFocus}
    >
      <Heart size={24} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  );
}
