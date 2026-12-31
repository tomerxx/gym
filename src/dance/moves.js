/*
 * התנועות של המדריכה. כל תנועה היא פונקציה של הזמן בפעימות (beat).
 * arm(beat, s, lead) מחזירה את כיוון האמה: x לצד המסך, y למעלה, z אל הצופה.
 *   s - הצד של היד (1 ימין המסך, ‎-1 שמאל). lead - הצד של היד שהטלפון עליה, למי שלומד
 * upper - כיוון הזרוע, כשהברירת מחדל לא מתאימה
 * stretch - הידיים נמתחות כמו גומי. בלי זה הן לא מגיעות מעל הראש הגדול
 * spin(beat) - סיבוב הגוף במעלות. jump - קופצים בכל פעימה
 */
const { PI, sin, cos, floor, abs } = Math;

const wave = (beat) => (1 - cos(beat * PI)) / 2; // ‏0 בפעימה זוגית, 1 באי־זוגית
const mix = (a, b, amount) => a.map((value, i) => value + (b[i] - value) * amount);
/** מעבר חד בין תנוחות, כמו רובוט */
const snap = (beat) => {
  const part = Math.min((beat - floor(beat)) * 5, 1);
  return floor(beat) % 2 ? 1 - part : part;
};
const ease = (value) => value * value * (3 - 2 * value);

export const MOVES = [
  {
    id: 'pump',
    name: 'ידיים למעלה!',
    arm: (beat, s) => mix([s * 0.9, 0.35, 0.3], [s * 0.1, 1, 0], wave(beat)),
  },
  {
    id: 'clap',
    name: 'כפיים מעל הראש',
    arm: (beat, s) => mix([s * 0.55, 0.85, 0.2], [-s * 0.78, 0.6, 0.25], wave(beat)),
    upper: (beat, s) => [s * 0.42, 0.9, 0.12],
    stretch: 1.65,
  },
  {
    id: 'shake',
    name: 'ידיים למטה, מנערים',
    arm: (beat, s) => [s * (0.35 + 0.45 * sin(beat * PI * 3)), -1, 0.25],
  },
  {
    id: 'spin',
    name: 'סיבוב!',
    arm: (beat, s) => [s, 0.25 + 0.1 * sin(beat * PI), 0.1],
    // סיבוב לצד אחד ואז לצד השני
    spin: (beat) => (beat < 4 ? ease(Math.min(beat / 3.2, 1)) : 1 - ease(Math.min((beat - 4) / 3.2, 1))) * 360,
  },
  {
    id: 'chicken',
    name: 'התרנגולת',
    arm: (beat, s) => mix([-s * 0.75, -0.7, 0.35], [-s * 0.95, 0.25, 0.35], wave(beat * 2)),
    upper: (beat, s) => mix([s * 0.75, -0.6, 0.1], [s, 0.35, 0], wave(beat * 2)),
  },
  {
    id: 'swim',
    name: 'שוחים',
    arm: (beat, s) => {
      const angle = beat * PI + (s === 1 ? 0 : PI);
      return [s * 0.12, cos(angle), 0.35 + 0.65 * sin(angle)];
    },
  },
  {
    id: 'disco',
    name: 'דיסקו!',
    arm: (beat, s, lead) =>
      s === lead
        ? mix([-s * 0.75, -0.65, 0.4], [s * 0.7, 0.9, 0.1], wave(beat))
        : [-s * 0.8, -0.35, 0.3], // יד על המותן
    upper: (beat, s, lead) => (s === lead ? null : [s * 0.8, -0.6, -0.1]),
  },
  {
    id: 'roll',
    name: 'מגלגלים ידיים',
    arm: (beat, s) => {
      const angle = beat * PI * 2 + (s === 1 ? 0 : PI);
      return [-s * 0.85, 0.75 * sin(angle), 0.45 + 0.4 * cos(angle)];
    },
    upper: (beat, s) => [s * 0.35, -0.7, 0.45],
  },
  {
    id: 'robot',
    name: 'רובוט',
    arm: (beat, s) => {
      const up = s === 1 ? snap(beat) : 1 - snap(beat);
      return [s * 0.08, up * 2 - 1, 0.12];
    },
    upper: (beat, s) => [s, 0, 0.05],
  },
  {
    id: 'bird',
    name: 'עפים כמו ציפור',
    arm: (beat, s) => [s, 0.85 * cos(beat * PI), 0.05],
    upper: (beat, s) => [s, 0.45 * cos(beat * PI + 0.5), 0],
  },
  {
    id: 'jump',
    name: 'קופצים!',
    arm: (beat, s) => [s * 0.35, 1 - 0.5 * abs(cos(beat * PI)), 0.15],
    jump: true,
  },
];
