/*
 * התרגילים שהטלפון יודע לספור בהם חזרות, ולאן היד זזה בהם.
 * מתאימים רק תרגילים שבהם היד עוברת מרחק גדול, הלוך וחזור.
 */
const REP_AXES = {
  'chest-037': 'horizontal', // לחיצת חזה במכשיר
  'chest-040': 'horizontal', // פרפר במכשיר
  'back-011': 'vertical', // פולי עליון
  'back-043': 'horizontal', // חתירה בישיבה בכבל
};

export const getRepAxis = (exerciseId) => REP_AXES[exerciseId] ?? null;
