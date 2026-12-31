import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import ExerciseImage from '../components/ExerciseImage.jsx';
import { MuscleIcon, MuscleLabel } from '../components/Muscle.jsx';
import { PhoneInviteButton } from '../components/RepFollow.jsx';
import { PhoneWindow, RepDisplay, RepRemote, useAutoNext, useReps } from '../components/RepCounter.jsx';
import { findExercise } from '../data/exercises.js';
import { SECTIONS } from '../data/theme.js';
import '../styles/workout.css';

const WEIGHT_STEP = 5;
const { Icon: ProgramIcon, tint: programsTint } = SECTIONS.programs;

function WeightControl({ name, weight, onAdjust }) {
  const renderButton = (delta, sign, verb) => (
    <button
      type="button"
      className="btn weight__button"
      dir="ltr"
      data-repeatable
      aria-label={`${verb} ${WEIGHT_STEP} ק״ג${name && `, ${name}`}`}
      onClick={() => onAdjust(delta)}
    >
      {sign}
      {WEIGHT_STEP}
    </button>
  );

  return (
    <div className="weight">
      {renderButton(-WEIGHT_STEP, '-', 'הורד')}
      <div className="weight__current" aria-live="polite">
        <div className="weight__label">{name || 'משקל נוכחי'}</div>
        <div className="weight__value">{weight} ק״ג</div>
      </div>
      {renderButton(WEIGHT_STEP, '+', 'הוסף')}
    </div>
  );
}

export default function WorkoutScreen({
  workout,
  users,
  weights,
  onAdjustWeight,
  onFinishExercise,
  onEndWorkout,
  // ספירת חזרות: subscribe בטלוויזיה, ו-motion בטלפון שמחובר לחשבון
  subscribe,
  motion,
  onStartReps,
  phoneInvite, // הטלוויזיה: שליחת החלון לטלפון. null כשאי אפשר
}) {
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const { exerciseIds, index, completedIds, programName } = workout;
  const exercise = findExercise(exerciseIds[index]);
  const nextExercise = findExercise(exerciseIds[index + 1]);
  const reps = useReps(subscribe, exercise.id);
  // המכשיר שמחליט על התרגיל הוא זה שמתקדם: הטלפון כשהוא משדר, והטלוויזיה כשהוא עוקב אחריה
  useAutoNext({
    ...(motion
      ? { active: motion.status === 'on' && motion.mode !== 'follow', count: motion.count }
      : { active: reps.live && reps.follow, count: reps.count }),
    exerciseId: exercise.id,
    isLast: !nextExercise,
    onNext: onFinishExercise,
  });

  return (
    <main className="workout">
      <section className="workout__current" aria-label="התרגיל הנוכחי">
        <div className="workout__details">
          <div>
            {programName && (
              <div className="workout__program" style={{ color: programsTint }}>
                <ProgramIcon aria-hidden="true" />
                {programName}
              </div>
            )}
            <div className="workout__progress">
              תרגיל {index + 1} מתוך {exerciseIds.length} •{' '}
              <MuscleLabel exercise={exercise} /> • {exercise.equipmentLabel}
            </div>
            <h1 className="workout__title">
              <MuscleIcon muscle={exercise.muscle} />
              {exercise.title}
            </h1>
            <p className="workout__description">{exercise.description}</p>
          </div>

          {motion && (
            <RepRemote motion={motion} exerciseId={exercise.id} onStart={onStartReps} />
          )}
          {reps.shown && (
            <RepDisplay reps={reps} exerciseId={exercise.id} isLast={!nextExercise} />
          )}

          {phoneInvite && !reps.shown && <PhoneInviteButton onSend={phoneInvite} />}

          <div className={`weights${users.length > 1 ? ' weights--compact' : ''}`}>
            {users.map((user) => (
              <WeightControl
                key={user.id}
                // מתאמן יחיד לא צריך שם ליד המשקל
                name={users.length > 1 ? user.name : ''}
                weight={weights[user.id][exercise.id]}
                onAdjust={(delta) => onAdjustWeight(user.id, exercise.id, delta)}
              />
            ))}
          </div>

          <div className="workout__completed">
            הושלמו באימון הנוכחי: {completedIds.length} מתוך {exerciseIds.length}
          </div>
        </div>

        <div className="workout__media">
          <ExerciseImage key={exercise.id} exercise={exercise} size="large" />
          {reps.shown && <PhoneWindow subscribe={subscribe} />}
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
          {nextExercise ? (
            <>
              לתרגיל הבא
              <ArrowLeft className="workout__arrow" aria-hidden="true" />
            </>
          ) : (
            'סיום אימון'
          )}
        </button>
        {nextExercise && (
          <button
            type="button"
            className="btn workout__end"
            onClick={() => (confirmingEnd ? onEndWorkout() : setConfirmingEnd(true))}
            onBlur={() => setConfirmingEnd(false)}
          >
            {confirmingEnd ? 'לסיים עכשיו?' : 'סיום אימון'}
          </button>
        )}
      </section>
    </main>
  );
}
