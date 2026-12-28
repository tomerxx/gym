import { CATALOG } from './catalog.js';

export const MUSCLE_GROUPS = [
  { id: 'chest', name: 'חזה' },
  { id: 'shoulders', name: 'כתפיים' },
  { id: 'legs', name: 'רגליים' },
  { id: 'back', name: 'גב' },
  { id: 'arms', name: 'ידיים' },
  { id: 'abs', name: 'בטן' },
];

// defaultWeight: משקל התחלתי בק״ג
export const EQUIPMENT = [
  { id: 'barbell', name: 'מוט', defaultWeight: 20 },
  { id: 'dumbbell', name: 'משקולות', defaultWeight: 10 },
  { id: 'cable', name: 'כבלים / פולי', defaultWeight: 15 },
  { id: 'machine', name: 'מכשירים', defaultWeight: 20 },
  { id: 'smith', name: 'סמית׳', defaultWeight: 20 },
  { id: 'bodyweight_gear', name: 'משקל גוף / אביזרים', defaultWeight: 0 },
  { id: 'bands_straps_kettlebell', name: 'גומיות / רצועות / קטלבל', defaultWeight: 0 },
];

const byId = (list) => new Map(list.map((item) => [item.id, item]));
const musclesById = byId(MUSCLE_GROUPS);
const equipmentById = byId(EQUIPMENT);

export const EXERCISES = CATALOG.map((ex) => {
  const equipment = equipmentById.get(ex.equipment);
  return {
    ...ex,
    defaultWeight: equipment.defaultWeight,
    muscleLabel: musclesById.get(ex.muscle).name,
    equipmentLabel: equipment.name,
  };
});

const exercisesById = byId(EXERCISES);
export const findExercise = (id) => exercisesById.get(id);

const showAll = () => true;

export const filterExercises = (muscle, equipment, isVisible = showAll) =>
  EXERCISES.filter(
    (ex) =>
      ex.muscle === muscle && (equipment === 'all' || ex.equipment === equipment) && isVisible(ex)
  );

// סוגי הציוד שיש להם תרגילים בקבוצת השרירים, עם מספר התרגילים בכל סוג
export function getEquipmentOptions(muscle, isVisible = showAll) {
  const options = [{ id: 'all', name: 'הכל' }, ...EQUIPMENT].map(({ id, name }) => ({
    id,
    name,
    count: filterExercises(muscle, id, isVisible).length,
  }));
  return options.filter((option) => option.count > 0);
}
