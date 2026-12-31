import { createRepCounter } from './repCounter.js';
import { getRepAxis } from './repExercises.js';

/*
 * זיהוי התרגיל שעושים עכשיו, מתוך שלושה, וספירת החזרות בו.
 * בינתיים לפי כללים פשוטים. classify היא החלק שיוחלף במודל שילמד מהקלטות אמיתיות.
 */
export const GUESS_IDS = [
  'chest-037', // לחיצת חזה במכשיר
  'chest-040', // פרפר במכשיר
  'back-011', // פולי עליון
];
const [PRESS, FLY, PULLDOWN] = GUESS_IDS;

const SMOOTH_SECONDS = 0.2; // רעד של היד
const BIAS_SECONDS = 5;
const WINDOW_SECONDS = 1.5;
const MIN_ACCELERATION = 0.3; // m/s². פחות מזה היא מנוחה
const SWITCH_ACCELERATION = 0.45; // כשהתנועה נחלשת לקראת מנוחה לא מחליפים תרגיל
const FLY_TURN = 32; // מעלות לשנייה. בפרפר האמה מסתובבת לצד, ובלחיצה היא כמעט לא
const SWITCH_SECONDS = 1.2; // כמה זמן תרגיל אחר צריך להיראות ברור לפני שמחליפים
const REST_SECONDS = 3;

/** sideways, vertical - תאוצה ממוצעת. turn - מהירות הסיבוב סביב הציר האנכי */
function classify({ sideways, vertical, turn }) {
  if (vertical > sideways) return PULLDOWN;
  return turn > FLY_TURN ? FLY : PRESS;
}

export function createRecognizer() {
  const smooth = [0, 0, 0];
  const bias = [0, 0, 0];
  let turnSmooth = 0;
  const energy = { sideways: 0, vertical: 0, turn: 0 };
  let time = 0;
  let movedAt = 0;
  let candidate = null;
  let candidateSince = 0;
  let recent = []; // הזמנים של החזרות האחרונות: { axis, at }
  let guess = { id: null, count: 0 };

  const addRep = (axis) => {
    recent.push({ axis, at: time });
    if (axis === getRepAxis(guess.id)) guess = { ...guess, count: guess.count + 1 };
  };
  const counters = ['horizontal', 'vertical', 'turn'].map((axis) =>
    createRepCounter(axis, () => addRep(axis))
  );

  const reset = () => {
    guess = { id: null, count: 0 };
    candidate = null;
    recent = [];
    counters.forEach((counter) => counter.forget());
  };

  return {
    reset,
    getGuess: () => guess,
    /** acceleration - m/s² בכיוונים של המשתמש. turn - מעלות לשנייה סביב הציר האנכי */
    add(acceleration, turn, seconds) {
      time += seconds;
      const follow = 1 - Math.exp(-seconds / SMOOTH_SECONDS);
      const fade = 1 - Math.exp(-seconds / WINDOW_SECONDS);
      for (let i = 0; i < 3; i += 1) {
        smooth[i] += (acceleration[i] - smooth[i]) * follow;
        bias[i] += (smooth[i] - bias[i]) * Math.min(seconds / BIAS_SECONDS, 1);
      }
      turnSmooth += (turn - turnSmooth) * follow;
      const [x, y, z] = smooth.map((value, i) => value - bias[i]);
      energy.sideways += (x * x + z * z - energy.sideways) * fade;
      energy.vertical += (y * y - energy.vertical) * fade;
      energy.turn += (turnSmooth * turnSmooth - energy.turn) * fade;
      counters.forEach((counter) => counter.add(acceleration, seconds, turn));

      const features = {
        sideways: Math.sqrt(energy.sideways),
        vertical: Math.sqrt(energy.vertical),
        turn: Math.sqrt(energy.turn),
      };
      const strength = Math.hypot(features.sideways, features.vertical);
      // לפי התאוצה ברגע זה, כי הממוצע ממשיך להיות גבוה עוד כמה שניות אחרי שעצרו
      if (Math.hypot(x, y, z) > MIN_ACCELERATION) movedAt = time;
      if (time - movedAt > REST_SECONDS) {
        if (guess.id || candidate) reset();
        return;
      }
      if (strength < SWITCH_ACCELERATION) return;

      const next = classify(features);
      if (next !== candidate) {
        candidate = next;
        candidateSince = time;
      }
      if (candidate === guess.id || time - candidateSince < SWITCH_SECONDS) return;
      // חזרות שכבר הושלמו מאז שהתרגיל התחיל להיראות כך
      const axis = getRepAxis(candidate);
      const done = recent.filter((rep) => rep.axis === axis && rep.at >= candidateSince).length;
      recent = [];
      guess = { id: candidate, count: done };
    },
  };
}
