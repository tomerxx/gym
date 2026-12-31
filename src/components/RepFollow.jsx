import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Smartphone } from 'lucide-react';
import { findExercise } from '../data/exercises.js';
import { MOTION_ERRORS } from '../motion/useMotionSender.js';
import { RepNumber } from './RepCounter.jsx';
import '../styles/dance.css';
import '../styles/sensors.css';
import '../styles/rep-counter.css';

const SENT_MS = 3000;

/** הטלוויזיה: אומרת לאשר בטלפון, ושולחת לו את החלון שוב. */
export function PhoneInviteButton({ onSend }) {
  const [sent, setSent] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const send = () => {
    onSend()
      .then(() => {
        setSent(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setSent(false), SENT_MS);
      })
      .catch(() => {});
  };
  return (
    <button type="button" className="btn phone-invite" onClick={send}>
      <Smartphone aria-hidden="true" />
      <span>{sent ? 'נשלח לטלפון' : 'לספירת חזרות מאשרים בטלפון'}</span>
      {!sent && <span className="phone-invite__again">שליחה שוב</span>}
    </button>
  );
}

function FollowBody({ motion }) {
  const { status, error, tv, count, resetReps, stop } = motion;
  if (status !== 'on') {
    return (
      <>
        <p className="rep-follow__text" role={error ? 'alert' : undefined}>
          {error ? (MOTION_ERRORS[error] ?? MOTION_ERRORS.network) : 'מתחבר לטלוויזיה…'}
        </p>
        {error && (
          <button
            type="button"
            className="btn sensors-remote__main"
            onClick={() => motion.start('follow')}
          >
            חיבור מחדש
          </button>
        )}
      </>
    );
  }
  const exercise = findExercise(tv?.exerciseId);
  if (!exercise) {
    return <p className="rep-follow__text">מחובר! מתחילים את האימון בטלוויזיה.</p>;
  }
  return (
    <>
      <p className="rep-follow__text">
        תרגיל {tv.index + 1} מתוך {tv.total}
      </p>
      <h2 className="dance-remote__title">{exercise.title}</h2>
      <div className="rep-follow__count" aria-live="polite">
        <RepNumber count={count} exerciseId={exercise.id} />
      </div>
      <button type="button" className="btn sensors-remote__secondary" onClick={resetReps}>
        <RotateCcw aria-hidden="true" />
        איפוס הספירה
      </button>
    </>
  );
}

/**
 * הטלפון: החלון שקופץ כשבטלוויזיה מתחילים אימון. אחרי האישור הוא מציג את הספירה,
 * והתרגילים מתחלפים לפי הטלוויזיה.
 */
export default function RepFollow({ motion, invited, onAccept, onDecline, onClose }) {
  return (
    <div className="dance-invite">
      <div className="dance-invite__box" role="dialog" aria-modal="true" aria-label="ספירת חזרות">
        {invited ? (
          <>
            <h2 className="dance-remote__title">לספור חזרות באימון שבטלוויזיה?</h2>
            <button type="button" className="btn sensors-remote__main" onClick={onAccept}>
              <Smartphone aria-hidden="true" />
              מתחברים
            </button>
            <button type="button" className="btn sensors-remote__secondary" onClick={onDecline}>
              לא עכשיו
            </button>
          </>
        ) : (
          <>
            <FollowBody motion={motion} />
            <button type="button" className="btn sensors-remote__secondary" onClick={onClose}>
              {motion.status === 'on' ? 'ניתוק' : 'סגירה'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
