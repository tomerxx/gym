import React, { useState } from 'react';
import FilterTabs from './FilterTabs.jsx';
import {
  MUSCLE_GROUPS,
  filterExercises,
  findExercise,
  getEquipmentOptions,
} from '../data/exercises.js';
import '../styles/program-form.css';

/** טופס יצירה ועריכה. draft.id ריק בתוכנית חדשה. */
export default function ProgramForm({ draft, isVisible, onChange, onSave, onCancel }) {
  const [error, setError] = useState('');
  const [filter, setFilter] = useState({ muscle: MUSCLE_GROUPS[0].id, equipment: 'all' });
  // תרגילים כבויים נשארים בטיוטה, ורק לא מוצגים
  const selected = draft.exerciseIds.map(findExercise).filter((ex) => ex && isVisible(ex));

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

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setError('צריך לתת שם לתוכנית');
    } else if (draft.exerciseIds.length === 0) {
      setError('צריך לבחור לפחות תרגיל אחד');
    } else {
      setError('');
      onSave({ ...draft, name });
    }
  };

  return (
    <form className="panel program-form" onSubmit={handleSubmit}>
      <h2 className="panel__title">{draft.id ? 'עריכת תוכנית' : 'יצירת תוכנית חדשה'}</h2>

      <label className="program-form__label">
        שם התוכנית:
        <input
          type="text"
          className="program-form__input"
          value={draft.name}
          onChange={(e) => updateDraft({ name: e.target.value })}
          data-autofocus
          placeholder="למשל: אימון כוח מהיר"
        />
      </label>

      {selected.length > 0 && (
        <>
          <div className="program-form__label">נבחרו {selected.length} (לחיצה מסירה):</div>
          <div className="program-form__selected">
            {selected.map((ex) => (
              <button
                key={ex.id}
                type="button"
                className="picker__item picker__item--checked"
                aria-label={`הסרת ${ex.title}`}
                onClick={() => toggleExercise(ex.id)}
              >
                ✕ {ex.title}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="program-form__label">
        בחר תרגילים:
        <span className="program-form__hint">חץ שמאלה בקצה הרשימה עובר לשמירה</span>
      </div>
      <FilterTabs
        small
        label="קבוצות שרירים"
        options={MUSCLE_GROUPS}
        value={filter.muscle}
        onChange={(muscle) => setFilter({ muscle, equipment: 'all' })}
      />
      <FilterTabs
        small
        label="סוג ציוד"
        options={getEquipmentOptions(filter.muscle, isVisible)}
        value={filter.equipment}
        onChange={(equipment) => setFilter({ ...filter, equipment })}
      />
      <div className="picker" data-scroll-area>
        {filterExercises(filter.muscle, filter.equipment, isVisible).map((ex) => {
          const checked = draft.exerciseIds.includes(ex.id);
          return (
            <button
              key={ex.id}
              type="button"
              className={`picker__item${checked ? ' picker__item--checked' : ''}`}
              aria-pressed={checked}
              onClick={() => toggleExercise(ex.id)}
            >
              {checked ? '✓ ' : '+ '}
              {ex.title}
              <span className="picker__equipment">{ex.equipmentLabel}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="program-form__error" role="alert">
          {error}
        </div>
      )}

      <div className="program-form__actions">
        <button type="submit" className="btn program-form__save" data-scroll-exit>
          {draft.id ? 'שמור שינויים' : 'שמור תוכנית'}
        </button>
        <button type="button" className="btn program-form__cancel" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </form>
  );
}
