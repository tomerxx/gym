const STORAGE_KEY = 'home_gym_workouts_v1';

const stringList = (value) =>
  Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];

const isWorkout = (value) =>
  typeof value?.date === 'string' && !Number.isNaN(Date.parse(value.date)) && !value.date.includes('/');

// סדר השדות קבוע, כדי שאפשר יהיה להשוות, ואין undefined, כי Firestore לא מקבל אותו
const cleanWorkout = ({ date, programId, programName, userIds, completedIds, skippedIds }) => ({
  date,
  programId: programId ?? null,
  programName: programName ?? '',
  userIds: stringList(userIds),
  completedIds: stringList(completedIds),
  skippedIds: stringList(skippedIds),
});

/** רק רשומות תקינות, מהישנה לחדשה */
export const cleanWorkouts = (workouts) =>
  (Array.isArray(workouts) ? workouts : [])
    .filter(isWorkout)
    .map(cleanWorkout)
    .sort((a, b) => (a.date < b.date ? -1 : 1));

/** אימונים שהסתיימו: מה בוצע ועל מה דילגו. עדיין אין מסך שמציג אותם. */
export function loadWorkouts() {
  try {
    return cleanWorkouts(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return [];
  }
}

export function saveWorkouts(workouts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
  } catch {
    // האחסון חסום או מלא: ממשיכים לעבוד בלי שמירה
  }
}

/** השעה היא גם המזהה של האימון */
export const createWorkoutRecord = (workout) =>
  cleanWorkout({ ...workout, date: new Date().toISOString() });
