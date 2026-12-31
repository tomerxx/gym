import { createArmTracker } from '../dance/armTracker.js';
import { createRecognizer } from './recognizer.js';
import { createRepCounter } from './repCounter.js';

/*
 * קריאת החיישנים של הטלפון, והמרה למה שרואה מי שמחזיק אותו מול הטלוויזיה:
 * x ימינה, y למעלה, z אל המשתמש.
 */
const RAD = Math.PI / 180;
const G = 9.81;
const SENSOR_TIMEOUT_MS = 2500;

// חיישן תאוצה לא יודע איפה הטלפון, רק מתי הוא מתחיל ומפסיק לזוז. חישוב מקום ממנו נסחף
// תוך שניות, ולכן ההזזה חוזרת לבד למרכז. הערכים הם קצב הדעיכה בשנייה
const SPEED_DECAY = 2.5;
const POSITION_DECAY = 2;
const NOISE = 0.2; // m/s²
const MAX_SHIFT = 0.5; // מטר

const ENERGY_SECONDS = 1.5;

/** מטריצת הסיבוב מהטלפון לעולם (מזרח, צפון, למעלה), לפי התקן של DeviceOrientation */
export function rotationMatrix({ alpha, beta, gamma }) {
  const [a, b, g] = [alpha, beta, gamma].map((angle) => (angle || 0) * RAD);
  const [cA, sA, cB, sB, cG, sG] = [a, b, g].flatMap((angle) => [Math.cos(angle), Math.sin(angle)]);
  return [
    [cA * cG - sA * sB * sG, -cB * sA, cA * sG + cG * sA * sB],
    [cG * sA + cA * sB * sG, cA * cB, sA * sG - cA * cG * sB],
    [-cB * sG, sB, cB * cG],
  ];
}

const apply = (matrix, [x, y, z]) => matrix.map((row) => row[0] * x + row[1] * y + row[2] * z);

/** לאן המשתמש פונה: גב הטלפון כשהוא זקוף, והקצה העליון כשהוא שוכב */
export function getHeading(matrix) {
  const [east, north] = apply(matrix, [0, 1, -1]);
  const length = Math.hypot(east, north) || 1;
  return [east / length, north / length];
}

/** ממיר וקטור בעולם לכיוונים של המשתמש */
export const toView = ([east, north, up], [hx, hy]) => [
  east * hy - north * hx,
  up,
  -(east * hx + north * hy),
];

/** התאוצה בלי כוח המשיכה, בכיוונים של הטלפון */
export function linearAcceleration({ acceleration, accelerationIncludingGravity: raw }, matrix) {
  const up = matrix[2];
  const total = raw && [raw.x || 0, raw.y || 0, raw.z || 0];
  // באייפון הסימנים הפוכים. במנוחה התאוצה עם כוח המשיכה צריכה להצביע למעלה
  const sign = total && total[0] * up[0] + total[1] * up[1] + total[2] * up[2] < 0 ? -1 : 1;
  if (acceleration && acceleration.x !== null) {
    return [acceleration.x, acceleration.y, acceleration.z].map((value) => value * sign);
  }
  return total ? total.map((value, i) => value * sign - G * up[i]) : [0, 0, 0];
}

/** מהירות הסיבוב סביב הציר האנכי, במעלות לשנייה, לפי שני מצבים עוקבים של הטלפון */
export function getTurn(before, after, seconds) {
  if (!seconds) return 0;
  const cell = (row, column) =>
    after[row].reduce((sum, value, i) => sum + value * before[column][i], 0);
  return (cell(1, 0) - cell(0, 1)) / 2 / RAD / seconds;
}

export function createShift() {
  const speed = [0, 0, 0];
  const position = [0, 0, 0];
  return {
    position,
    add(acceleration, seconds) {
      for (let i = 0; i < 3; i += 1) {
        const value = Math.abs(acceleration[i]) < NOISE ? 0 : acceleration[i];
        speed[i] = (speed[i] + value * seconds) * Math.exp(-SPEED_DECAY * seconds);
        const next = (position[i] + speed[i] * seconds) * Math.exp(-POSITION_DECAY * seconds);
        position[i] = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, next));
      }
    },
    reset() {
      speed.fill(0);
      position.fill(0);
    },
  };
}

/** באייפון צריך אישור, ומותר לבקש אותו רק מתוך לחיצה. בלי אישור פשוט לא יגיעו קריאות */
export async function askPermission() {
  const requests = [window.DeviceOrientationEvent, window.DeviceMotionEvent]
    .filter((type) => type?.requestPermission)
    .map((type) => type.requestPermission());
  await Promise.allSettled(requests);
}

