import React from 'react';
import ExerciseImage from './ExerciseImage.jsx';
import { findExercise } from '../data/exercises.js';
import { useLongPress } from '../hooks/useLongPress.js';
import '../styles/program-details.css';

/** פרטי תוכנית. לחיצה על תרגיל פותחת אותו על כל המסך, ולחיצה ארוכה מדלגת עליו באימון הקרוב. */
export default function ProgramDetails({
  program,
  getWeightText,
  isVisible,
  openedExerciseId,
  onOpenExercise,
  skippedIds,
  onToggleSkip,
}) {
  const pressHandlers = useLongPress({ onPress: onOpenExercise, onLongPress: onToggleSkip });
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
      {exercises.length > 0 && (
        <p className="program-details__hint">
          {exercises.every(({ id }) => skippedIds.includes(id))
            ? 'דילגתם על כל התרגילים, אז אין אימון להתחיל. לחיצה ארוכה מחזירה תרגיל.'
            : 'לחיצה ארוכה על תרגיל: דילוג עליו באימון הקרוב.'}
        </p>
      )}
      <ol className="program-details__list">
        {exercises.map((ex, i) => {
          const skipped = skippedIds.includes(ex.id);
          return (
            <li key={ex.id}>
              <button
                type="button"
                className={`program-details__item${skipped ? ' program-details__item--skipped' : ''}`}
                data-autofocus={ex.id === openedExerciseId || undefined}
                {...pressHandlers(ex.id)}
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
                {skipped && <span className="program-details__skip">דלג</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
