import React from 'react';
import EquipmentToggles from '../components/EquipmentToggles.jsx';
import ExerciseCard from '../components/ExerciseCard.jsx';
import FilterTabs from '../components/FilterTabs.jsx';
import {
  EXERCISES,
  MUSCLE_GROUPS,
  filterExercises,
  getEquipmentOptions,
} from '../data/exercises.js';
import '../styles/exercises.css';

export default function ExercisesScreen({
  weights,
  filter,
  onFilterChange,
  lastExerciseId,
  onStartExercise,
  hidden,
  isVisible,
  onToggleHidden,
  managing,
  onManagingChange,
}) {
  // במצב התאמה מוצגים גם התרגילים הכבויים, כדי שאפשר יהיה להפעיל אותם
  const shown = managing ? undefined : isVisible;
  const equipmentOptions = getEquipmentOptions(filter.muscle, shown);
  // הציוד שסוננו לפיו כובה בינתיים: חוזרים ל"הכל"
  const equipment = equipmentOptions.some((option) => option.id === filter.equipment)
    ? filter.equipment
    : 'all';
  const exercises = filterExercises(filter.muscle, equipment, shown);
  const hiddenCount = EXERCISES.filter((ex) => !isVisible(ex)).length;
  // בחזרה מאימון הפוקוס חוזר לכרטיס שממנו יצאנו
  const returnToCard = exercises.some((ex) => ex.id === lastExerciseId);

  return (
    <main>
      <div className="exercises-filters">
        <FilterTabs
          label="קבוצות שרירים"
          options={MUSCLE_GROUPS}
          value={filter.muscle}
          autofocus={!returnToCard}
          onChange={(muscle) => onFilterChange({ muscle, equipment: 'all' })}
        />
        <div className="exercises-filters__row">
          <FilterTabs
            small
            label="סוג ציוד"
            options={equipmentOptions}
            value={equipment}
            onChange={(id) => onFilterChange({ ...filter, equipment: id })}
          />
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
        </div>
        {managing && (
          <EquipmentToggles
            hiddenEquipment={hidden.equipment}
            onToggle={(id) => onToggleHidden('equipment', id)}
          />
        )}
      </div>

      {exercises.length === 0 && (
        <p className="exercises-empty">
          כל התרגילים בקבוצה הזו כבויים. אפשר להפעיל אותם דרך ״התאמה לחדר הכושר״.
        </p>
      )}
      <section className="exercises" aria-label="תרגילים">
        {exercises.map((ex) => (
          <ExerciseCard
            key={ex.id}
            exercise={ex}
            weight={weights[ex.id]}
            autofocus={ex.id === lastExerciseId}
            managing={managing}
            enabled={!hidden.exercises.includes(ex.id)}
            equipmentEnabled={!hidden.equipment.includes(ex.equipment)}
            onClick={() =>
              managing ? onToggleHidden('exercises', ex.id) : onStartExercise(ex.id)
            }
          />
        ))}
      </section>
    </main>
  );
}
