import React from 'react';
import ActionBar from '../components/ActionBar.jsx';
import EquipmentToggles from '../components/EquipmentToggles.jsx';
import ExerciseBrowser from '../components/ExerciseBrowser.jsx';
import ExerciseCard from '../components/ExerciseCard.jsx';
import { EXERCISES } from '../data/exercises.js';

export default function ExercisesScreen({
  weights,
  filter,
  onFilterChange,
  lastExerciseId,
  selectedIds,
  onToggleSelected,
  onClearSelected,
  onStartSelected,
  onCreateProgram,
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
        <span>משקל שמור: {weights[ex.id]} ק״ג</span>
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
    const equipmentEnabled = !hidden.equipment.includes(ex.equipment);
    const enabled = !hidden.exercises.includes(ex.id);
    return (
      <ExerciseCard
        key={ex.id}
        exercise={ex}
        off={!enabled || !equipmentEnabled}
        // כשהציוד כולו כבוי, מפעילים קודם את הציוד
        disabled={!equipmentEnabled}
        pressed={enabled && equipmentEnabled}
        onClick={() => onToggleHidden('exercises', ex.id)}
      >
        <span className="exercise-card__state">
          {!equipmentEnabled ? '✕ הציוד כבוי' : enabled ? '✓ מופעל' : '✕ כבוי'}
        </span>
        {equipmentEnabled && <span>{enabled ? 'לחץ לכיבוי' : 'לחץ להפעלה'}</span>}
      </ExerciseCard>
    );
  };

  return (
    <main>
      <ExerciseBrowser
        filter={filter}
        onFilterChange={onFilterChange}
        // במצב התאמה מוצגים גם התרגילים הכבויים, כדי שאפשר יהיה להפעיל אותם
        isVisible={managing ? undefined : isVisible}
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
          <button type="button" className="btn action-bar__primary" onClick={onCreateProgram}>
            + יצירת תוכנית מהבחירה
          </button>
          <button type="button" className="btn action-bar__secondary" onClick={onClearSelected}>
            ניקוי
          </button>
        </ActionBar>
      )}
    </main>
  );
}
