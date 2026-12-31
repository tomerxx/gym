const BEAT_SECONDS = 0.55; // כמו הקצב ההתחלתי ב-groove.js
const MOVE_BEATS = 8;

// הכיוון של היד לפי הפעימה, כמו שהטלפון שולח: x ימינה, y למעלה, z אל המשתמש
const MOVES = [
  (beat) => [Math.sin(beat * Math.PI) * 0.7, 1, -0.3],
  (beat) => [0.55, Math.sin(beat * Math.PI), -0.6],
  (beat) => {
    const part = (1 + Math.sin((beat * Math.PI) / 2)) / 2;
    return [-0.5 + part * 1.4, -0.5 + part * 1.4, -0.4];
  },
];

/** הדמות רוקדת לבד, עד שהטלפון מתחבר. מחזיר את מה שהטלפון היה שולח */
export function demoPose(seconds) {
  const beat = seconds / BEAT_SECONDS;
  const move = MOVES[Math.floor(beat / MOVE_BEATS) % MOVES.length];
  return {
    a: [4.5, 0, 0],
    dance: { step: 'on', side: 'right', forearm: move(beat), spin: 0, lesson: false, demo: true },
  };
}
