import React, { useState } from 'react';
import ExerciseImage from './ExerciseImage.jsx';
import { MuscleLabel } from './Muscle.jsx';

/**
 * כרטיס תרגיל. לחיצה בכל מקום בכרטיס מפעילה את onClick, חוץ מכפתורים שב-children.
 * order - המיקום ברשימת הנבחרים, החל מ-1. ללא ערך: לא נבחר.
 */
export default function ExerciseCard({
  exercise,
  order,
  off,
  pressed,
  autofocus,
  onClick,
  children,
}) {
  const [hovered, setHovered] = useState(false);
  const className = [
    'exercise-card',
    order && 'exercise-card--selected',
    off && 'exercise-card--off',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      className={className}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        className="exercise-card__main"
        aria-pressed={pressed}
        data-autofocus={autofocus || undefined}
        onClick={onClick}
      >
        <ExerciseImage exercise={exercise} paused={hovered} />
        <div className="exercise-card__body">
          <div className="exercise-card__labels">
            <MuscleLabel exercise={exercise} /> • {exercise.equipmentLabel}
          </div>
          <div className="exercise-card__title">{exercise.title}</div>
          <div className="exercise-card__description">{exercise.description}</div>
        </div>
      </button>
      {order && <span className="exercise-card__order">✓ {order}</span>}
      <div className="exercise-card__footer">{children}</div>
    </article>
  );
}
