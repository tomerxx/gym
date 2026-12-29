import { findExercise } from './exercises.js';
import { getMuscle } from './muscles.js';

const list = (group, numbers) =>
  numbers.map((n) => `${group}-${group === 'arm' ? n : String(n).padStart(3, '0')}`);

/*
 * דעת המאמן: כללי אימון מקובלים, בלי AI.
 * לכל אזור יש חלקים שכדאי לעבוד על כולם. התרגיל הראשון הפעיל בכל חלק הוא ההצעה כשהחלק חסר.
 * muscles - השרירים (כמו ב-muscles.js) שתרגיליהם שייכים לאזור
 * focus   - על מה לעבוד
 * dose    - סטים וחזרות
 */
const AREAS = [
  {
    id: 'quads',
    name: 'ירך קדמית',
    muscles: ['quads'],
    focus: 'להתחיל בתרגיל גדול כמו לחיצת רגליים או סקוואט, ואחריו פשיטת ברכיים.',
    dose: '3 סטים של 8–12 חזרות',
    parts: [
      {
        name: 'תרגיל גדול',
        ids: list(
          'legs',
          [
            77, 96, 92, 40, 44, 50, 23, 107, 1, 4, 5, 6, 8, 10, 11, 12, 13, 14, 16, 19, 20, 21, 22,
            26, 29, 30, 31, 32, 33, 38, 39, 42, 43, 45, 49, 53, 54, 55, 60, 61, 62, 67, 83, 87, 88,
            89, 93, 94, 95, 97, 98, 101, 102, 105, 106, 114,
          ]
        ),
      },
      { name: 'בידוד הירך', ids: list('legs', [70, 79, 116]) },
    ],
  },
  {
    id: 'hamstrings',
    name: 'ירך אחורית',
    muscles: ['hamstrings'],
    focus: 'שני סוגי תנועה: דדליפט רומני שמותח את השריר, וכפיפת ברכיים.',
    dose: '3 סטים של 8–12 חזרות',
    parts: [
      {
        name: 'דדליפט',
        ids: [
          ...list('legs', [46, 17, 108, 27, 48, 51, 63, 15, 64, 65]),
          ...list('back', [23, 8]),
        ],
      },
      { name: 'כפיפת ברכיים', ids: list('legs', [76, 71, 109, 72, 78, 81, 58, 82, 99, 112]) },
    ],
  },
  {
    id: 'glutes',
    name: 'ישבן',
    muscles: ['glutes'],
    focus: 'התרגיל המרכזי הוא דחיפת אגן, ואחריו הרחקת ירך לישבן הצידי.',
    dose: '3 סטים של 8–12 חזרות',
    parts: [
      {
        name: 'דחיפת אגן',
        ids: [
          ...list('legs', [69, 41, 9, 103, 57, 7, 90, 56, 68, 36, 37, 110, 28, 59, 113]),
          ...list('back', [25, 28]),
        ],
      },
      { name: 'ישבן צידי', ids: list('legs', [74, 34, 86]) },
    ],
  },
  {
    id: 'back',
    name: 'גב',
    muscles: ['upperBack'],
    focus: 'משיכה מלמעלה מרחיבה את הגב, וחתירה מעבה אותו. צריך את שתיהן.',
    dose: '3 סטים של 8–12 חזרות',
    parts: [
      {
        name: 'רוחב: משיכה מלמעלה',
        ids: list('back', [11, 33, 17, 38, 1, 10, 14, 15, 16, 18, 19, 26, 39, 40]),
      },
      {
        name: 'עובי: חתירה',
        ids: list(
          'back',
          [43, 34, 24, 2, 5, 7, 12, 13, 20, 22, 29, 30, 32, 35, 36, 37, 41, 48]
        ),
      },
    ],
  },
  {
    id: 'lowerBack',
    name: 'גב תחתון',
    muscles: ['lowerBack'],
    focus: 'לעבוד לאט ובמשקל קל עד בינוני, בלי תנועות חדות.',
    dose: '2–3 סטים של 12–15 חזרות',
    parts: [],
  },
  {
    id: 'chest',
    name: 'חזה',
    muscles: ['chest'],
    focus: 'להתחיל בלחיצה, להוסיף שיפוע חיובי לחזה העליון, ולסיים בפרפר.',
    dose: '3 סטים של 8–12 חזרות',
    parts: [
      {
        name: 'לחיצה',
        ids: [
          ...list(
            'chest',
            [
              37, 22, 43, 1, 48, 4, 5, 7, 9, 12, 13, 19, 21, 24, 30, 33, 35, 38, 41, 42, 44, 45, 49,
              51,
            ]
          ),
          'arm-84',
        ],
      },
      {
        name: 'חזה עליון',
        ids: list('chest', [27, 39, 10, 50, 14, 28, 15, 16, 20, 29, 36, 47]),
      },
      {
        name: 'פרפר',
        ids: list('chest', [40, 26, 18, 46, 17, 15, 16, 25, 28, 29, 32]),
      },
    ],
  },
  {
    id: 'shoulders',
    name: 'כתפיים',
    muscles: ['shoulders'],
    focus: 'לכתף שלושה חלקים. האחורי הוא זה ששוכחים, והוא חשוב ליציבה.',
    dose: '3 סטים של 10–15 חזרות',
    parts: [
      {
        name: 'כתף קדמית',
        ids: list('shoulders', [29, 37, 33, 18, 1, 3, 5, 10, 16, 17, 20, 23, 31, 38, 45]),
      },
      {
        name: 'כתף אמצעית',
        ids: [...list('shoulders', [22, 35, 7, 28, 6, 15, 24, 32, 34, 47]), 'back-042'],
      },
      {
        name: 'כתף אחורית',
        ids: list('shoulders', [25, 36, 11, 41, 2, 8, 12, 19, 26, 27, 39, 42, 43, 48]),
      },
    ],
  },
  {
    id: 'traps',
    name: 'טרפז',
    muscles: ['traps'],
    focus: 'משיכת כתפיים ישר למעלה, עם עצירה של שנייה למעלה. לא לסובב את הכתפיים.',
    dose: '3 סטים של 12–15 חזרות',
    parts: [
      { name: 'טרפז עליון', ids: list('shoulders', [30, 46, 4]) },
      { name: 'טרפז תחתון', ids: list('shoulders', [44, 21, 14]) },
    ],
  },
  {
    id: 'biceps',
    name: 'יד קדמית',
    muscles: ['biceps'],
    focus: 'כפיפה רגילה, ואחריה כפיפת פטישים שמעבה את הזרוע. המרפקים צמודים לגוף.',
    dose: '3 סטים של 10–12 חזרות',
    parts: [
      { name: 'כפיפת פטישים', ids: list('arm', [55, 25, 47, 53, 59, 71]) },
    ],
  },
  {
    id: 'triceps',
    name: 'יד אחורית',
    muscles: ['triceps'],
    focus: 'דחיקה למטה, ותרגיל מעל הראש שמותח את הראש הארוך של השריר.',
    dose: '3 סטים של 10–12 חזרות',
    parts: [{ name: 'מעל הראש', ids: list('arm', [80, 40, 90, 15, 18, 41, 79, 89, 2]) }],
  },
  {
    id: 'forearms',
    name: 'אמות',
    muscles: ['forearms'],
    focus: 'כפיפת שורש כף היד לשני הכיוונים, ותרגיל אחיזה. משקל קל ותנועה איטית.',
    dose: '2–3 סטים של 15–20 חזרות',
    parts: [
      { name: 'פנים האמה', ids: ['arm-20'] },
      { name: 'גב האמה', ids: ['arm-12'] },
      { name: 'אחיזה', ids: ['arm-116', 'arm-114'] },
    ],
  },
  {
    id: 'calves',
    name: 'שוקיים',
    muscles: ['calves', 'shins'],
    focus: 'הרמת עקבים בעמידה ובישיבה עובדת על שרירים שונים. לעלות עד הסוף ולרדת לאט.',
    dose: '3 סטים של 12–20 חזרות',
    parts: [
      { name: 'בעמידה', ids: list('legs', [80, 52, 100, 24, 85, 73, 91, 115, 25]) },
      { name: 'בישיבה', ids: list('legs', [84, 47, 18]) },
      { name: 'קדמת השוק', ids: list('legs', [111, 104]) },
    ],
  },
  {
    id: 'abs',
    name: 'בטן',
    muscles: ['abs', 'obliques'],
    focus: 'לא רק כפיפות: גם הרמת אגן או רגליים, אלכסונים, ותרגיל ייצוב.',
    dose: '2–3 סטים של 12–20 חזרות, או החזקה של 30 שניות',
    parts: [
      { name: 'כפיפת בטן', ids: list('abs', [24, 13, 5, 1, 8, 10, 11, 12, 15, 16, 18, 29]) },
      { name: 'בטן תחתונה', ids: list('abs', [26, 20, 21, 23, 25]) },
      { name: 'אלכסונים', ids: list('abs', [27, 17, 9, 28, 6, 7, 31, 1, 10, 16]) },
      { name: 'ייצוב', ids: list('abs', [19, 28, 14, 4, 2, 3, 22, 32]) },
    ],
  },
];

