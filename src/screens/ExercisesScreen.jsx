import React from 'react';
import ActionBar from '../components/ActionBar.jsx';
import EquipmentToggles from '../components/EquipmentToggles.jsx';
import ExerciseBrowser from '../components/ExerciseBrowser.jsx';
import ExerciseCard from '../components/ExerciseCard.jsx';
import { EXERCISES } from '../data/exercises.js';

export default function ExercisesScreen({
  getWeightText,
  filter,
  onFilterChange,
  lastExerciseId,
  selectedIds,
  onToggleSelected,
  onClearSelected,
  onStartSelected,
  onCreateProgram, // לא בממשק החדש: שם יוצרים רק מהתוכניות
  onStartExercise,
  hidden,
  isVisible,
  onToggleHidden,
  managing,
  onManagingChange,
}) {
  const hiddenCount = EXERCISES.filter((ex) => !isVisible(ex)).length;

  const renderSelectable = (ex) => {
    const order = selectedIds.indexOf(ex.id) + 1;
    return (
      <ExerciseCard
        key={ex.id}
        exercise={ex}
        order={order || undefined}
        pressed={order > 0}
        autofocus={ex.id === lastExerciseId}
        onClick={() => onToggleSelected(ex.id)}
      >
        <span>משקל שמור: {getWeightText(ex.id)}</span>
        <button
          type="button"
          className="btn exercise-card__start"
          aria-label={`התחל: ${ex.title}`}
          onClick={() => onStartExercise(ex.id)}
        >
          התחל ←
        </button>
      </ExerciseCard>
    );
  };

  const renderManaged = (ex) => {
    const enabled = !hidden.exercises.includes(ex.id);
    return (
      <ExerciseCard
        key={ex.id}
        exercise={ex}
        off={!enabled}
        pressed={enabled}
        onClick={() => onToggleHidden('exercises', ex.id)}
      >
        <span className="exercise-card__state">{enabled ? '✓ מופעל' : '✕ כבוי'}</span>
        <span>{enabled ? 'לחץ לכיבוי' : 'לחץ להפעלה'}</span>
      </ExerciseCard>
    );
  };

  return (
    <main>
      <ExerciseBrowser
        filter={filter}
        onFilterChange={onFilterChange}
        // במצב התאמה מוצגים גם תרגילים שכובו אחד-אחד, כדי שאפשר יהיה להפעיל אותם.
        // תרגילים של ציוד כבוי מוסתרים, ומפעילים אותם דרך כפתור הציוד
        isVisible={managing ? (ex) => !hidden.equipment.includes(ex.equipment) : isVisible}
        autofocus
        focusExerciseId={lastExerciseId}
        renderCard={managing ? renderManaged : renderSelectable}
        action={
          <button
            type="button"
            className={`btn manage-button${managing ? ' manage-button--active' : ''}`}
            aria-pressed={managing}
            onClick={() => onManagingChange(!managing)}
          >
            {managing
              ? '✓ סיום'
              : `התאמה לחדר הכושר${hiddenCount > 0 ? ` (${hiddenCount} כבויים)` : ''}`}
          </button>
        }
      >
        {managing ? (
          <EquipmentToggles
            hiddenEquipment={hidden.equipment}
            onToggle={(id) => onToggleHidden('equipment', id)}
          />
        ) : (
          <p className="exercises-hint">
            לחיצה על כרטיס בוחרת אותו. אפשר לבחור כמה תרגילים ולהתחיל אימון מהיר.
          </p>
        )}
      </ExerciseBrowser>

      {!managing && selectedIds.length > 0 && (
        <ActionBar title={`נבחרו ${selectedIds.length} תרגילים`}>
          <button
            type="button"
            className="btn action-bar__start"
            data-bar-focus
            onClick={onStartSelected}
          >
            התחלת אימון מהיר
          </button>
          {onCreateProgram && (
            <button type="button" className="btn action-bar__primary" onClick={onCreateProgram}>
              + יצירת תוכנית מהבחירה
            </button>
          )}
          <button type="button" className="btn action-bar__secondary" onClick={onClearSelected}>
            ניקוי
          </button>
        </ActionBar>
      )}
    </main>
  );
}
