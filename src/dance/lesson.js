import { Vector3 } from 'three';
import { MOVES } from './moves.js';

/*
 * שיעור הריקוד: איזו תנועה המדריכה עושה עכשיו, וכמה טוב מחקים אותה.
 * הטלפון מרגיש רק אמה אחת ואת הסיבוב של הגוף, ולכן רק לפיהם נותנים כוכבים.
 */
export const MOVE_BEATS = 8;
const LEARN_BEATS = 1.5; // זמן להבין את התנועה, בלי ניקוד
const FIRST_PERIOD = 0.72; // שניות לפעימה
const LAST_PERIOD = 0.5;
const FASTER = 0.97; // כל תנועה קצת יותר מהירה מהקודמת
const MAX_DELAY_SECONDS = 0.7; // מי שמחקה תמיד מאחר קצת
const GOOD_ANGLE = 35; // מעלות
const BAD_ANGLE = 75;
const STAR_SCORES = [0.3, 0.52, 0.74];

const clamp = (value) => Math.min(Math.max(value, 0), 1);

function shuffled(items, last) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  if (list[0] === last) list.push(list.shift());
  return list;
}

/** onChange({ name, next, stars, total }) - בתחילת כל תנועה. stars הוא הציון של הקודמת, או null */
export function createLesson(onChange) {
  let queue = [];
  let move = null;
  let beat = 0;
  let period = FIRST_PERIOD;
  let total = 0;
  let sum = 0;
  let time = 0;
  let history = []; // לאן היד של המדריכה פנתה ברגעים האחרונים
  let match = 0;
  let spinRange = null;
  const arms = { 1: new Vector3(), [-1]: new Vector3() };

  const next = (stars) => {
    if (queue.length < 2) queue = [...queue, ...shuffled(MOVES, queue[queue.length - 1] ?? move)];
    move = queue.shift();
    beat = 0;
    sum = 0;
    time = 0;
    spinRange = null;
    onChange({ name: move.name, next: queue[0].name, stars, total });
  };

  const finish = () => {
    let score = time ? sum / time : 0;
    if (move.spin && spinRange) score = clamp((spinRange[1] - spinRange[0]) / 330);
    const stars = STAR_SCORES.filter((limit) => score >= limit).length;
    total += stars;
    period = Math.max(period * FASTER, LAST_PERIOD);
    next(stars);
  };

  next(null);
  return {
    /**
     * arm - האמה של מי שלומד, ביחס לגוף שלו. side - הצד שלה במסך. spin - במעלות. energy - ‏0 עד 1.
     * match - ‏0 עד 1, כמה הוא מחקה עכשיו
     */
    update(seconds, { arm, side, spin, energy }) {
      beat += seconds / period;
      if (beat >= MOVE_BEATS) finish();

      for (const s of [1, -1]) arms[s].fromArray(move.arm(beat, s, side)).normalize();
      history = history.filter((item) => item.age < MAX_DELAY_SECONDS);
      history.forEach((item) => {
        item.age += seconds;
      });
      history.push({ age: 0, arm: arms[side].clone() });

      const angle = Math.min(...history.map((item) => item.arm.angleTo(arm))) * (180 / Math.PI);
      // מי שעומד במקום לא מקבל כוכבים, גם אם היד במקרה בכיוון
      const now = clamp((BAD_ANGLE - angle) / (BAD_ANGLE - GOOD_ANGLE)) * clamp(energy * 6 - 0.2);
      match += (now - match) * (1 - Math.exp(-4 * seconds));
      if (beat > LEARN_BEATS) {
        sum += now * seconds;
        time += seconds;
      }
      spinRange = spinRange
        ? [Math.min(spinRange[0], spin), Math.max(spinRange[1], spin)]
        : [spin, spin];

      return {
        beat,
        arms,
        upper: (s) => move.upper?.(beat, s, side) ?? null,
        spin: move.spin?.(beat) ?? 0,
        stretch: move.stretch ?? 1,
        jump: Boolean(move.jump),
        match,
      };
    },
  };
}
