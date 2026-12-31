import React, { useState } from 'react';
import { Crosshair, GraduationCap, Move3d, PersonStanding } from 'lucide-react';
import '../styles/dance.css';

const SIDE_KEY = 'home_gym_dance_side';
const SIDES = [
  { id: 'right', name: 'יד ימין' },
  { id: 'left', name: 'יד שמאל' },
];

export const loadSide = () => (localStorage.getItem(SIDE_KEY) === 'left' ? 'left' : 'right');

const STEP_HINTS = {
  down: 'מורידים את היד לצד הגוף ולא זזים, עד הצפצוף.',
  point: 'מצביעים עם היד ישר לטלוויזיה ולא זזים, עד הצפצוף הארוך.',
  on: 'רוקדים! "ללמוד ריקוד" קורא למדריכה לבמה. אם היד של הדמות פונה לכיוון לא נכון, לוחצים "כיול מחדש".',
};

const LESSON_HINT =
  'מחקים את המדריכה, כמו מול מראה. מקבלים כוכבים לפי היד עם הטלפון ולפי הסיבובים.';

/** על איזו יד הטלפון. הבחירה נשמרת במכשיר. */
export function SideChoice({ side, onChange }) {
  const choose = (id) => {
    onChange(id);
    localStorage.setItem(SIDE_KEY, id);
  };
  return (
    <div className="dance-start__sides" role="group" aria-label="על איזו אמה הטלפון">
      <span>הטלפון על:</span>
      {SIDES.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          className={`btn dance-start__side${id === side ? ' dance-start__side--active' : ''}`}
          aria-pressed={id === side}
          onClick={() => choose(id)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** הבחירה של היד וההפעלה. */
export function DanceStart({ disabled, onStart }) {
  const [side, setSide] = useState(loadSide);
  return (
    <div className="dance-start">
      <button
        type="button"
        className="btn sensors-remote__secondary"
        disabled={disabled}
        onClick={() => onStart(side)}
      >
        <PersonStanding aria-hidden="true" />
        דמות רוקדת
      </button>
      <SideChoice side={side} onChange={setSide} />
    </div>
  );
}

/** הטלפון בזמן שהדמות רוקדת. */
export default function DanceRemote({ motion }) {
  const { danceStep, lesson, setLesson, setMode, stop } = motion;
  return (
    <main className="panel sensors-remote">
      <h1 className="dance-remote__title">דמות רוקדת</h1>
      <p className="sensors-remote__hint" role="status">
        {danceStep === 'on' && lesson ? LESSON_HINT : STEP_HINTS[danceStep]}
      </p>
      <button
        type="button"
        className="btn sensors-remote__main"
        disabled={danceStep !== 'on'}
        onClick={() => setLesson(!lesson)}
      >
        {lesson ? <PersonStanding aria-hidden="true" /> : <GraduationCap aria-hidden="true" />}
        {lesson ? 'סיום השיעור' : 'ללמוד ריקוד'}
      </button>
      <button
        type="button"
        className="btn sensors-remote__secondary"
        onClick={() => setMode('dance', loadSide())}
      >
        <Crosshair aria-hidden="true" />
        כיול מחדש
      </button>
      <button type="button" className="btn sensors-remote__secondary" onClick={() => setMode('phone')}>
        <Move3d aria-hidden="true" />
        מעבר לטלפון בתלת ממד
      </button>
      <button type="button" className="btn sensors-remote__secondary" onClick={stop}>
        עצירה
      </button>
    </main>
  );
}
