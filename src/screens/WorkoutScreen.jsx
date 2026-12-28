import React, { useState } from 'react';
import ExerciseImage from '../components/ExerciseImage.jsx';
import { findExercise } from '../data/exercises.js';
import '../styles/workout.css';

const WEIGHT_STEP = 5;

export default function WorkoutScreen({
  workout,
  weights,
  onAdjustWeight,
  onFinishExercise,
  onEndWorkout,
}) {
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const { exerciseIds, index, completedIds, programName } = workout;
  const exercise = findExercise(exerciseIds[index]);
  const nextExercise = findExercise(exerciseIds[index + 1]);

  return (
    <main className="workout">
      <section className="workout__current" aria-label="התרגיל הנוכחי">
        <div className="workout__details">
          <div>
            <div className="workout__progress">
              תרגיל {index + 1} מתוך {exerciseIds.length} • {exercise.muscleLabel} •{' '}
              {exercise.equipmentLabel}
              {programName && ` • ${programName}`}
            </div>
            <h1 className="workout__title">{exercise.title}</h1>
            <p className="workout__description">{exercise.description}</p>
          </div>

          <div className="weight">
            <button
              type="button"
              className="btn weight__button"
              dir="ltr"
              data-repeatable
              aria-label={`הורד ${WEIGHT_STEP} ק״ג`}
              onClick={() => onAdjustWeight(exercise.id, -WEIGHT_STEP)}
            >
              -{WEIGHT_STEP}
            </button>
            <div className="weight__current" aria-live="polite">
              <div className="weight__label">משקל נוכחי</div>
              <div className="weight__value">{weights[exercise.id]} ק״ג</div>
            </div>
            <button
              type="button"
              className="btn weight__button"
              dir="ltr"
              data-repeatable
              aria-label={`הוסף ${WEIGHT_STEP} ק״ג`}
              onClick={() => onAdjustWeight(exercise.id, WEIGHT_STEP)}
            >
              +{WEIGHT_STEP}
            </button>
          </div>

          <div className="workout__completed">
            הושלמו באימון הנוכחי: {completedIds.length} מתוך {exerciseIds.length}
          </div>
        </div>

        <div className="workout__media">
          <ExerciseImage key={exercise.id} exercise={exercise} size="large" />
        </div>
      </section>

      <section className="workout__next" aria-label={nextExercise ? 'התרגיל הבא' : 'סיום האימון'}>
        {nextExercise && (
          <div className="next-exercise">
            <div className="next-exercise__media">
              <ExerciseImage key={nextExercise.id} exercise={nextExercise} size="small" />
            </div>
            <div>
              <h2 className="next-exercise__label">התרגיל הבא</h2>
              <div className="next-exercise__title">{nextExercise.title}</div>
            </div>
          </div>
        )}
        <button
          type="button"
          className="btn workout__finish"
          data-autofocus
          onClick={onFinishExercise}
        >
          {nextExercise ? 'סיום ועבור לתרגיל הבא ←' : 'סיום אימון'}
        </button>
        {nextExercise && (
          <button
            type="button"
            className="btn workout__end"
            onClick={() => (confirmingEnd ? onEndWorkout() : setConfirmingEnd(true))}
            onBlur={() => setConfirmingEnd(false)}
          >
            {confirmingEnd ? 'לסיים עכשיו?' : 'סיום האימון כולו'}
          </button>
        )}
      </section>
    </main>
  );
}
