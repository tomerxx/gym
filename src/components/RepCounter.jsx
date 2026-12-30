import React, { useEffect, useState } from 'react';
import { RotateCcw, Smartphone } from 'lucide-react';
import MotionStage from '../motion/MotionStage.jsx';
import { MOTION_ERRORS } from '../motion/useMotionSender.js';
import '../styles/rep-counter.css';

/** הטלוויזיה: מספר החזרות ומשקולת שזזה עם היד. מופיע כשהטלפון מתחיל לספור. */
export function RepDisplay({ subscribe, exerciseId }) {
  const [count, setCount] = useState(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    setCount(null);
    return subscribe((pose) => {
      setLive(Boolean(pose));
      if (pose?.set?.id === exerciseId) setCount(pose.set.count);
    });
  }, [subscribe, exerciseId]);

  if (count === null) return null;
  return (
    <div className="rep-display">
      <MotionStage subscribe={subscribe} object="dumbbell" className="rep-display__stage" />
      <div className="rep-display__numbers" aria-live="polite">
        {/* key חדש בכל חזרה מפעיל מחדש את ההבהוב */}
        <span key={count} className={`rep-count${count > 0 ? ' rep-count--new' : ''}`}>
          {count}
        </span>
        <span className="rep-display__label">{live ? 'חזרות' : 'הטלפון לא מחובר'}</span>
      </div>
    </div>
  );
}

/** הטלפון: הפעלת הספירה, והמספר עצמו. */
export function RepRemote({ motion, onStart }) {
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
        <span key={count} className={`rep-count${count > 0 ? ' rep-count--new' : ''}`}>
          {count}
        </span>
        חזרות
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