/**
 * מתחיל לקרוא. onRep(count) נקראת בכל שינוי בספירה של setExercise.
 * ready מסתיים בקריאה הראשונה, ונכשל כשאין חיישנים.
 * read() מחזיר { m, p, a, reps }: סיבוב (שורה אחרי שורה), הזזה במטרים, תאוצה, ספירה של שני
 * סוגי התנועות (reps), התרגיל של האימון עם הספירה שלו (set),
 * התרגיל שזוהה (guess), רק כשהזיהוי פועל, ומצב האמה (dance), רק כשהדמות רוקדת
 */
export function startSensors(onRep) {
  let matrix = null;
  let heading = null;
  let lastMotion = 0;
  let acceleration = [0, 0, 0];
  const shift = createShift();
  // התאוצה האחרונה לצדדים ולמעלה. תנועה נספרת רק בסוג שבו היא חזקה יותר
  const energy = { fly: 0, pull: 0 };
  const reps = { fly: 0, pull: 0 };
  const other = { fly: 'pull', pull: 'fly' };
  const createFree = (axis, id) =>
    createRepCounter(axis, () => {
      if (energy[id] > energy[other[id]]) reps[id] += 1;
    });
  const free = [createFree('horizontal', 'fly'), createFree('vertical', 'pull')];
  let set = null;
  let setCounter = null;
  const recognizer = createRecognizer();
  let guessing = false;
  let arm = null;
  let lesson = false;
  let lastMatrix = null;
  let resolveReady;
  let rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  const timer = setTimeout(() => rejectReady(new Error('sensors')), SENSOR_TIMEOUT_MS);

  const handleOrientation = (event) => {
    if (event.beta === null) return;
    matrix = rotationMatrix(event);
    heading ??= getHeading(matrix);
    clearTimeout(timer);
    resolveReady();
  };
  const handleMotion = (event) => {
    if (!matrix) return;
    const now = performance.now();
    const seconds = lastMotion ? Math.min((now - lastMotion) / 1000, 0.1) : 0;
    lastMotion = now;
    acceleration = toView(apply(matrix, linearAcceleration(event, matrix)), heading);
    shift.add(acceleration, seconds);
    const [x, y, z] = acceleration;
    const keep = Math.exp(-seconds / ENERGY_SECONDS);
    energy.fly = energy.fly * keep + (x * x + z * z) * seconds;
    energy.pull = energy.pull * keep + y * y * seconds;
    free.forEach((counter) => counter.add(acceleration, seconds));
    const turn = getTurn(lastMatrix ?? matrix, matrix, seconds);
    setCounter?.add(acceleration, seconds, turn);
    if (guessing) recognizer.add(acceleration, turn, seconds);
    lastMatrix = matrix;
    arm?.add(matrix, Math.hypot(...acceleration), seconds);
  };
  window.addEventListener('deviceorientation', handleOrientation);
  window.addEventListener('devicemotion', handleMotion);

  return {
    ready,
    read() {
      // כל עמודה במטריצה היא ציר של הטלפון בעולם
      const columns = [0, 1, 2].map((i) => toView(matrix.map((row) => row[i]), heading));
      const m = [0, 1, 2].flatMap((row) => columns.map((column) => column[row]));
      const round = (value) => Math.round(value * 1e4) / 1e4;
      return {
        m: m.map(round),
        p: shift.position.map(round),
        a: acceleration.map(round),
        reps,
        set,
        guess: guessing ? recognizer.getGuess() : null,
        dance: arm && { ...arm.read(), lesson },
      };
    },
    /** הכיוון הנוכחי של הטלפון הופך לכיוון של הטלוויזיה */
    center() {
      if (matrix) heading = getHeading(matrix);
      shift.reset();
    },
    /** התרגיל שסופרים בו. axis הוא null כשאין מה לספור */
    setExercise(id, axis) {
      set = axis && { id, count: 0 };
      setCounter =
        axis &&
        createRepCounter(axis, () => {
          set.count += 1;
          onRep(set.count);
        });
      onRep(0);
    },
    /** זיהוי התרגיל שעושים עכשיו */
    setGuessing(next) {
      guessing = next;
      recognizer.reset();
    },
    /** הדמות הרוקדת. side - היד שעליה הטלפון, או null לכיבוי. onStep(step) נקראת בכל שלב בכיול */
    setDance(side, onStep) {
      arm = side && createArmTracker(side, onStep);
    },
    /** השיעור עם המדריכה, או ריקוד חופשי */
    setLesson(next) {
      lesson = next;
    },
    resetReps() {
      recognizer.reset();
      reps.fly = 0;
      reps.pull = 0;
      free.forEach((counter) => counter.forget());
      setCounter?.forget();
      if (set) set.count = 0;
      onRep(0);
    },
    stop() {
      clearTimeout(timer);
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
    },
  };
}
