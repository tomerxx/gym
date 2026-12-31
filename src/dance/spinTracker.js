/*
 * סיבוב של כל הגוף, לפי הטלפון שעל האמה.
 *
 * גם היד לבדה מסתובבת לצדדים, אבל היא מוגבלת: היא לא יכולה להמשיך באותו כיוון יותר מחצי סיבוב בערך.
 * לכן סיבוב שנמשך ונמשך, סביב הציר האנכי, הוא של הגוף.
 */
const SMOOTH_SECONDS = 0.15;
const MIN_SPEED = 45; // מעלות לשנייה
const MIN_VERTICAL_SHARE = 0.7; // בסיבוב של הגוף כמעט כל הסיבוב הוא סביב הציר האנכי
const PAUSE_SECONDS = 0.4; // הפסקה כזאת מסיימת את הסיבוב
const ARM_ONLY = 110; // מעלות. עד כאן מניחים שרק היד זזה
const SURELY_BODY = 200; // מכאן כל הסיבוב שייך לגוף
const HALF_TURN = 150;
const FULL_TURN = 270;
const BACK_SECONDS = 4; // מי שנשאר עם הגב לא רואה את הטלוויזיה, ולכן כנראה כבר חזר

const DEGREES = 180 / Math.PI;

export function createSpinTracker() {
  let before = null;
  const speed = [0, 0, 0];
  let settled = 0; // לאן הגוף פונה בין הסיבובים, בכפולות של 180
  let run = 0; // הסיבוב הנוכחי
  let paused = 0;
  let resting = 0;

  const share = () => {
    const amount = Math.min(Math.max((Math.abs(run) - ARM_ONLY) / (SURELY_BODY - ARM_ONLY), 0), 1);
    return amount * amount * (3 - 2 * amount);
  };

  const finish = () => {
    // מסובבים בדרך כלל עד הסוף, חזרה אל הטלוויזיה. רק סיבוב קצר הוא חצי סיבוב
    if (Math.abs(run) >= FULL_TURN) settled += Math.round(run / 360) * 360;
    else if (Math.abs(run) >= HALF_TURN) settled += Math.sign(run) * 180;
    run = 0;
    resting = 0;
  };

  return {
    /** matrix - מהטלפון לעולם (מזרח, צפון, למעלה) */
    add(matrix, seconds) {
      if (!before || !seconds) {
        before ??= matrix;
        return;
      }
      const cell = (row, column) =>
        matrix[row].reduce((sum, value, i) => sum + value * before[column][i], 0);
      const turned = [cell(2, 1) - cell(1, 2), cell(0, 2) - cell(2, 0), cell(1, 0) - cell(0, 1)].map(
        (value) => (value / 2) * DEGREES
      );
      before = matrix;
      const amount = 1 - Math.exp(-seconds / SMOOTH_SECONDS);
      for (let i = 0; i < 3; i += 1) speed[i] += (turned[i] / seconds - speed[i]) * amount;

      const vertical = speed[2];
      const turning =
        Math.abs(vertical) > MIN_SPEED &&
        Math.abs(vertical) > Math.hypot(...speed) * MIN_VERTICAL_SHARE;
      if (turning) {
        if (run && Math.sign(vertical) !== Math.sign(run)) finish();
        run += turned[2];
        paused = 0;
        return;
      }
      if (run) {
        run += turned[2];
        paused += seconds;
        if (paused > PAUSE_SECONDS) finish();
        return;
      }
      resting += seconds;
      if (settled % 360 && resting > BACK_SECONDS) settled += 180;
    },
    /** כמה הגוף הסתובב מאז הכיול, במעלות. חיובי הוא נגד כיוון השעון במבט מלמעלה */
    read: () => settled + run * share(),
  };
}
