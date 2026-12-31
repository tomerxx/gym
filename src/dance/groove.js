/*
 * הקצב והעוצמה של הריקוד, לפי התאוצה של הטלפון.
 * כל מכה חזקה היא פעימה. הדמות ממשיכה בקצב הזה גם בין הפעימות.
 */
const ENERGY_SECONDS = 0.9;
const FULL_ENERGY = 9; // m/s². תנועה כזאת היא כבר ריקוד סוער
const BEAT_ACCELERATION = 4;
const BEAT_GAP_SECONDS = 0.28;
const JUMP_ACCELERATION = 16;
const MIN_PERIOD = 0.34;
const MAX_PERIOD = 0.9;

export function createGroove() {
  let level = 0;
  let period = 0.55; // שניות בין פעימות
  let phase = 0; // מספר הפעימות שעברו, כולל שבר
  let sinceBeat = 10;
  let above = false;

  return {
    /** strength - גודל התאוצה. מחזיר { energy: 0-1, phase, jump } */
    add(strength, seconds) {
      level += (strength - level) * (1 - Math.exp(-seconds / ENERGY_SECONDS));
      sinceBeat += seconds;
      phase += seconds / period;
      const threshold = Math.max(BEAT_ACCELERATION, level * 1.25);
      const hit = strength > threshold;
      if (hit && !above && sinceBeat > BEAT_GAP_SECONDS) {
        if (sinceBeat >= MIN_PERIOD && sinceBeat <= MAX_PERIOD) period += (sinceBeat - period) * 0.25;
        phase += (Math.round(phase) - phase) * 0.35; // מתיישרים לפעימה, בלי קפיצה בתנועה
        sinceBeat = 0;
      }
      above = hit;
      return { energy: Math.min(level / FULL_ENERGY, 1), phase, jump: strength > JUMP_ACCELERATION };
    },
  };
}
