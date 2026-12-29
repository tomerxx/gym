import React from 'react';
import FilterTabs from './FilterTabs.jsx';
import { MuscleIcon } from './Muscle.jsx';
import { MUSCLE_GROUPS, filterExercises, getEquipmentOptions } from '../data/exercises.js';
import { EQUIPMENT_ICONS, MUSCLE_THEME } from '../data/theme.js';
import '../styles/exercises.css';

/**
 * סינון לפי שריר וציוד, ורשת כרטיסי תרגילים.
 * משותף לעמוד התרגילים ולעריכת תוכנית.
 *
 * isVisible  - אילו תרגילים להציג; ללא ערך מוצגים כולם
 * programExercises - תרגילי התוכנית שבעריכה, לסימון קבוצות השרירים שלה
 * action     - כפתור נוסף בשורת הציוד
 * children   - תוכן בין הסינון לרשת
 * renderCard - (exercise) => כרטיס
 */
export default function ExerciseBrowser({
  filter,
  onFilterChange,
  isVisible,
  focusExerciseId,
  autofocus,
  programExercises = [],
  action,
  children,
  renderCard,
}) {
  const equipmentOptions = getEquipmentOptions(filter.muscle, isVisible);
  // הציוד שסוננו לפיו כובה בינתיים: חוזרים ל"הכל"
  const equipment = equipmentOptions.some((option) => option.id === filter.equipment)
    ? filter.equipment
    : 'all';
  const exercises = filterExercises(filter.muscle, equipment, isVisible);
  const focusOnCard = exercises.some((ex) => ex.id === focusExerciseId);

  return (
    <>
      <div className="exercises-filters">
        <FilterTabs
          label="קבוצות שרירים"
          options={MUSCLE_GROUPS.map((group) => ({
            ...group,
            icon: <MuscleIcon muscle={group.id} />,
            tint: MUSCLE_THEME[group.id].tint,
            inProgram: programExercises.filter((ex) => ex.muscle === group.id).length,
          }))}
          value={filter.muscle}
          autofocus={autofocus && !focusOnCard}
          onChange={(muscle) => onFilterChange({ muscle, equipment: 'all' })}
        />
        <div className="exercises-filters__row">
          <FilterTabs
            small
            label="סוג ציוד"
            options={equipmentOptions.map((option) => {
              const Icon = EQUIPMENT_ICONS[option.id];
              return { ...option, icon: <Icon className="btn__icon" aria-hidden="true" /> };
            })}
            value={equipment}
            onChange={(id) => onFilterChange({ ...filter, equipment: id })}
          />
          {action}
        </div>
        {children}
      </div>

      {exercises.length === 0 && (
        <p className="exercises-empty">
          כל התרגילים בקבוצה הזו כבויים. אפשר להפעיל אותם ב״תרגילים לפי שריר״, דרך ״התאמה לחדר
          הכושר״.
        </p>
      )}
      <section className="exercises" aria-label="תרגילים" data-bar-area>
        {exercises.map(renderCard)}
      </section>
    </>
  );
}
