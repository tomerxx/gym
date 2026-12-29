import React, { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import ActionBar from '../components/ActionBar.jsx';
import ExerciseBrowser from '../components/ExerciseBrowser.jsx';
import ExerciseCard from '../components/ExerciseCard.jsx';
import { MUSCLE_GROUPS, findExercise } from '../data/exercises.js';
import '../styles/program-editor.css';

/** יצירה ועריכה של תוכנית, על כל המסך. draft.id ריק בתוכנית חדשה. */
export default function ProgramEditorScreen({
  draft,
  savedName,
  weights,
  isVisible,
  onChange,
  onSave,
  onCancel,
  onBack,
}) {
  const [error, setError] = useState('');
  const nameRef = useRef(null);
  const saveRef = useRef(null);
  // שדה השם נעול עד שלוחצים עליו, כדי שהמקלדת לא תיפתח בכל פעם שעוברים דרכו בחצים
  const [typing, setTyping] = useState(false);
  // תוכנית שנבנתה במפת הגוף מגיעה עם שם ותרגילים, ונשאר רק לשמור
  const [readyToSave] = useState(!draft.id && draft.name !== '' && draft.exerciseIds.length > 0);
  // תרגילים כבויים נשארים בטיוטה, ורק לא מוצגים
  const selected = draft.exerciseIds.map(findExercise).filter((ex) => ex && isVisible(ex));
  // הרשימה נפתחת על קבוצת השרירים הראשונה שבתוכנית
  const [filter, setFilter] = useState(() => ({
    muscle: (
      MUSCLE_GROUPS.find(({ id }) => selected.some((ex) => ex.muscle === id)) ?? MUSCLE_GROUPS[0]
    ).id,
    equipment: 'all',
  }));

  const updateDraft = (changes) => {
    setError('');
    onChange({ ...draft, ...changes });
  };

  const toggleExercise = (id) => {
    updateDraft({
      exerciseIds: draft.exerciseIds.includes(id)
        ? draft.exerciseIds.filter((item) => item !== id)
        : [...draft.exerciseIds, id],
    });
  };

  const startTyping = () => {
    if (typing) return;
    const input = nameRef.current;
    // אנדרואיד פותח את המקלדת רק כשהפוקוס נכנס לשדה שכבר פתוח להקלדה
    input.blur();
    flushSync(() => setTyping(true));
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  };

  // אישור בשלט פותח את המקלדת. אישור במקלדת סוגר אותה ועובר לשלב הבא
  const handleNameKeyDown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key !== 'Enter') {
      // במקלדת של מחשב אפשר פשוט להתחיל להקליד
      if (e.key.length === 1) startTyping();
      return;
    }
    e.preventDefault();
    if (e.repeat) return;
    if (!typing) {
      startTyping();
      return;
    }
    const next =
      draft.exerciseIds.length > 0
        ? saveRef.current
        : document.querySelector('.exercises-filters button');
    next.focus();
  };

  const handleSave = () => {
    const name = draft.name.trim();
    if (!name) {
      setError('צריך לתת שם לתוכנית');
      nameRef.current.focus();
    } else if (draft.exerciseIds.length === 0) {
      setError('צריך לבחור לפחות תרגיל אחד');
    } else {
      onSave({ ...draft, name });
    }
  };

  return (
    <main className="program-editor">
      <section className="panel panel--managing program-editor__header">
        <div className="program-editor__top">
          <h1 className="program-editor__title">
            {draft.id ? `✎ עריכת תוכנית: ${savedName}` : '✎ יצירת תוכנית חדשה'}
          </h1>
          <button type="button" className="btn program-editor__back" onClick={onBack}>
            → חזרה
          </button>
        </div>

        <label className="program-editor__label">
          שם התוכנית:
          <input
            ref={nameRef}
            type="text"
            className="program-editor__input"
            value={draft.name}
            readOnly={!typing}
            onChange={(e) => updateDraft({ name: e.target.value })}
            onClick={startTyping}
            onBlur={() => setTyping(false)}
            onKeyDown={handleNameKeyDown}
            enterKeyHint="done"
            data-autofocus={!readyToSave || undefined}
            placeholder="למשל: אימון כוח מהיר"
          />
        </label>

        {selected.length === 0 ? (
          <p className="manage-notice program-editor__notice">
            בחרו תרגילים מהרשימה למטה. לחיצה על כרטיס מוסיפה אותו לתוכנית.
          </p>
        ) : (
          <div className="program-editor__selected" aria-label="התרגילים בתוכנית">
            {selected.map((ex, i) => (
              <button
                key={ex.id}
                type="button"
                className="btn program-editor__chip"
                aria-label={`הסרת ${ex.title}`}
                onClick={() => toggleExercise(ex.id)}
              >
                {i + 1}. {ex.title} ✕
              </button>
            ))}
          </div>
        )}
      </section>

      <ExerciseBrowser
        filter={filter}
        onFilterChange={setFilter}
        programExercises={selected}
        isVisible={isVisible}
        renderCard={(ex) => {
          const order = selected.indexOf(ex) + 1;
          return (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              order={order || undefined}
              pressed={order > 0}
              onClick={() => toggleExercise(ex.id)}
            >
              <span>משקל שמור: {weights[ex.id]} ק״ג</span>
              <span className="exercise-card__state">{order ? '✓ בתוכנית' : '+ הוספה'}</span>
            </ExerciseCard>
          );
        }}
      />

      <ActionBar title={`${selected.length} תרגילים בתוכנית`} error={error}>
        <button
          ref={saveRef}
          type="button"
          className="btn action-bar__primary program-editor__save"
          data-bar-focus
          data-autofocus={readyToSave || undefined}
          onClick={handleSave}
        >
          {draft.id ? 'שמור שינויים' : 'שמור תוכנית'}
        </button>
        <button
          type="button"
          className="btn action-bar__secondary program-editor__cancel"
          onClick={onCancel}
        >
          ביטול
        </button>
      </ActionBar>
    </main>
  );
}
