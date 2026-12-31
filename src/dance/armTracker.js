/*
 * לאן האמה פונה, לפי טלפון שקשור אליה באיזה כיוון שיצא.
 *
 * כיול בשתי תנוחות:
 * 1. היד תלויה למטה: "למטה" במערכת הצירים של הטלפון הוא הכיוון של האמה.
 * 2. היד מצביעה לטלוויזיה: מכאן יודעים איפה הטלוויזיה.
 */
import { toView } from '../motion/sensors.js';
import { createSpinTracker } from './spinTracker.js';

const STILL_ANGLE = Math.cos((9 * Math.PI) / 180);
const STILL_ACCELERATION = 1.3; // m/s²
const DOWN_MIN_SECONDS = 3; // זמן להוריד את היד אחרי הלחיצה על הכפתור
const DOWN_STILL_SECONDS = 1.3;
const POINT_STILL_SECONDS = 0.9;
const MAX_POINT_SLOPE = 0.5; // כמה מותר להצביע למעלה או למטה

const column = (matrix, i) => matrix.map((row) => row[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** side - 'right' | 'left'. onStep(step) נקראת כשעוברים ל-'point' ול-'on' */
export function createArmTracker(side, onStep) {
  let step = 'down';
  let time = 0;
  let still = 0;
  let reference = null;
  let axis = null; // הכיוון של האמה, מהמרפק ליד, בצירים של הטלפון
  let heading = null;
  let forearm = [0, -1, 0];
  const spin = createSpinTracker();

  const next = (value) => {
    step = value;
    still = 0;
    reference = null;
    onStep(value);
  };

  const isStill = (matrix, acceleration, seconds) => {
    const turned =
      !reference || [0, 1, 2].some((i) => dot(column(matrix, i), column(reference, i)) < STILL_ANGLE);
    if (turned || acceleration > STILL_ACCELERATION) {
      reference = matrix;
      still = 0;
    } else {
      still += seconds;
    }
    return still;
  };

  return {
    /** matrix - מהטלפון לעולם (מזרח, צפון, למעלה) */
    add(matrix, acceleration, seconds) {
      time += seconds;
      if (step === 'down') {
        const seen = isStill(matrix, acceleration, seconds);
        if (time < DOWN_MIN_SECONDS || seen < DOWN_STILL_SECONDS) return;
        axis = matrix[2].map((value) => -value);
        next('point');
        return;
      }
      const direction = matrix.map((row) => dot(row, axis));
      if (step === 'point') {
        const seen = isStill(matrix, acceleration, seconds);
        if (Math.abs(direction[2]) > MAX_POINT_SLOPE) still = 0;
        else if (seen >= POINT_STILL_SECONDS) {
          const length = Math.hypot(direction[0], direction[1]);
          heading = [direction[0] / length, direction[1] / length];
          next('on');
        }
        return;
      }
      forearm = toView(direction, heading);
      spin.add(matrix, seconds);
    },
    /**
     * forearm: x ימינה, y למעלה, z אל המשתמש, כשהוא עומד מול הטלוויזיה.
     * spin: כמה הגוף הסתובב, במעלות
     */
    read: () => ({
      step,
      side,
      forearm: forearm.map((value) => Math.round(value * 1e3) / 1e3),
      spin: Math.round(spin.read()),
    }),
  };
}
