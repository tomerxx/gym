import React, { useEffect, useRef, useState } from 'react';
import { Circle, Send, Square, Trash2 } from 'lucide-react';
import { EXERCISES, MUSCLE_GROUPS, findExercise } from '../data/exercises.js';
import { createSignal } from '../motion/signal.js';
import { DANCE_MOVES, DANCE_STEPS } from './danceMoves.js';
import { openRecorder } from './recorder.js';
import { deleteRecording, loadRecordings, saveRecording } from './recordingStore.js';
import { shareRecordings } from './shareRecordings.js';
import './recorder.css';

const COUNTDOWN_SECONDS = 5; // זמן להתייצב בתנוחת ההתחלה
const DEFAULT_REPS = 10;
const MIN_ROWS = 50;

// תרגילים שהאמה זזה בהם באופן שונה מאוד, כדי להתחיל מהם
const SUGGESTED = [
  'chest-037', // לחיצת חזה במכשיר
  'chest-040', // פרפר במכשיר
  'back-011', // פולי עליון
  'back-043', // חתירה בישיבה בכבל
  'arm-55', // כפיפת פטישים במשקולות
  'shoulders-022', // הרחקת כתף במשקולות
  'shoulders-029', // לחיצת כתפיים בישיבה במשקולות
  'back-024', // חתירה ביד אחת במשקולת
];

const POSITIONS = [
  { id: 'forearm', name: 'על האמה' },
  { id: 'hand', name: 'ביד' },
];

const KINDS = [
  { id: 'exercise', name: 'תרגיל' },
  { id: 'dance', name: 'תנועה לדמות' },
];

const SIDES = [
  { id: 'right', name: 'יד ימין' },
  { id: 'left', name: 'יד שמאל' },
];

// האפליקציה המותקנת לא יודעת לשמור או לשתף קבצים
const IN_APP = /; wv\)/.test(navigator.userAgent);

const MESSAGES = {
  sensors: 'לא הצלחתי לקרוא את החיישנים בטלפון הזה.',
  short: 'ההקלטה הייתה קצרה מדי ולא נשמרה.',
  storage: 'לא הצלחתי לשמור בטלפון. אולי אין מקום פנוי.',
  downloaded: 'הקובץ ירד לתיקיית ההורדות. אפשר לצרף אותו לשיחה.',
};

const formatSeconds = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

