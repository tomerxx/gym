import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Smartphone } from 'lucide-react';
import MotionStage from '../motion/MotionStage.jsx';
import { TARGET_REPS, isTested } from '../motion/repExercises.js';
import { MOTION_ERRORS } from '../motion/useMotionSender.js';
import '../styles/rep-counter.css';

const NEXT_DELAY_MS = 1800; // זמן לראות שהגענו ליעד

/**
 * מצב הספירה בטלוויזיה: { shown, live, follow, count }.
 * follow - הטלפון מחובר דרך החלון שקפץ בו, ולכן הטלוויזיה מחליטה על התרגיל
 */
export function useReps(subscribe, exerciseId) {
  const [count, setCount] = useState(0);
  const [live, setLive] = useState(false);
  const [follow, setFollow] = useState(false);

  useEffect(() => {
    setCount(0);
    return subscribe?.((pose) => {
      setLive(Boolean(pose && (pose.follow || pose.set)));
      if (!pose) return;
      setFollow(Boolean(pose.follow));
      if (pose.set?.id === exerciseId) setCount(pose.set.count);
    });
  }, [subscribe, exerciseId]);

  return { shown: live || count > 0, live, follow, count };
}

export function RepNumber({ count, exerciseId }) {
  return (
    <>
      {/* key חדש בכל חזרה מפעיל מחדש את ההבהוב */}
      <span key={count} className={`rep-count${count > 0 ? ' rep-count--new' : ''}`}>
        {count}
      </span>
      <span className="rep-label">
        {isTested(exerciseId) ? `מתוך ${TARGET_REPS} חזרות` : 'חזרות (בערך)'}
      </span>
    </>
  );
}

/** הטלוויזיה: מספר החזרות. */
export function RepDisplay({ reps: { count, live }, exerciseId, isLast }) {
  const done = isTested(exerciseId) && count >= TARGET_REPS;
  return (
    <div className={`rep-display${done ? ' rep-display--done' : ''}`} aria-live="polite">
      <RepNumber count={count} exerciseId={exerciseId} />
      {!live && <span className="rep-display__note">הטלפון לא מחובר</span>}
      {live && done && (
        <span className="rep-display__note">{isLast ? 'כל הכבוד!' : 'כל הכבוד! עוברים לתרגיל הבא'}</span>
      )}
    </div>
  );
}

/** הטלוויזיה: חלון על התמונה, עם טלפון בתלת ממד שזז עם היד. */
export const PhoneWindow = ({ subscribe }) => (
  <MotionStage subscribe={subscribe} object="phone" className="phone-window" />
);

/** כשמגיעים ליעד עוברים לתרגיל הבא. מהתרגיל האחרון לא יוצאים לבד */
export function useAutoNext({ active, count, exerciseId, isLast, onNext }) {
  const reached = active && !isLast && isTested(exerciseId) && count >= TARGET_REPS;
  const latest = useRef(onNext);
  latest.current = onNext;
  useEffect(() => {
    if (!reached) return undefined;
    const timer = setTimeout(() => latest.current(), NEXT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [reached, exerciseId]);
}

/** הטלפון: הפעלת הספירה, והמספר עצמו. */
export function RepRemote({ motion, exerciseId, onStart }) {
  const { status, error, count, stop, resetReps } = motion;
  if (status !== 'on') {
    return (
      <div className="rep-remote">
        <button
          type="button"
          className="btn rep-remote__start"
          disabled={status === 'connecting'}
          onClick={onStart}
        >
          <Smartphone aria-hidden="true" />
          {status === 'connecting' ? 'מתחבר…' : 'ספירת חזרות עם הטלפון'}
        </button>
        {error && (
          <p className="rep-remote__error" role="alert">
            {MOTION_ERRORS[error] ?? MOTION_ERRORS.network}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="rep-remote rep-remote--on">
      <div className="rep-remote__count" aria-live="polite">
        <RepNumber count={count} exerciseId={exerciseId} />
      </div>
      <button type="button" className="btn rep-remote__button" onClick={resetReps}>
        <RotateCcw aria-hidden="true" />
        איפוס
      </button>
      <button type="button" className="btn rep-remote__button" onClick={stop}>
        עצירה
      </button>
    </div>
  );
}
