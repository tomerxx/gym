/*
 * אחרי ריקוד ארוך, מי שעוצר רואה את הדמות מתעייפת: מנגבת את המצח ואז נופלת על הרצפה.
 * כשמתחילים שוב לזוז היא קמה.
 */
const TIRED_AFTER_SECONDS = 60; // של תנועה ממש, לא כולל הפסקות
const ACTIVE_ENERGY = 0.14;
const STOP_SECONDS = 2.2;
const WIPE_SECONDS = 3.4;
const FALL_SECONDS = 0.75;
const RISE_SECONDS = 1.1;

export function createFatigue() {
  let danced = 0;
  let still = 0;
  let stage = 'fresh'; // 'fresh' | 'wipe' | 'fall' | 'rise'
  let elapsed = 0;

  const go = (next) => {
    stage = next;
    elapsed = 0;
  };

  return {
    /** energy - ‏0 עד 1. מחזיר { stage, fall }: ‏fall הוא 0 כשעומדים ו-1 כששוכבים */
    update(seconds, energy) {
      elapsed += seconds;
      const active = energy > ACTIVE_ENERGY;
      still = active ? 0 : still + seconds;
      if (stage === 'fresh') {
        danced = active ? danced + seconds : Math.max(danced - seconds / 3, 0);
        if (danced > TIRED_AFTER_SECONDS && active) danced = TIRED_AFTER_SECONDS + 5;
        if (danced > TIRED_AFTER_SECONDS && still > STOP_SECONDS) go('wipe');
      } else if (stage === 'wipe') {
        if (active) go('fresh');
        else if (elapsed > WIPE_SECONDS) go('fall');
      } else if (stage === 'fall') {
        if (active && elapsed > FALL_SECONDS + 1) go('rise');
      } else if (elapsed > RISE_SECONDS) {
        danced = 0;
        go('fresh');
      }

      let fall = 0;
      if (stage === 'fall') {
        const part = Math.min(elapsed / FALL_SECONDS, 1);
        const after = elapsed - FALL_SECONDS;
        // נופל מהר יותר ויותר, וקופץ קצת על הרצפה
        fall = part < 1 ? part * part : 1 - 0.07 * Math.abs(Math.sin(after * 11)) * Math.exp(-after * 5);
      } else if (stage === 'rise') {
        fall = (1 + Math.cos(Math.min(elapsed / RISE_SECONDS, 1) * Math.PI)) / 2;
      }
      return { stage, fall };
    },
  };
}