function Choice({ label, options, value, onChange }) {
  return (
    <div className="recorder__field">
      {label}
      <div className="recorder__choices">
        {options.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            className={`btn recorder__choice${id === value ? ' recorder__choice--active' : ''}`}
            aria-pressed={id === value}
            onClick={() => onChange(id)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * הקלטת החיישנים בזמן תנועה: תרגיל, כדי ללמד את האפליקציה לזהות תרגילים ולספור חזרות,
 * או תנועת ריקוד, כדי שהדמות תזוז טוב יותר.
 */
export default function MotionRecorder() {
  const [kind, setKind] = useState('exercise');
  const [exerciseId, setExerciseId] = useState(SUGGESTED[0]);
  const [moveId, setMoveId] = useState(DANCE_MOVES[0].id);
  const [side, setSide] = useState('right');
  const [position, setPosition] = useState('forearm');
  const [phase, setPhase] = useState('idle'); // 'idle' | 'countdown' | 'recording'
  const [seconds, setSeconds] = useState(0);
  const [recordings, setRecordings] = useState([]);
  const [message, setMessage] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const session = useRef(null);
  const dance = kind === 'dance';
  const move = DANCE_MOVES.find(({ id }) => id === moveId);
  const title = dance ? move.title : findExercise(exerciseId).title;
  const danceStep = DANCE_STEPS.filter(({ at }) => seconds >= at).at(-1);

  const refresh = () => loadRecordings().then(setRecordings, () => setMessage('storage'));

  const cancel = () => {
    const current = session.current;
    session.current = null;
    clearInterval(current?.timer);
    current?.recorder?.close();
    current?.signal.close();
    current?.lock?.release().catch(() => {});
    return current;
  };

  useEffect(() => {
    refresh();
    return () => {
      cancel();
    };
  }, []);

  const start = async () => {
    const current = { signal: createSignal(), step: 0 };
    session.current = current;
    setMessage(null);
    setDeletingId(null);
    setSeconds(COUNTDOWN_SECONDS);
    setPhase('countdown');
    try {
      current.recorder = await openRecorder();
      if (session.current !== current) {
        current.recorder.close();
        return;
      }
      await current.recorder.ready;
    } catch {
      if (session.current !== current) return;
      cancel();
      setPhase('idle');
      setMessage('sensors');
      return;
    }
    if (session.current !== current) return;

    const lock = await navigator.wakeLock?.request('screen').catch(() => null);
    if (session.current !== current) {
      lock?.release().catch(() => {});
      return;
    }
    current.lock = lock;

    const openedAt = performance.now();
    let last = COUNTDOWN_SECONDS;
    current.signal.play(660, 0.12);
    current.timer = setInterval(() => {
      const passed = (performance.now() - openedAt) / 1000 - COUNTDOWN_SECONDS;
      if (passed < 0) {
        const left = Math.ceil(-passed);
        if (left !== last) {
          last = left;
          setSeconds(left);
          current.signal.play(660, 0.12);
        }
        return;
      }
      if (!current.startedAt) {
        current.startedAt = Date.now();
        current.recorder.begin();
        current.signal.play(1040, 0.5);
        setPhase('recording');
      }
      // צליל בכל שלב, כי הטלפון על היד ולא רואים את המסך
      if (dance && DANCE_STEPS[current.step + 1]?.at <= passed) {
        current.step += 1;
        const isLast = current.step === DANCE_STEPS.length - 1;
        current.signal.play(1040, isLast ? 0.9 : 0.5);
      }
      setSeconds(passed);
    }, 100);
  };

  const stop = async () => {
    const wasRecording = phase === 'recording';
    const rows = wasRecording ? session.current.recorder.end() : [];
    const { startedAt } = cancel();
    setPhase('idle');
    if (!wasRecording) return;
    if (rows.length < MIN_ROWS) {
      setMessage('short');
      return;
    }
    try {
      await saveRecording({
        id: startedAt,
        ...(dance ? { moveId, side, steps: DANCE_STEPS.map(({ id, at }) => ({ id, at })) } : { exerciseId }),
        title,
        position: dance ? 'forearm' : position,
        reps: dance ? move.reps : DEFAULT_REPS,
        seconds: Math.round(rows.at(-1)[0] / 1000),
        rows,
      });
      await refresh();
    } catch {
      setMessage('storage');
    }
  };

  const changeReps = async (recording, delta) => {
    const next = { ...recording, reps: Math.max(0, recording.reps + delta) };
    setRecordings((prev) => prev.map((item) => (item.id === next.id ? next : item)));
    await saveRecording(next).catch(() => setMessage('storage'));
  };

  const remove = async (id) => {
    if (deletingId !== id) {
      setDeletingId(id);
      return;
    }
    setDeletingId(null);
    await deleteRecording(id).catch(() => setMessage('storage'));
    await refresh();
  };

  const share = async () => {
    const result = await shareRecordings(recordings);
    setMessage(result === 'downloaded' ? 'downloaded' : null);
  };

  const renderOption = (id) => (
    <option key={id} value={id}>
      {findExercise(id).title}
    </option>
  );

  if (phase !== 'idle') {
    return (
      <section className="panel recorder recorder--active" aria-label="הקלטה">
        <div className="recorder__exercise">{title}</div>
        <div className="recorder__time">
          {phase === 'countdown' ? seconds : formatSeconds(seconds)}
        </div>
        <div className="recorder__state" role="status">
          {phase === 'countdown' && (dance ? 'עומדים מול הטלוויזיה, היד למטה' : 'מתייצבים בתנוחת ההתחלה')}
          {phase === 'recording' && (dance ? danceStep.text : 'מקליט. עושים את החזרות')}
        </div>
        <button type="button" className="btn recorder__stop" onClick={stop}>
          <Square aria-hidden="true" />
          {phase === 'countdown' ? 'ביטול' : 'סיום ההקלטה'}
        </button>
      </section>
    );
  }

  return (
    <section className="panel recorder" aria-label="הקלטת תנועות">
      <h2 className="recorder__title">הקלטת תנועות</h2>
      {IN_APP && (
        <p className="recorder__message">
          מהאפליקציה המותקנת אי אפשר לשלוח קבצים. מקליטים ושולחים מהאתר בכרום.
        </p>
      )}
      <Choice label="מה מקליטים" options={KINDS} value={kind} onChange={setKind} />

      {dance ? (
        <>
          <label className="recorder__field">
            תנועה
            <select value={moveId} onChange={(e) => setMoveId(e.target.value)}>
              {DANCE_MOVES.map(({ id, title: name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <Choice label="על איזו אמה הטלפון" options={SIDES} value={side} onChange={setSide} />
          <ol className="recorder__steps">
            <li>אחרי הלחיצה יש 5 שניות: עומדים מול הטלוויזיה, והיד למטה.</li>
            <li>צפצוף: ממשיכים לעמוד עם היד למטה, בלי לזוז.</li>
            <li>צפצוף שני: מצביעים ישר לטלוויזיה, ולא זזים.</li>
            <li>
              צפצוף ארוך: {move.how}
              {move.reps > 0 && ` ${move.reps} פעמים.`}
            </li>
          </ol>
        </>
      ) : (
        <>
          <p className="recorder__hint">
            ההקלטות ילמדו את האפליקציה לזהות תרגילים ולספור חזרות. שמים את הטלפון תמיד באותו מקום
            ובאותו כיוון, ומקליטים 10 חזרות בכל פעם.
          </p>
          <label className="recorder__field">
            תרגיל
            <select value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
              <optgroup label="מומלצים להתחלה">{SUGGESTED.map(renderOption)}</optgroup>
              {MUSCLE_GROUPS.map(({ id, name }) => (
                <optgroup key={id} label={name}>
                  {EXERCISES.filter((ex) => ex.muscle === id && !SUGGESTED.includes(ex.id)).map((ex) =>
                    renderOption(ex.id)
                  )}
                </optgroup>
              ))}
            </select>
          </label>
          <Choice
            label="איפה הטלפון"
            options={POSITIONS}
            value={position}
            onChange={setPosition}
          />
        </>
      )}

      <button type="button" className="btn recorder__start" onClick={start}>
        <Circle aria-hidden="true" />
        התחלת הקלטה
      </button>
      {message && (
        <p className="recorder__message" role="alert">
          {MESSAGES[message]}
        </p>
      )}

      {recordings.length > 0 && (
        <>
          <h3 className="recorder__subtitle">
            {recordings.length === 1 ? 'הקלטה אחת' : `${recordings.length} הקלטות`}. מתקנים כאן
            כמה חזרות באמת עשית
          </h3>
          <ul className="recorder__list">
            {recordings.map((recording) => (
              <li key={recording.id} className="recorder__item">
                <div className="recorder__name">
                  {recording.title}
                  <span>
                    {formatSeconds(recording.seconds)} •{' '}
                    {POSITIONS.find(({ id }) => id === recording.position).name}
                  </span>
                </div>
                <div className="recorder__reps">
                  <button
                    type="button"
                    className="btn"
                    aria-label="חזרה אחת פחות"
                    onClick={() => changeReps(recording, -1)}
                  >
                    -
                  </button>
                  <span>
                    <strong>{recording.reps}</strong> חזרות
                  </span>
                  <button
                    type="button"
                    className="btn"
                    aria-label="חזרה אחת יותר"
                    onClick={() => changeReps(recording, 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="btn recorder__delete"
                    aria-label={`מחיקת ההקלטה: ${recording.title}`}
                    onClick={() => remove(recording.id)}
                    onBlur={() => setDeletingId(null)}
                  >
                    {deletingId === recording.id ? 'למחוק?' : <Trash2 aria-hidden="true" />}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className="btn recorder__share" onClick={share}>
            <Send aria-hidden="true" />
            שליחת ההקלטות כקובץ
          </button>
        </>
      )}
    </section>
  );
}
