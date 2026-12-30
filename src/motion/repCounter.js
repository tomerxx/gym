/*
 * ספירת חזרות לפי דפוס התאוצה, בלי לחשב מהירות או מקום, כי הם נסחפים.
 *
 * כל תנועה מתחילה בדחיפה ונגמרת בבלימה. חזרה שלמה היא דחיפה הלוך, בלימה, משיכה חזור ובלימה.
 * הבלימה בקצה והמשיכה חזור הן באותו כיוון, ולכן בכל חזרה התאוצה עוברת צד פעמיים בלבד:
 * קדימה, אחורה, קדימה. תנועה לכיוון אחד בלי חזור לא נספרת, וגם לא עצירה בקצה.
 */
const SMOOTH_SECONDS = 0.13; // רעד של היד
const BIAS_SECONDS = 5; // סטייה קבועה של החיישן מתקזזת בקצב הזה
const MIN_ACCELERATION = 0.4; // m/s²
const USUAL_SHARE = 0.4; // תנועה חלשה מזה לעומת החזרות הקודמות היא קפיצה מיותרת
const MIN_PUSH = 0.12; // מטר לשנייה. דחיפה קצרה יותר היא רעד
const MIN_REP_SECONDS = 0.8;
const FORGET_SECONDS = 6; // אחרי מנוחה כזאת מתחילים מחדש, אולי בכיוון אחר
const TURN_SECONDS = 3; // קצב ההתאמה לכיוון המדויק של התנועה

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (vector) => {
  const length = Math.hypot(...vector) || 1;
  return vector.map((value) => value / length);
};

/** איזה חלק מהתנועה שייך לתרגיל. כל השאר לא נספר */
const AXES = {
  horizontal: ([x, , z]) => [x, 0, z],
  vertical: ([, y]) => [0, y, 0],
};

/** axis - 'horizontal' | 'vertical'. onRep נקראת בסוף כל חזרה */
export function createRepCounter(axis, onRep) {
  const project = AXES[axis];
  const first = [0, 0, 0];
  const smooth = [0, 0, 0];
  const bias = [0, 0, 0];
  let time = 0;
  let movedAt = 0;
  let direction = null; // הכיוון של הדחיפה הראשונה
  let side = 0; // הצד האחרון שבו הייתה דחיפה אמיתית: 1, ‎-1, או 0 לפני שהתחילו
  let push = 0; // כמה מהירות נצברה בדחיפה הנוכחית
  let pushSide = 0;
  let peak = 0;
  let countedAt = 0;
  let usual = 0; // העוצמה הרגילה בחזרות האחרונות

  const forget = () => {
    direction = null;
    side = 0;
    push = 0;
    pushSide = 0;
    usual = 0;
  };

  return {
    forget,
    /** acceleration - m/s² בכיוונים של המשתמש, ו-y הוא למעלה */
    add(acceleration, seconds) {
      time += seconds;
      const input = project(acceleration);
      const amount = 1 - Math.exp(-seconds / SMOOTH_SECONDS);
      for (let i = 0; i < 3; i += 1) {
        first[i] += (input[i] - first[i]) * amount;
        smooth[i] += (first[i] - smooth[i]) * amount;
        bias[i] += (smooth[i] - bias[i]) * Math.min(seconds / BIAS_SECONDS, 1);
      }
      const value = smooth.map((item, i) => item - bias[i]);
      const threshold = Math.max(MIN_ACCELERATION, usual * USUAL_SHARE);
      const size = Math.hypot(...value);

      if (size > threshold) movedAt = time;
      else if (time - movedAt > FORGET_SECONDS) forget();
      if (!direction) {
        if (size < threshold) return;
        direction = unit(value);
        countedAt = time;
      }

      const along = dot(value, direction);
      if (Math.abs(along) < threshold) return;
      const nowSide = Math.sign(along);
      const turn = (nowSide * seconds) / TURN_SECONDS;
      direction = unit(direction.map((item, i) => item + (value[i] / size) * turn));

      if (nowSide !== pushSide) {
        pushSide = nowSide;
        push = 0;
        peak = 0;
      }
      push += Math.abs(along) * seconds;
      peak = Math.max(peak, Math.abs(along));
      if (nowSide === side || push < MIN_PUSH) return;

      // עברנו צד
      const completes = side === -1 && nowSide === 1;
      if (completes && time - countedAt < MIN_REP_SECONDS) return;
      side = nowSide;
      usual = usual ? usual * 0.75 + peak * 0.25 : peak;
      if (completes) {
        countedAt = time;
        onRep();
      }
    },
  };
}
