import { EXERCISES, findExercise } from './exercises.js';

/*
 * השריר העיקרי של כל תרגיל. קבוצות השרירים שבקטלוג רחבות מדי למפת הגוף:
 * "ידיים" כולל יד קדמית ואחורית, ו"רגליים" כולל גם ישבן ושוקיים.
 * כאן רשומים רק תרגילים ששונים מברירת המחדל של הקבוצה שלהם. המספרים הם סוף המזהה.
 * השיוך נבדק מול התמונות, שבהן השריר שעובד צבוע באדום.
 */
const DEFAULT_MUSCLE = {
  chest: 'chest',
  shoulders: 'shoulders',
  back: 'upperBack',
  legs: 'quads',
  arms: 'biceps',
  abs: 'abs',
};

const EXCEPTIONS = {
  // לחיצות צרות: בעיקר יד אחורית
  chest: { triceps: [3, 11, 31] },
  legs: {
    hamstrings: [
      15, 17, 27, 46, 48, 51, 58, 63, 64, 65, 71, 72, 76, 78, 81, 82, 99, 108, 109, 112,
    ],
    glutes: [7, 9, 28, 34, 36, 37, 41, 56, 57, 59, 68, 69, 74, 86, 90, 103, 110, 113],
    adductors: [35, 75],
    calves: [2, 18, 24, 25, 47, 52, 73, 80, 84, 85, 91, 100, 115],
    shins: [104, 111],
  },
  arms: {
    triceps: [
      2, 3, 5, 6, 7, 8, 13, 15, 18, 21, 23, 27, 28, 29, 32, 33, 36, 37, 38, 40, 41, 42, 43, 44, 54,
      61, 62, 63, 64, 65, 66, 68, 69, 74, 78, 79, 80, 84, 85, 86, 89, 90, 91, 95, 96, 100, 102, 104,
      105, 107, 109, 111, 112,
    ],
    // רק תרגילי שורש כף יד. כפיפות באחיזה הפוכה נשארות ביד הקדמית
    forearms: [12, 20, 114, 116],
    chest: [84],
  },
  back: {
    lowerBack: [3, 4, 6, 9, 21, 27, 31, 44, 45, 46, 47],
    hamstrings: [8, 23],
    glutes: [25, 28],
    shoulders: [42],
  },
  shoulders: { traps: [4, 30, 44, 46] },
  abs: { obliques: [4, 6, 7, 9, 17, 27, 28, 31] },
};

// חימום ואיזון: נשארים במאגר, אבל לא נכנסים לתוכנית שנבנית ממפת הגוף
const WARM_UPS = ['legs-002', 'legs-003', 'legs-066'];

const idNumber = (id) => Number(id.split('-').pop());

const muscleById = new Map(
  EXERCISES.map(({ id, muscle }) => {
    const exception = Object.entries(EXCEPTIONS[muscle] ?? {}).find(([, numbers]) =>
      numbers.includes(idNumber(id))
    );
    return [id, exception ? exception[0] : DEFAULT_MUSCLE[muscle]];
  })
);

export const getMuscle = (exerciseId) => muscleById.get(exerciseId);

/*
 * האזורים שאפשר לסמן במפת הגוף, לפי סדר האימון: שרירים גדולים קודם.
 * muscles - השרירים שנצבעים
 * pattern - מאיזה שריר לוקחים כל תרגיל, לפי הסדר, במחזוריות
 * min - מספר תרגילים מינימלי, כדי שכל חלקי האזור ייכללו
 * only - רק התרגילים האלה מתאימים לאזור
 */
export const BODY_REGIONS = [
  {
    id: 'legs',
    name: 'רגליים',
    muscles: ['quads', 'hamstrings', 'adductors'],
    pattern: ['quads', 'hamstrings', 'quads', 'hamstrings', 'adductors'],
    min: 2,
  },
  {
    id: 'back',
    name: 'גב',
    muscles: ['upperBack', 'lowerBack'],
    pattern: ['upperBack', 'upperBack', 'lowerBack', 'upperBack'],
    min: 1,
  },
  { id: 'chest', name: 'חזה', muscles: ['chest'], pattern: ['chest'], min: 1 },
  { id: 'glutes', name: 'ישבן', muscles: ['glutes'], pattern: ['glutes'], min: 1 },
  { id: 'shoulders', name: 'כתפיים', muscles: ['shoulders'], pattern: ['shoulders'], min: 1 },
  {
    id: 'traps',
    name: 'טרפז',
    note: 'בין הצוואר לכתפיים',
    muscles: ['traps'],
    pattern: ['traps'],
    min: 1,
  },
  {
    id: 'arms',
    name: 'ידיים',
    note: 'יד קדמית ויד אחורית',
    muscles: ['biceps', 'triceps'],
    pattern: ['biceps', 'triceps'],
    min: 2,
  },
  { id: 'forearms', name: 'אמות', muscles: ['forearms'], pattern: ['forearms'], min: 1 },
  {
    // השרירים שמפעילים את כף היד נמצאים באמה. לכאן נכנסים רק תרגילים שעובדים על האחיזה
    id: 'hands',
    name: 'כפות ידיים',
    note: 'חיזוק האחיזה',
    muscles: ['hands'],
    pattern: ['forearms'],
    only: ['arm-116', 'arm-114'],
    min: 1,
  },
  {
    id: 'calves',
    name: 'שוקיים',
    muscles: ['calves', 'shins'],
    pattern: ['calves', 'calves', 'shins'],
    min: 1,
  },
  {
    id: 'abs',
    name: 'בטן',
    muscles: ['abs', 'obliques'],
    pattern: ['abs', 'abs', 'obliques'],
    min: 1,
  },
];