const LONG_WORKOUT = 10; // תרגילים
const MINUTES_PER_EXERCISE = 6; // 3 סטים עם מנוחה

const FOCUSED_AREAS = 2; // עד כמה אזורים כל אזור בתוכנית הוא העיקר שלה

const areaOf = (id) => AREAS.find(({ muscles }) => muscles.includes(getMuscle(id)));

/**
 * דעת המאמן על תוכנית: { minutes, areas, tips }
 * parts: רק באזור שהתוכנית מתמקדת בו. תרגיל אחד לאזור באימון כללי הוא בסדר גמור
 * לכל חלק: covered - יש לו תרגיל בתוכנית, suggestion - תרגיל שאפשר להוסיף, או null כשאין פעיל
 */
export function getAdvice(exerciseIds, isVisible) {
  const present = AREAS.filter((area) => exerciseIds.some((id) => areaOf(id) === area));
  const has = (...ids) => present.some(({ id }) => ids.includes(id));

  const isFocused = (area) =>
    exerciseIds.length < LONG_WORKOUT &&
    (present.length <= FOCUSED_AREAS ||
      exerciseIds.filter((id) => areaOf(id) === area).length > 1);

  const areas = present.map((area) => ({
    ...area,
    parts: (isFocused(area) ? area.parts : []).map((part) => ({
      name: part.name,
      covered: part.ids.some((item) => exerciseIds.includes(item)),
      suggestion: part.ids.map(findExercise).find(isVisible) ?? null,
    })),
  }));

  const tips = [];
  if (exerciseIds.length > LONG_WORKOUT) {
    tips.push('זה אימון ארוך. עדיף לחלק אותו לשני ימים, או להוריד תרגילים.');
  }
  if (has('chest') && !has('back')) {
    tips.push('יש כאן חזה בלי גב. כדאי שבאימון אחר השבוע יהיה גם גב, כדי לשמור על יציבה.');
  }
  if (has('quads') && !has('hamstrings', 'glutes')) {
    tips.push('יש כאן ירך קדמית בלי אחורית. כדאי להשלים אותה כאן או באימון אחר.');
  }
  return { minutes: exerciseIds.length * MINUTES_PER_EXERCISE, areas, tips };
}

/** מוסיף תרגיל אחרי התרגיל האחרון של אותו אזור, כדי לשמור על סדר האימון */
export function insertByArea(exerciseIds, id) {
  const last = exerciseIds.filter((item) => areaOf(item) === areaOf(id)).pop();
  const position = last ? exerciseIds.indexOf(last) + 1 : exerciseIds.length;
  return [...exerciseIds.slice(0, position), id, ...exerciseIds.slice(position)];
}
