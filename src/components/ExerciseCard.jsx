import React, { useState } from 'react';
import ExerciseImage from './ExerciseImage.jsx';

export default function ExerciseCard({
  exercise,
  weight,
  autofocus,
  managing,
  enabled,
  equipmentEnabled,
  onClick,
}) {
  const [hovered, setHovered] = useState(false);
  const off = managing && !(enabled && equipmentEnabled);

  return (
    <button
      type="button"
      className={`exercise-card${off ? ' exercise-card--off' : ''}`}
      // כשהציוד כולו כבוי, מפעילים קודם את הציוד
      disabled={managing && !equipmentEnabled}
      aria-pressed={managing ? enabled && equipmentEnabled : undefined}
      data-autofocus={autofocus || undefined}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <ExerciseImage exercise={exercise} paused={hovered} />
      <div className="exercise-card__body">
        <div className="exercise-card__labels">
          {exercise.muscleLabel} • {exercise.equipmentLabel}
        </div>
        <div className="exercise-card__title">{exercise.title}</div>
        <div className="exercise-card__description">{exercise.description}</div>
      </div>
      <div className="exercise-card__footer">
        {managing ? (
          <>
            <span className="exercise-card__state">
              {!equipmentEnabled ? '✕ הציוד כבוי' : enabled ? '✓ מופעל' : '✕ כבוי'}
            </span>
            {equipmentEnabled && <span>{enabled ? 'לחץ לכיבוי' : 'לחץ להפעלה'}</span>}
          </>
        ) : (
          <>
            <span>משקל שמור: {weight} ק״ג</span>
            <span className="exercise-card__start">התחל ←</span>
          </>
        )}
      </div>
    </button>
  );
}
