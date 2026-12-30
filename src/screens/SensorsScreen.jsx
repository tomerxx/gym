import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Move3d, RotateCcw } from 'lucide-react';
import SectionTitle from '../components/SectionTitle.jsx';
import { SECTIONS } from '../data/theme.js';
import MotionStage from '../motion/MotionStage.jsx';
import { MOTION_ERRORS } from '../motion/useMotionSender.js';
import MotionRecorder from '../recording/MotionRecorder.jsx';
import '../styles/sensors.css';

const FULL_BAR = 12; // m/s²

const AXES = ['ימינה / שמאלה', 'למעלה / למטה', 'קדימה / אחורה'];

const EXERCISES = [
  { id: 'fly', name: 'פרפר', hint: 'תנועה לצדדים' },
  { id: 'pull', name: 'פולי עליון', hint: 'תנועה למעלה ולמטה' },
];
const NO_REPS = { fly: 0, pull: 0 };

/** הטלוויזיה: טלפון בתלת ממד שזז לפי החיישנים של הטלפון האמיתי. */
function SensorsView({ subscribe }) {
  const barsRef = useRef(null);
  const [live, setLive] = useState(false);
  const [reps, setReps] = useState(NO_REPS);

  // עשרות עדכונים בשנייה, ולכן המד נכתב ישר למסך בלי לעבור דרך React
  useEffect(
    () =>
      subscribe((pose) => {
        setLive(Boolean(pose));
        const values = pose?.a ?? [0, 0, 0];
        [...barsRef.current.children].forEach((row, i) => {
          const share = Math.max(-1, Math.min(1, values[i] / FULL_BAR));
          row.querySelector('i').style.transform = `scaleX(${share})`;
          row.querySelector('bdi').textContent = Math.abs(values[i]).toFixed(1);
        });
        if (!pose?.reps) return;
        const { fly, pull } = pose.reps;
        setReps((prev) => (prev.fly === fly && prev.pull === pull ? prev : { fly, pull }));
      }),
    [subscribe]
  );

  return (
    <main className="sensors">
      <MotionStage subscribe={subscribe} object="phone" className="sensors__stage" />
      <div className="sensors__status" role="status">
        {live ? 'מחובר לטלפון' : 'בטלפון: נכנסים ל"חיישנים" ולוחצים "התחלה"'}
      </div>
      <div className="sensors__reps">
        {EXERCISES.map(({ id, name, hint }) => (
          <div key={id} className="sensors__exercise">
            <span className="sensors__name">{name}</span>
            {/* key חדש בכל חזרה מפעיל מחדש את ההבהוב */}
            <span
              key={reps[id]}
              className={`sensors__count${reps[id] > 0 ? ' sensors__count--new' : ''}`}
            >
              {reps[id]}
            </span>
            <span className="sensors__name-hint">{hint}</span>
          </div>
        ))}
      </div>
      <div className="sensors__meter">
        <div className="sensors__meter-title">תאוצה (מטר לשנייה²)</div>
        <div ref={barsRef}>
          {AXES.map((name) => (
            <div key={name} className="sensors__axis">
              <span>{name}</span>
              <span className="sensors__track">
                <i />
              </span>
              <bdi>0.0</bdi>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

/** הטלפון: מפעיל את החיישנים ושולח אותם. */
function SensorsRemote({ motion, signedIn }) {
  const { status, error, start, stop, center, resetReps } = motion;
  return (
    <main className="panel sensors-remote">
      <SectionTitle as="h1" {...SECTIONS.sensors}>
        חיישנים
      </SectionTitle>
      <p className="sensors-remote__hint">
        {status === 'on'
          ? 'מחובר. מטים, מסובבים ומזיזים את הטלפון, והאובייקט בטלוויזיה זז איתו. חזרה נספרת כשהיד חוזרת להתחלה.'
          : 'מחזיקים את הטלפון מול הטלוויזיה ולוחצים "התחלה". הטלוויזיה תעבור למסך הזה לבד.'}
      </p>
      {!signedIn && <p className="sensors-remote__error">צריך להתחבר לחשבון, גם כאן וגם בטלוויזיה.</p>}
      {error && (
        <p className="sensors-remote__error" role="alert">
          {MOTION_ERRORS[error] ?? MOTION_ERRORS.network}
        </p>
      )}
      {status === 'on' ? (
        <>
          <button type="button" className="btn sensors-remote__main" onClick={resetReps}>
            <RotateCcw aria-hidden="true" />
            איפוס הספירה
          </button>
          <button type="button" className="btn sensors-remote__secondary" onClick={center}>
            <Crosshair aria-hidden="true" />
            איפוס למרכז
          </button>
          <button type="button" className="btn sensors-remote__secondary" onClick={stop}>
            עצירה
          </button>
        </>
      ) : (
        <button
          type="button"
          className="btn sensors-remote__main"
          disabled={!signedIn || status === 'connecting'}
          onClick={start}
        >
          <Move3d aria-hidden="true" />
          {status === 'connecting' ? 'מתחבר…' : 'התחלה'}
        </button>
      )}
    </main>
  );
}

/** "חיישנים": ניסוי של הזזת אובייקט בטלוויזיה עם הטלפון. */
export default function SensorsScreen({ mobile, ...props }) {
  if (!mobile) return <SensorsView {...props} />;
  return (
    <>
      <SensorsRemote {...props} />
      <MotionRecorder />
    </>
  );
}
