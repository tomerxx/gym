import { Vector3 } from 'three';

const HIP_HEIGHT = 1.2;
const ANKLE = 0.2;
const LYING_HEIGHT = 0.6;
const foot = new Vector3();
const flop = new Vector3();

/**
 * הגוף, הראש והרגליים לפי הקצב: בכל פעימה רגל אחרת עולה, והגוף מתנדנד.
 * phase - בפעימות. groovy - כמה חזק, 0 עד 1. turn - פניית הגוף. height - גובה הקפיצה. bored - עומד ומשתעמם.
 * slump - גוף רפוי מעייפות, 0 עד 1. fall - ‏0 עומד, 1 שוכב על הצד ומתנשף
 */
export function moveBody(character, { time, phase, groovy, turn = 0, height = 0, bored = false, slump = 0, fall = 0 }) {
  const { body, head } = character;
  const swing = Math.sin(phase * Math.PI);
  const drop = 1 - Math.abs(Math.cos(phase * Math.PI));
  const pant = Math.sin(time * 9);
  const breath = Math.sin(time * 1.8) * 0.012 + slump * pant * 0.025;

  body.position.set(
    swing * 0.2 * groovy,
    HIP_HEIGHT - 0.06 - drop * 0.2 * groovy + breath + height,
    0
  );
  body.rotation.set(0.05 * groovy, turn + swing * 0.16 * groovy, -swing * 0.1 * groovy);
  if (slump) {
    body.position.y -= slump * (1 - fall) * 0.16;
    body.rotation.x += slump * (1 - fall) * 0.24;
    body.rotation.z += slump * (1 - fall) * Math.sin(time * 2.4) * 0.09;
  }
  if (fall) {
    body.position.y += (LYING_HEIGHT + pant * 0.02 - body.position.y) * fall;
    body.position.x -= fall * 0.9; // נופל ימינה, והאמצע שלו נשאר במקום
    body.rotation.x -= fall * 0.3;
    body.rotation.z -= fall * 1.42;
  }
  head.rotation.set(
    drop * 0.22 * groovy - 0.04,
    bored ? Math.sin(time * 0.7) * 0.35 : turn * 0.4,
    swing * 0.2 * groovy
  );

  for (const side of [-1, 1]) {
    const lift = Math.max(0, swing * side) * groovy;
    const tap = bored && side === 1 ? Math.max(0, Math.sin(time * 7)) * 0.05 : 0;
    foot.set(
      side * (0.3 + groovy * 0.1) + swing * 0.05 * groovy,
      ANKLE + lift * 0.34 + tap + height,
      0.05 + lift * 0.22
    );
    if (fall) {
      // הרגליים נגררות אחרי הגוף
      flop.set(side * 0.3, -0.86, 0.2 + side * 0.12).applyQuaternion(body.quaternion).add(body.position);
      foot.lerp(flop, fall);
    }
    character.setFoot(side, foot);
  }
  character.shadow.position.x = body.position.x + fall * 0.9;
  character.shadow.scale.setScalar(1 - Math.min(height * 0.4, 0.5));
  character.shadow.scale.x += fall * 0.9;
}