// תרגילים מועדפים לכל שריר, כך שגם שניים או שלושה ראשונים מכסים חלקים שונים שלו. אחריהם באים שאר התרגילים, לפי הסדר בקטלוג
const PREFERRED = {
  chest: ['chest-037', 'chest-027', 'chest-040', 'chest-022', 'chest-018', 'chest-043'],
  shoulders: [
    'shoulders-029',
    'shoulders-022',
    'shoulders-025',
    'shoulders-011',
    'shoulders-035',
    'shoulders-018',
  ],
  traps: ['shoulders-030', 'shoulders-044', 'shoulders-046', 'shoulders-004'],
  biceps: ['arm-24', 'arm-55', 'arm-101', 'arm-57', 'arm-52'],
  triceps: ['arm-36', 'arm-80', 'arm-104', 'arm-62', 'arm-112'],
  forearms: ['arm-20', 'arm-12', 'arm-116', 'arm-114'],
  upperBack: ['back-011', 'back-043', 'back-024', 'back-016', 'back-034'],
  lowerBack: ['back-031', 'back-027', 'back-047'],
  quads: ['legs-077', 'legs-070', 'legs-044', 'legs-096', 'legs-040'],
  hamstrings: ['legs-046', 'legs-076', 'legs-071', 'legs-108'],
  adductors: ['legs-075', 'legs-035'],
  glutes: ['legs-069', 'legs-074', 'legs-041', 'legs-068', 'legs-037', 'legs-057'],
  calves: ['legs-080', 'legs-084', 'legs-052', 'legs-100', 'legs-024', 'legs-073'],
  shins: ['legs-111', 'legs-104'],
  abs: ['abs-024', 'abs-026', 'abs-019', 'abs-005', 'abs-013'],
  obliques: ['abs-027', 'abs-028', 'abs-017', 'abs-009'],
};

// ככל שמסמנים יותר אזורים, לוקחים פחות תרגילים מכל אחד, כדי שהאימון לא יתארך מדי
const EXERCISES_PER_REGION = [6, 4, 3, 2, 2];

/** כמה תרגילים לוקחים מכל אזור, לפי מספר האזורים שסומנו */
export const getExercisesPerRegion = (regionCount) => EXERCISES_PER_REGION[regionCount - 1] ?? 1;

// ממספר האזורים הזה התוכנית נקראת "גוף מלא", במקום שם ארוך עם כל האזורים
const FULL_BODY_REGIONS = 7;

const canUse = (region, ex) =>
  !WARM_UPS.includes(ex.id) &&
  (region.only ? region.only.includes(ex.id) : region.muscles.includes(getMuscle(ex.id)));

/** כמה תרגילים יש במאגר לאזור, כולל תרגילים כבויים */
export const countRegionExercises = (region) =>
  EXERCISES.filter((ex) => canUse(region, ex)).length;

function pickExercises(region, regionCount, isAvailable) {
  const count = Math.max(regionCount, region.min);
  const sources = [...new Set([...region.pattern, ...region.muscles])];
  const queues = Object.fromEntries(
    sources.map((muscle) => {
      const preferred = (PREFERRED[muscle] ?? []).map(findExercise);
      const rest = EXERCISES.filter((ex) => getMuscle(ex.id) === muscle && !preferred.includes(ex));
      return [
        muscle,
        [...preferred, ...rest].filter((ex) => isAvailable(ex) && canUse(region, ex)),
      ];
    })
  );
  const picked = [];
  for (let i = 0; picked.length < count; i += 1) {
    const wanted = region.pattern[i % region.pattern.length];
    // כשאין עוד תרגילים לשריר המבוקש, ממשיכים לשריר אחר באותו אזור
    const queue = [wanted, ...sources].map((m) => queues[m]).find((q) => q.length > 0);
    if (!queue) break;
    picked.push(queue.shift().id);
  }
  return picked;
}

export const getSelectedRegions = (regionIds) =>
  BODY_REGIONS.filter((region) => regionIds.includes(region.id));

/** בונה תוכנית לאזורים שסומנו: { name, exerciseIds } */
export function buildProgram(regionIds, isVisible) {
  const regions = getSelectedRegions(regionIds);
  const count = getExercisesPerRegion(regions.length);
  const names = regions.map((region) => region.name);
  const name =
    names.length >= FULL_BODY_REGIONS
      ? 'גוף מלא'
      : [names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' ו');
  // אמות וכפות ידיים חולקות תרגילים: כל תרגיל נכנס פעם אחת
  const exerciseIds = [];
  regions.forEach((region) => {
    const isAvailable = (ex) => isVisible(ex) && !exerciseIds.includes(ex.id);
    exerciseIds.push(...pickExercises(region, count, isAvailable));
  });
  return { name, exerciseIds };
}
