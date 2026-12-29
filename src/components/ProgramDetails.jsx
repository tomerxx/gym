import React from 'react';
import ExerciseImage from './ExerciseImage.jsx';
import { findExercise } from '../data/exercises.js';
import '../styles/program-details.css';

/** פרטי תוכנית. לחיצה על תרגיל פותחת אותו על כל המסך, וכפתור "דלג" מדלג עליו באימון הקרוב. */
export default function ProgramDetails({
  program,
  getWeightText,
  isVisible,
  openedExerciseId,
  onOpenExercise,
  skippedIds,
  onToggleSkip,
}) {
  const all = program.exerciseIds.map(findExercise).filter(Boolean);
  const exercises = all.filter(isVisible);
  const hiddenCount = all.length - exercises.length;

  return (
    <section className="panel program-details" data-column aria-label={`פרטי ${program.name}`}>
      <h2 className="program-details__title">{program.name}</h2>
      <p className="program-details__count">{exercises.length} תרגילים בתוכנית</p>
      {hiddenCount > 0 && (
        <p className="program-details__hidden">
          תרגילים כבויים שלא יופיעו באימון: {hiddenCount}. אפשר להפעיל אותם ב״תרגילים לפי שריר״.
        </p>
      )}
      {exercises.length > 0 && exercises.every(({ id }) => skippedIds.includes(id)) && (
        <p className="program-details__hint">
          דילגתם על כל התרגילים, אז אין אימון להתחיל. לחיצה נוספת על ״דלג״ מחזירה תרגיל.
        </p>
      )}
      <ol className="program-details__list">
        {exercises.map((ex, i) => {
          const skipped = skippedIds.includes(ex.id);
          return (
            <li key={ex.id} className="program-details__row">
              <button
                type="button"
                className={`program-details__item${skipped ? ' program-details__item--skipped' : ''}`}
                data-autofocus={ex.id === openedExerciseId || undefined}
                onClick={() => onOpenExercise(ex.id)}
              >
                <div className="program-details__media">
                  <ExerciseImage exercise={ex} size="small" />
                </div>
                <div className="program-details__text">
                  <div className="program-details__name">
                    {i + 1}. {ex.title}
                  </div>
                  <div className="program-details__meta">
                    {ex.muscleLabel} • {ex.equipmentLabel} • {getWeightText(ex.id)}
                  </div>
                </div>
              </button>
              <button
                type="button"
                className={`btn program-details__skip${skipped ? ' program-details__skip--active' : ''}`}
                aria-pressed={skipped}
                aria-label={`דילוג על ${ex.title} באימון הקרוב`}
                onClick={() => onToggleSkip(ex.id)}
              >
                דלג
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
