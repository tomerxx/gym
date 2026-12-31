import {
  CapsuleGeometry,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';

const toon = (color) => new MeshStandardMaterial({ color, roughness: 0.7 });

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const part = new Mesh(geometry, material);
  part.position.set(x, y, z);
  return part;
}

const LEG_Y = 0.42;
const WAG_SPEED = 13;

/** הכלב שקופץ ליד הרוקדים. update({ time, phase, groovy }) - groovy מ-0 (עומד ומכשכש) עד 1 (קופץ) */
export function createDog() {
  const fur = toon('#e3a857');
  const cream = toon('#fff3df');
  const brown = toon('#8a5630');
  const black = new MeshBasicMaterial({ color: '#1e1b2e' });
  const white = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  const shine = new MeshBasicMaterial({ color: '#ffffff' });
  const pink = new MeshBasicMaterial({ color: '#fb7185' });

  const root = new Group();
  const body = new Group();
  const shadow = mesh(
    new CircleGeometry(0.5, 28),
    new MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.4 }),
    0,
    0.012,
    0
  );
  shadow.rotation.x = -Math.PI / 2;
  root.add(body, shadow);

  const trunk = mesh(new CapsuleGeometry(0.27, 0.42, 8, 20), fur, 0, 0.58, 0);
  trunk.rotation.x = Math.PI / 2;
  const chest = mesh(new SphereGeometry(0.24, 20, 16), cream, 0, 0.56, 0.3);
  body.add(trunk, chest);

  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([side, front]) => {
    const leg = new Group();
    leg.position.set(side * 0.17, LEG_Y, front * 0.27);
    leg.add(
      mesh(new CapsuleGeometry(0.085, 0.24, 5, 12), fur, 0, -0.16, 0),
      mesh(new SphereGeometry(0.115, 14, 10), cream, 0, -0.33, 0.04)
    );
    body.add(leg);
    return { leg, front };
  });

  const tail = new Group();
  tail.position.set(0, 0.74, -0.42);
  tail.add(
    mesh(new CapsuleGeometry(0.06, 0.3, 5, 12), fur, 0, 0.2, 0),
    mesh(new SphereGeometry(0.085, 12, 10), cream, 0, 0.4, 0)
  );
  body.add(tail);

  const head = new Group();
  head.position.set(0, 0.86, 0.36);
  const collar = mesh(new TorusGeometry(0.23, 0.05, 10, 28), toon('#22d3ee'), 0, 0.02, 0.02);
  collar.rotation.x = Math.PI / 2 - 0.35;
  const smile = mesh(new TorusGeometry(0.11, 0.018, 8, 20, Math.PI), black, 0, 0.22, 0.535);
  smile.rotation.z = Math.PI;
  const tongue = mesh(new CapsuleGeometry(0.055, 0.08, 5, 12), pink, 0, 0.07, 0.52);
  tongue.scale.z = 0.4;
  head.add(
    collar,
    mesh(new SphereGeometry(0.06, 12, 10), toon('#facc15'), 0, -0.09, 0.27),
    mesh(new SphereGeometry(0.36, 26, 20), fur, 0, 0.34, 0.08),
    mesh(new SphereGeometry(0.2, 22, 16), cream, 0, 0.23, 0.36),
    mesh(new SphereGeometry(0.075, 16, 12), black, 0, 0.32, 0.54),
    smile,
    tongue
  );
  for (const side of [-1, 1]) {
    const eye = mesh(new SphereGeometry(0.095, 18, 14), white, side * 0.14, 0.45, 0.36);
    eye.scale.set(1, 1.15, 0.6);
    head.add(
      eye,
      mesh(new SphereGeometry(0.055, 14, 10), black, side * 0.13, 0.45, 0.405),
      mesh(new SphereGeometry(0.018, 8, 6), shine, side * 0.13 + 0.02, 0.475, 0.455)
    );
  }
  const ears = [-1, 1].map((side) => {
    const ear = new Group();
    ear.position.set(side * 0.27, 0.58, 0.06);
    const flap = mesh(new CapsuleGeometry(0.1, 0.22, 6, 14), brown, side * 0.06, -0.16, 0);
    flap.scale.z = 0.55;
    ear.add(flap);
    head.add(ear);
    return { ear, side };
  });
  body.add(head);

  return {
    root,
    update({ time, phase, groovy }) {
      const hop = Math.abs(Math.sin(phase * Math.PI)) * groovy;
      const breath = Math.sin(time * 7) * 0.012;
      body.position.y = hop * 0.55;
      shadow.scale.setScalar(1 - hop * 0.3);
      body.rotation.x = -hop * 0.3; // הרגליים הקדמיות מתרוממות יותר
      body.scale.y = 1 - (1 - hop) * groovy * 0.07 + breath;
      legs.forEach(({ leg, front }) => {
        leg.rotation.x = -front * hop * 0.7;
      });
      tail.rotation.set(-0.5, 0, Math.sin(time * WAG_SPEED) * 0.7);
      head.rotation.set(hop * 0.2, 0, Math.sin(phase * Math.PI) * 0.16 * groovy + Math.sin(time * 1.3) * 0.06);
      ears.forEach(({ ear, side }) => {
        ear.rotation.z = side * (0.25 + hop * 1.1);
      });
      tongue.scale.y = 1 + Math.sin(time * 9) * 0.12;
    },
  };
}
