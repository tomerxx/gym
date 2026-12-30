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
 * מתחיל לקרוא. ready מסתיים בקריאה הראשונה, ונכשל כשאין חיישנים.
 * read() מחזיר { m, p, a, reps }: סיבוב (שורה אחרי שורה), הזזה במטרים, תאוצה וספירת החזרות
 */
export function startSensors() {
  let matrix = null;
  let heading = null;
  let lastMotion = 0;
  let acceleration = [0, 0, 0];
  const shift = createShift();
  const counter = createRepCounter();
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
    counter.add(acceleration, seconds);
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
        reps: counter.counts,
      };
    },
    /** הכיוון הנוכחי של הטלפון הופך לכיוון של הטלוויזיה */
    center() {
      if (matrix) heading = getHeading(matrix);
      shift.reset();
    },
    resetReps: counter.reset,
    stop() {
      clearTimeout(timer);
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
    },
  };
}
