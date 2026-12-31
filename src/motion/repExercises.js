/*
 * לאן היד זזה בכל תרגיל (ראו createRepCounter), לספירת החזרות עם הטלפון.
 * בכל השאר סופרים תנועה הלוך וחזור לכל כיוון, וזה פחות מדויק.
 */
const REP_AXES = {
  'chest-037': 'horizontal', // לחיצת חזה במכשיר
  'chest-040': 'turn', // פרפר במכשיר. האמה מסתובבת לצד
  'back-011': 'vertical', // פולי עליון
  'back-043': 'horizontal', // חתירה בישיבה בכבל
};

export const getRepAxis = (exerciseId) => (exerciseId ? (REP_AXES[exerciseId] ?? 'any') : null);

// בתרגילים האלה הספירה מספיק טובה כדי לעבור לבד לתרגיל הבא
const AUTO_NEXT_IDS = ['chest-037', 'chest-040', 'back-011'];
export const TARGET_REPS = 10;
export const isTested = (exerciseId) => AUTO_NEXT_IDS.includes(exerciseId);
