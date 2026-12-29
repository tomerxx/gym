import React from 'react';
import { ListChecks } from 'lucide-react';
import ExerciseImage from './ExerciseImage.jsx';
import { MuscleLabel } from './Muscle.jsx';
import SectionTitle from './SectionTitle.jsx';
import { findExercise } from '../data/exercises.js';
import { SECTIONS } from '../data/theme.js';
import '../styles/program-details.css';

/** פרטי תוכנית. לחיצה על תרגיל פותחת אותו על כל המסך, וכפתור "דלג" מדלג עליו באימון הקרוב. */
export default function ProgramDetails({
  program,
  favoriteButton,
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
      <div className="program-details__header">
        <SectionTitle
          Icon={ListChecks}
          tint={SECTIONS.programs.tint}
          className="program-details__title"
        >
          {program.name}
        </SectionTitle>
        <p className="program-details__count">{exercises.length} תרגילים</p>
        {favoriteButton}
      </div>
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
                    <MuscleLabel exercise={ex} /> • {ex.equipmentLabel} • {getWeightText(ex.id)}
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
