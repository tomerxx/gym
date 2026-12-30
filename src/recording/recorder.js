import { askPermission } from '../motion/sensors.js';

const SENSOR_TIMEOUT_MS = 2500;

/** העמודות של כל שורה בהקלטה, במערכת הצירים של הטלפון ובלי שום עיבוד */
export const COLUMNS = [
  't', // אלפיות שנייה מתחילת ההקלטה
  'ax', 'ay', 'az', // תאוצה בלי כוח המשיכה, m/s²
  'gx', 'gy', 'gz', // תאוצה עם כוח המשיכה, m/s²
  'ra', 'rb', 'rg', // מהירות סיבוב, מעלות לשנייה
  'alpha', 'beta', 'gamma', // כיוון הטלפון, מעלות
];

const round = (value) => (Number.isFinite(value) ? Math.round(value * 100) / 100 : null);

/**
 * מאזין לחיישנים. ready נכשל כשאין חיישנים.
 * begin() מתחיל לשמור, ו-end() עוצר ומחזיר את השורות
 */
export async function openRecorder() {
  await askPermission();
  let orientation = {};
  let rows = null;
  let startedAt = 0;
  let resolveReady;
  let rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  const timer = setTimeout(() => rejectReady(new Error('sensors')), SENSOR_TIMEOUT_MS);

  const handleOrientation = (event) => {
    orientation = event;
  };
  const handleMotion = (event) => {
    const { acceleration: a, accelerationIncludingGravity: g, rotationRate: r } = event;
    if (!Number.isFinite(g?.x) && !Number.isFinite(a?.x)) return;
    clearTimeout(timer);
    resolveReady();
    rows?.push(
      [
        performance.now() - startedAt,
        a?.x, a?.y, a?.z,
        g?.x, g?.y, g?.z,
        r?.alpha, r?.beta, r?.gamma,
        orientation.alpha, orientation.beta, orientation.gamma,
      ].map(round)
    );
  };
  window.addEventListener('deviceorientation', handleOrientation);
  window.addEventListener('devicemotion', handleMotion);

  return {
    ready,
    begin() {
      rows = [];
      startedAt = performance.now();
    },
    end() {
      const result = rows ?? [];
      this.close();
      return result;
    },
    close() {
      clearTimeout(timer);
      rows = null;
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
    },
  };
}
