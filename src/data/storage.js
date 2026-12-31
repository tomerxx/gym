import { EXERCISES } from './exercises.js';
import { STARTER_PROGRAMS, STARTER_WEIGHTS } from './starterPrograms.js';

const STORAGE_KEY = 'home_gym_tv_state_v1';

// מעלים את המספר כדי להוסיף תוכניות מוכנות חדשות גם למי שכבר השתמש באתר
const STARTER_VERSION = 4;
// תוכניות שנוספו אחרי גרסה 2. השאר לא חוזרות למי שכבר קיבל אותן ומחק
const ADDED_IN = { 'starter-phone-reps': 3, 'starter-phone-trio': 4 };

// התוכניות לדוגמה מהגרסה הקודמת. מוחלפות בתוכניות המוכנות רק אם לא נערכו
const OLD_SAMPLES = [
  {
    id: 'prog-full-body',
    name: 'אימון גוף מלא בסיסי',
    exerciseIds: ['legs-077', 'chest-037', 'back-011', 'shoulders-037', 'abs-005'],
  },
  {
    id: 'prog-upper',
    name: 'פלג גוף עליון',
    exerciseIds: ['chest-037', 'back-043', 'shoulders-007', 'arm-24', 'arm-37'],
  },
];

// מזהים מגרסאות קודמות של רשימת התרגילים, והתרגיל המקביל בקטלוג הנוכחי
const REPLACED_IDS = {
  'chest-press': 'chest-037',
  'cable-fly': 'chest-018',
  'incline-press': 'chest-039',
  'lat-pulldown': 'back-011',
  'seated-row': 'back-043',
  'straight-arm-pulldown': 'back-016',
  'shoulder-press': 'shoulders-037',
  'lateral-raise': 'shoulders-007',
  'reverse-pec-deck': 'shoulders-036',
  'biceps-curl': 'arm-24',
  'triceps-pushdown': 'arm-37',
  'overhead-triceps': 'arm-40',
  'leg-press': 'legs-077',
  'leg-extension': 'legs-070',
  'leg-curl': 'legs-071',
  'cable-crunch': 'abs-005',
  woodchopper: 'abs-006',
  'anti-rotation-press': 'abs-004',
  'chest-1': 'chest-001',
  'chest-2': 'chest-010',
  'chest-3': 'chest-004',
  'chest-4': 'chest-022',
  'chest-5': 'chest-027',
  'chest-6': 'chest-018',
  'chest-7': 'chest-037',
  'chest-8': 'chest-050',
  'chest-9': 'chest-043',
  'chest-10': 'chest-047',
  'sh-1': 'shoulders-005',
  'sh-2': 'shoulders-022',
  'sh-3': 'shoulders-029',
  'sh-4': 'shoulders-007',
  'sh-5': 'shoulders-037',
  'sh-6': 'shoulders-045',
  'leg-1': 'legs-023',
  'leg-2': 'legs-044',
  'leg-3': 'legs-077',
  'leg-4': 'legs-037',
  'leg-5': 'legs-001',
  'back-1': 'back-002',
  'back-2': 'back-024',
  'back-3': 'back-043',
  'back-4': 'back-034',
  'back-5': 'back-048',
  'abs-1': 'abs-005',
  'abs-2': 'abs-012',
  'abs-3': 'abs-019',
  'abs-4': 'abs-019',
};

const currentId = (id) => REPLACED_IDS[id] ?? id;

const isValidProgram = (program) =>
  Boolean(program?.id) && typeof program.name === 'string' && Array.isArray(program.exerciseIds);

const stringList = (value) =>
  Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];

const isUntouchedSample = (program) =>
  OLD_SAMPLES.some(
    (sample) =>
      sample.id === program.id &&
      sample.name === program.name &&
      sample.exerciseIds.join() === program.exerciseIds.join()
  );

const equipmentWeights = Object.fromEntries(EXERCISES.map((ex) => [ex.id, ex.defaultWeight]));
const defaultWeights = { ...equipmentWeights, ...STARTER_WEIGHTS };

// הוספה חד-פעמית של התוכניות והמשקלים המוכנים, בלי לדרוס מה שהמשתמש שינה
function addStarters({ weights, programs, ...rest }) {
  const known = rest.starterVersion ?? 0;
  const untouched = Object.entries(STARTER_WEIGHTS).filter(
    ([id]) => known < 2 && weights[id] === equipmentWeights[id]
  );
  const kept = programs.filter((program) => !isUntouchedSample(program));
  const missing = STARTER_PROGRAMS.filter(
    ({ id }) => (ADDED_IN[id] ?? 2) > known && !kept.some((program) => program.id === id)
  );
  return {
    ...rest,
    starterVersion: STARTER_VERSION,
    weights: { ...weights, ...Object.fromEntries(untouched) },
    // תוכנית חדשה מופיעה למעלה אצל מי שכבר השתמש באתר
    programs: known ? [...missing, ...kept] : [...kept, ...missing],
  };
}

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function loadState() {
  const saved = readSaved();
  const savedWeights = Object.fromEntries(
    Object.entries(saved.weights || {}).map(([id, weight]) => [currentId(id), weight])
  );
  const programs = Array.isArray(saved.programs) ? saved.programs : [];

  const state = {
    starterVersion: saved.starterVersion,
    weights: { ...defaultWeights, ...savedWeights },
    programs: programs.filter(isValidProgram).map((program) => ({
      ...program,
      exerciseIds: [...new Set(program.exerciseIds.map(currentId))],
    })),
    favoriteIds: stringList(saved.favoriteIds),
    // ציוד ותרגילים שהמשתמש כיבה. הם מוסתרים, לא נמחקים
    hidden: {
      equipment: stringList(saved.hidden?.equipment),
      exercises: stringList(saved.hidden?.exercises),
    },
  };
  return saved.starterVersion === STARTER_VERSION ? state : addStarters(state);
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // האחסון חסום או מלא: ממשיכים לעבוד בלי שמירה
  }
}
