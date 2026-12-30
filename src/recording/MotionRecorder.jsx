import React, { useEffect, useRef, useState } from 'react';
import { Circle, Send, Square, Trash2 } from 'lucide-react';
import { EXERCISES, MUSCLE_GROUPS, findExercise } from '../data/exercises.js';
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

const MESSAGES = {
  sensors: 'לא הצלחתי לקרוא את החיישנים בטלפון הזה.',
  short: 'ההקלטה הייתה קצרה מדי ולא נשמרה.',
  storage: 'לא הצלחתי לשמור בטלפון. אולי אין מקום פנוי.',
  downloaded: 'הקובץ ירד לתיקיית ההורדות. אפשר לצרף אותו לשיחה.',
};

// הטלפון על היד ולא רואים את המסך, ולכן יש צליל ורטט
function createSignal() {
  let audio = null;
  try {
    audio = new AudioContext();
  } catch {
    // בלי צליל
  }
  return {
    play(frequency, seconds) {
      navigator.vibrate?.(seconds * 1000);
      if (!audio) return;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      volume.gain.value = 0.25;
      tone.frequency.value = frequency;
      tone.connect(volume).connect(audio.destination);
      tone.start();
      tone.stop(audio.currentTime + seconds);
    },
    close: () => audio?.close().catch(() => {}),
  };
}

const formatSeconds = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** הקלטת החיישנים בזמן תרגיל, כדי ללמד את האפליקציה לזהות תרגילים ולספור חזרות. */
export default function MotionRecorder() {
  const [exerciseId, setExerciseId] = useState(SUGGESTED[0]);
  const [position, setPosition] = useState('forearm');
  const [phase, setPhase] = useState('idle'); // 'idle' | 'countdown' | 'recording'
  const [seconds, setSeconds] = useState(0);
  const [recordings, setRecordings] = useState([]);
  const [message, setMessage] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const session = useRef(null);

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
    const current = { signal: createSignal() };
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
        exerciseId,
        title: findExercise(exerciseId).title,
        position,
        reps: DEFAULT_REPS,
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
      <section className="panel recorder recorder--active" aria-label="הקלטת תרגיל">
        <div className="recorder__exercise">{findExercise(exerciseId).title}</div>
        <div className="recorder__time">
          {phase === 'countdown' ? seconds : formatSeconds(seconds)}
        </div>
        <div className="recorder__state" role="status">
          {phase === 'countdown' ? 'מתייצבים בתנוחת ההתחלה' : 'מקליט. עושים את החזרות'}
        </div>
        <button type="button" className="btn recorder__stop" onClick={stop}>
          <Square aria-hidden="true" />
          {phase === 'countdown' ? 'ביטול' : 'סיום ההקלטה'}
        </button>
      </section>
    );
  }

  return (
    <section className="panel recorder" aria-label="הקלטת תרגיל">
      <h2 className="recorder__title">הקלטת תרגיל</h2>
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

      <div className="recorder__field">
        איפה הטלפון
        <div className="recorder__positions">
          {POSITIONS.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              className={`btn recorder__position${id === position ? ' recorder__position--active' : ''}`}
              aria-pressed={id === position}
              onClick={() => setPosition(id)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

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
