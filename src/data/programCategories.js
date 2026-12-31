import { STARTER_PROGRAMS } from './starterPrograms.js';

// עד כמה תרגילים תוכנית נחשבת קצרה (בערך 25 דקות)
const QUICK_MAX_EXERCISES = 4;

/** תוכנית שבאה עם האפליקציה, ונבנתה ב-AI */
export const isStarter = ({ id }) => STARTER_PROGRAMS.some((starter) => starter.id === id);
const isQuick = ({ exerciseIds }) => exerciseIds.length <= QUICK_MAX_EXERCISES;
// המזהה של תוכנית שהמשתמש יצר הוא prog-<זמן היצירה>
const createdAt = ({ id }) => Number(id.replace('prog-', '')) || 0;

/**
 * הקטגוריות בסרגל של "תוכניות שמורות". תוכנית יכולה להופיע בכמה מהן.
 * empty - מה כתוב כשאין בקטגוריה תוכניות
 */
export const PROGRAM_CATEGORIES = [
  {
    id: 'all',
    name: 'הכל',
    empty: 'אין עדיין תוכניות שמורות.',
    filter: (programs) => programs,
  },
  {
    id: 'favorites',
    name: 'מועדפות',
    empty: 'אין עדיין מועדפות. לוחצים על הלב בכרטיס של תוכנית, והיא תופיע כאן.',
    filter: (programs, favoriteIds) => programs.filter(({ id }) => favoriteIds.includes(id)),
  },
  {
    id: 'recent',
    name: 'אחרונות',
    empty: 'עוד לא יצרתם תוכנית משלכם. מתחילים בכפתור הפלוס.',
    filter: (programs) =>
      programs
        .filter((program) => !isStarter(program))
        .sort((a, b) => createdAt(b) - createdAt(a)),
  },
  {
    id: 'ai',
    name: 'המלצת AI',
    empty: 'אין כאן תוכניות כרגע.',
    filter: (programs) => programs.filter((program) => isStarter(program) && !isQuick(program)),
  },
  {
    id: 'quick',
    name: 'קצרות',
    empty: `כאן יופיעו תוכניות של עד ${QUICK_MAX_EXERCISES} תרגילים.`,
    filter: (programs) => programs.filter(isQuick),
  },
];

export const findCategory = (id) => PROGRAM_CATEGORIES.find((category) => category.id === id);
