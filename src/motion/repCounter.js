/*
 * ספירת חזרות לפי התאוצה: חזרה היא תנועה לכיוון אחד ואחריה תנועה בחזרה.
 * תנועה לצדדים נספרת כפרפר (fly), ותנועה למעלה ולמטה כמשיכה (pull).
 * המהירות מחושבת מהתאוצה ודועכת לבד, כי בלי זה היא נסחפת.
 */
const BIAS_SECONDS = 4; // סטייה קבועה של החיישן מתקזזת בקצב הזה
const SPEED_SECONDS = 1.2;
const MIN_SPEED = 0.12; // מטר לשנייה
const RETURN_SHARE = 0.4; // תנועה חזרה חלשה מזה היא רק הדעיכה של המהירות
const MIN_DISTANCE = 0.08; // מטר. רעידות קצרות יותר
const MIN_REP_SECONDS = 0.7;
const FORGET_SECONDS = 4; // אחרי מנוחה כזאת אפשר להתחיל בכיוון אחר

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function createRepCounter() {
  const bias = [0, 0, 0];
  const speed = [0, 0, 0];
  const counts = { fly: 0, pull: 0 };
  let time = 0;
  let quietSince = 0;
  let direction = null; // הכיוון של תחילת החזרה, נשמר גם לחזרות הבאות
  let phase = 'rest'; // 'rest' | 'out' | 'back'
  let startedAt = 0;
  let peak = 0;
  let distance = 0;
  let outPeak = 0;
  let energy = [0, 0]; // [לצדדים, למעלה ולמטה]

  const begin = (nextPhase) => {
    phase = nextPhase;
    peak = 0;
    distance = 0;
  };

  return {
    counts,
    /** acceleration - m/s² בכיוונים של המשתמש, ו-y הוא למעלה */
    add(acceleration, seconds) {
      time += seconds;
      for (let i = 0; i < 3; i += 1) {
        bias[i] += (acceleration[i] - bias[i]) * Math.min(seconds / BIAS_SECONDS, 1);
        speed[i] =
          (speed[i] + (acceleration[i] - bias[i]) * seconds) * Math.exp(-seconds / SPEED_SECONDS);
      }
      const size = Math.hypot(...speed);
      if (size > MIN_SPEED) quietSince = time;
      else if (time - quietSince > FORGET_SECONDS) {
        direction = null;
        phase = 'rest';
      }

      if (phase === 'rest') {
        if (size < MIN_SPEED || (direction && dot(speed, direction) < MIN_SPEED)) return;
        direction ??= speed.map((value) => value / size);
        startedAt = time;
        energy = [0, 0];
        begin('out');
      }

      energy[0] += (speed[0] ** 2 + speed[2] ** 2) * seconds;
      energy[1] += speed[1] ** 2 * seconds;

      const along = dot(speed, direction) * (phase === 'out' ? 1 : -1);
      if (along > peak) {
        peak = along;
        // בתחילת התנועה הכיוון עוד לא מדויק
        if (phase === 'out' && size > 0) direction = speed.map((value) => value / size);
      }
      if (along > 0) distance += along * seconds;

      if (phase === 'out') {
        if (-along < Math.max(MIN_SPEED, peak * RETURN_SHARE)) return;
        outPeak = peak;
        if (distance < MIN_DISTANCE) phase = 'rest';
        else begin('back');
        return;
      }
      // חזרה נגמרת כשהתנועה בחזרה נחלשת
      if (peak < Math.max(MIN_SPEED, outPeak * RETURN_SHARE) || along > peak * 0.5) return;
      if (distance >= MIN_DISTANCE && time - startedAt >= MIN_REP_SECONDS) {
        counts[energy[1] > energy[0] ? 'pull' : 'fly'] += 1;
      }
      phase = 'rest';
    },
    reset() {
      counts.fly = 0;
      counts.pull = 0;
      direction = null;
      phase = 'rest';
    },
  };
}
