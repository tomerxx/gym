const STORAGE_KEY = 'home_gym_workouts_v1';

/** התוכנית האחרונה שהתאמנו בה במכשיר הזה, או undefined */
export function loadLastProgramId() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY))?.at(-1)?.programId;
  } catch {
    return undefined;
  }
}

/** שומר אימון שהסתיים: מה בוצע ועל מה דילגו. עדיין אין מסך שמציג את זה. */
export function logWorkout({ programId, programName, userIds, completedIds, skippedIds }) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const workouts = Array.isArray(saved) ? saved : [];
    const date = new Date().toISOString();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        ...workouts,
        { date, programId, programName, userIds, completedIds, skippedIds },
      ])
    );
  } catch {
    // האחסון חסום או מלא: ממשיכים לעבוד בלי שמירה
  }
}
