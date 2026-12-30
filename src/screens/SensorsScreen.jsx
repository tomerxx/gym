import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Move3d, RotateCcw } from 'lucide-react';
import SectionTitle from '../components/SectionTitle.jsx';
import { SECTIONS } from '../data/theme.js';
import { answerPhone } from '../motion/connection.js';
import { useMotionSender } from '../motion/useMotionSender.js';
import '../styles/sensors.css';

const SILENCE_MS = 1500;
const FULL_BAR = 12; // m/s²

const AXES = ['ימינה / שמאלה', 'למעלה / למטה', 'קדימה / אחורה'];

const EXERCISES = [
  { id: 'fly', name: 'פרפר', hint: 'תנועה לצדדים' },
  { id: 'pull', name: 'משיכה מלמעלה', hint: 'תנועה למעלה ולמטה' },
];
const NO_REPS = { fly: 0, pull: 0 };

const ERRORS = {
  sensors: 'לא הצלחתי לקרוא את החיישנים בטלפון הזה.',
  tv: 'הטלוויזיה לא ענתה. האפליקציה צריכה להיות פתוחה בה ומחוברת לאותו חשבון.',
  network: 'הטלוויזיה ענתה, אבל לא נוצר חיבור ישיר. כדאי לבדוק ששני המכשירים באותה רשת Wi-Fi.',
  closed: 'החיבור לטלוויזיה נסגר.',
};

/** הטלוויזיה: טלפון בתלת ממד שזז לפי החיישנים של הטלפון האמיתי. */
function SensorsView({ link }) {
  const stageRef = useRef(null);
  const barsRef = useRef(null);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reps, setReps] = useState(NO_REPS);

  useEffect(() => {
    let active = true;
    let scene = null;
    import('../motion/scene.js')
      .then(({ createMotionScene }) => {
        if (active) scene = createMotionScene(stageRef.current);
      })
      .catch(() => active && setFailed(true));

    // עשרות עדכונים בשנייה, ולכן הם נכתבים ישר למסך בלי לעבור דרך React
    const showAcceleration = (values) => {
      [...barsRef.current.children].forEach((row, i) => {
        const share = Math.max(-1, Math.min(1, values[i] / FULL_BAR));
        row.querySelector('i').style.transform = `scaleX(${share})`;
        row.querySelector('bdi').textContent = Math.abs(values[i]).toFixed(1);
      });
    };

    let silence;
    const stopAnswering = answerPhone(link, (pose) => {
      setLive(true);
      scene?.setPose(pose);
      showAcceleration(pose.a);
      if (pose.reps) {
        const { fly, pull } = pose.reps;
        setReps((prev) => (prev.fly === fly && prev.pull === pull ? prev : { fly, pull }));
      }
      clearTimeout(silence);
      silence = setTimeout(() => {
        setLive(false);
        scene?.setPose(null);
        showAcceleration([0, 0, 0]);
      }, SILENCE_MS);
    });
    return () => {
      active = false;
      clearTimeout(silence);
      stopAnswering();
      scene?.destroy();
    };
  }, []);

  return (
    <main className="sensors">
      <div ref={stageRef} className="sensors__stage" aria-hidden="true" />
      <div className="sensors__status" role="status">
        {failed && 'הטלוויזיה הזאת לא מצליחה להציג תלת ממד'}
        {!failed && (live ? 'מחובר לטלפון' : 'בטלפון: נכנסים ל"חיישנים" ולוחצים "התחלה"')}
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
function SensorsRemote({ link, signedIn }) {
  const { status, error, start, stop, center, resetReps } = useMotionSender(link);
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
          {ERRORS[error] ?? ERRORS.network}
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
  return mobile ? <SensorsRemote {...props} /> : <SensorsView {...props} />;
}
