/*
 * התרגילים שהטלפון יודע לספור בהם חזרות, ולאן היד זזה בהם (ראו createRepCounter).
 * מתאימים רק תרגילים שבהם היד עוברת מרחק גדול, הלוך וחזור.
 */
const REP_AXES = {
  'chest-037': 'horizontal', // לחיצת חזה במכשיר
  'chest-040': 'turn', // פרפר במכשיר. האמה מסתובבת לצד
  'back-011': 'vertical', // פולי עליון
  'back-043': 'horizontal', // חתירה בישיבה בכבל
};

export const getRepAxis = (exerciseId) => REP_AXES[exerciseId] ?? null;
