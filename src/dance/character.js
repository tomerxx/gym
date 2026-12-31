import {
  BoxGeometry,
  CircleGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';

/*
 * הדמויות: מתעמל מצויר (boy) ומדריכת הריקוד (girl), עם ראש גדול. הן פונות אל המצלמה, ולכן
 * side 1 הוא הצד הימני של המסך, שמול יד ימין של מי שרוקד, כמו במראה.
 */
const BOY = {
  skin: '#f2b48c',
  shirt: '#f43f5e',
  shorts: '#2563eb',
  shoe: '#facc15',
  sock: '#f8fafc',
  hair: '#4a2c1a',
  dark: '#1e1b2e',
  band: '#22d3ee',
  nose: '#e8936a',
};
const GIRL = {
  ...BOY,
  skin: '#f7c6a3',
  shirt: '#a855f7',
  shorts: '#ec4899',
  shoe: '#22d3ee',
  hair: '#d97706',
  band: '#facc15',
  nose: '#f0a27c',
};
const UP = new Vector3(0, 1, 0);
const UPPER_ARM = 0.62;
const FOREARM = 0.62;
const THIGH = 0.52;
const SHIN = 0.52;
const SHOULDER = { x: 0.56, y: 0.92 };
const HIP = { x: 0.24, y: 0.02 };

const toon = (color) => new MeshStandardMaterial({ color, roughness: 0.65 });

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const part = new Mesh(geometry, material);
  part.position.set(x, y, z);
  return part;
}

/** איבר מנקודה לנקודה. set(a, b, stretch) מזיז אותו */
function createLimb(radius, length, material) {
  const limb = new Mesh(new CapsuleGeometry(radius, length, 6, 16), material);
  const direction = new Vector3();
  return {
    mesh: limb,
    set(from, to, stretch = 1) {
      limb.scale.y = stretch;
      direction.subVectors(to, from).normalize();
      limb.quaternion.setFromUnitVectors(UP, direction);
      limb.position.addVectors(from, to).multiplyScalar(0.5);
    },
  };
}

function createArm(materials) {
  const upper = createLimb(0.13, UPPER_ARM, materials.skin);
  const sleeve = createLimb(0.19, 0.16, materials.shirt);
  const lower = createLimb(0.115, FOREARM, materials.skin);
  const cuff = mesh(new CylinderGeometry(0.15, 0.15, 0.16, 20), materials.band);
  const hand = new Group();
  hand.add(
    mesh(new SphereGeometry(0.2, 20, 16), materials.skin),
    mesh(new CapsuleGeometry(0.065, 0.12, 4, 10), materials.skin, 0, 0.1, 0.17)
  );
  const shoulder = new Vector3();
  const elbow = new Vector3();
  const wrist = new Vector3();
  const middle = new Vector3();
  return {
    parts: [upper.mesh, sleeve.mesh, lower.mesh, cuff, hand],
    /** forearm - וקטור יחידה מהמרפק ליד. upper - כיוון הזרוע, אם ידוע. stretch - מתיחה */
    set(side, forearm, upperArm, stretch = 1) {
      shoulder.set(side * SHOULDER.x, SHOULDER.y, 0);
      // הטלפון לא מרגיש את הזרוע. היא הולכת בערך אחרי האמה, והמרפק נוטה החוצה ולמטה
      if (upperArm) elbow.fromArray(upperArm).normalize();
      else elbow.set(side * 0.38, -0.5, 0.12).addScaledVector(forearm, 0.75).normalize();
      middle.copy(shoulder).addScaledVector(elbow, 0.24);
      elbow.multiplyScalar(UPPER_ARM * stretch).add(shoulder);
      wrist.copy(elbow).addScaledVector(forearm, FOREARM * stretch);
      upper.set(shoulder, elbow, stretch);
      sleeve.set(shoulder, middle);
      lower.set(elbow, wrist, stretch);
      cuff.position.copy(wrist).addScaledVector(forearm, -0.12);
      cuff.quaternion.copy(lower.mesh.quaternion);
      hand.position.copy(wrist).addScaledVector(forearm, 0.12);
      hand.quaternion.copy(lower.mesh.quaternion);
    },
  };
}

function createLeg(materials) {
  const thigh = createLimb(0.17, THIGH, materials.shorts);
  const shin = createLimb(0.12, SHIN, materials.skin);
  const sock = mesh(new CylinderGeometry(0.14, 0.14, 0.2, 18), materials.sock);
  const shoe = mesh(new SphereGeometry(0.22, 20, 14), materials.shoe);
  shoe.scale.set(0.85, 0.6, 1.4);
  const hip = new Vector3();
  const knee = new Vector3();
  const line = new Vector3();
  return {
    parts: [thigh.mesh, shin.mesh, sock, shoe],
    /** foot - מיקום הקרסול. הברך מתכופפת קדימה והחוצה */
    set(side, foot) {
      hip.set(side * HIP.x, HIP.y, 0);
      line.subVectors(foot, hip);
      const length = Math.min(line.length(), THIGH + SHIN - 0.001);
      const bend = Math.sqrt(THIGH ** 2 - (length / 2) ** 2);
      knee.copy(hip).addScaledVector(line.normalize(), length / 2);
      knee.x += side * bend * 0.45;
      knee.z += bend * 0.9;
      thigh.set(hip, knee);
      shin.set(knee, foot);
      sock.position.copy(foot).y += 0.05;
      shoe.position.copy(foot);
      shoe.position.y -= 0.08;
      shoe.position.z += 0.1;
      shoe.rotation.y = side * 0.25;
    },
  };
}

/** קוקיות משני הצדדים, שמתנדנדות עם הראש */
function createPigtails(materials) {
  return [-1, 1].map((side) => {
    const tail = new Group();
    tail.position.set(side * 0.62, 0.98, -0.12);
    const hair = mesh(new CapsuleGeometry(0.17, 0.4, 6, 16), materials.hair, side * 0.16, -0.32, 0);
    hair.rotation.z = side * 0.35;
    tail.add(
      mesh(new SphereGeometry(0.13, 16, 12), materials.band),
      hair,
      mesh(new SphereGeometry(0.11, 14, 10), materials.hair, side * 0.28, -0.66, 0)
    );
    return { tail, side };
  });
}

const SMILE_Y = 0.33;
const smileTop = (u) => 0.1 * u * u;
const smileBottom = (u) => smileTop(u) - 0.17 * (1 - u * u);

/** חלק מהחיוך, צמוד לעיגול של הפנים. from, to - מלמטה (0) למעלה (1). width - חצי הרוחב */
function smilePart(material, { from = 0, to = 1, width = 0.235, reach = 1, lift }) {
  const geometry = new PlaneGeometry(2, 1, 28, 6);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const u = position.getX(i) * reach;
    const v = from + (position.getY(i) + 0.5) * (to - from);
    const x = u * width;
    const y = smileBottom(u) + (smileTop(u) - smileBottom(u)) * v;
    const up = y + SMILE_Y - 0.6; // ביחס למרכז הראש
    position.setXYZ(i, x, y, 0.94 * Math.sqrt(0.66 ** 2 - x * x - up * up) + lift);
  }
  return new Mesh(geometry, material);
}

function createHead(materials, girl) {
  const head = new Group();
  const skull = mesh(new SphereGeometry(0.66, 36, 28), materials.skin, 0, 0.6, 0);
  skull.scale.set(1, 0.98, 0.94);
  const hair = mesh(new SphereGeometry(0.69, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), materials.hair, 0, 0.63, -0.04);
  hair.rotation.x = -0.25;
  const band = mesh(new TorusGeometry(0.625, 0.09, 12, 44), materials.band, 0, 0.86, -0.03);
  band.rotation.x = Math.PI / 2 - 0.12;
  head.add(skull, hair, band);
  const pigtails = girl ? createPigtails(materials) : [];
  pigtails.forEach(({ tail }) => head.add(tail));
  const tufts = girl ? [] : [[0, 1.36, 0.06, 0], [-0.16, 1.3, 0.02, 0.5], [0.16, 1.3, 0.02, -0.5]];
  for (const [x, y, z, turn] of tufts) {
    const tuft = mesh(new CapsuleGeometry(0.085, 0.22, 4, 10), materials.hair, x, y, z);
    tuft.rotation.z = turn;
    head.add(tuft);
  }

  const white = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  const black = new MeshBasicMaterial({ color: BOY.dark });
  const shine = new MeshBasicMaterial({ color: '#ffffff' });
  const blush = new MeshBasicMaterial({ color: '#fb7185', transparent: true, opacity: 0.45 });
  const eyes = [];
  const brows = [];
  for (const side of [-1, 1]) {
    head.add(mesh(new SphereGeometry(0.14, 16, 12), materials.skin, side * 0.66, 0.56, 0));
    const eye = new Group();
    eye.position.set(side * 0.225, 0.64, 0.54);
    const ball = mesh(new SphereGeometry(0.165, 22, 16), white);
    ball.scale.set(1, 1.15, 0.6);
    const pupil = mesh(new SphereGeometry(0.085, 16, 12), black, 0, 0, 0.075);
    pupil.scale.z = 0.5;
    const spark = mesh(new SphereGeometry(0.028, 8, 6), shine, 0.03, 0.04, 0.115);
    eye.add(ball, pupil, spark);
    for (const [x, y, turn] of girl ? [[0.13, 0.13, 0.9], [0.165, 0.06, 1.25]] : []) {
      const lash = mesh(new CapsuleGeometry(0.014, 0.07, 3, 6), black, side * x, y, 0.05);
      lash.rotation.z = -side * turn;
      eye.add(lash);
    }
    eyes.push({ group: eye, pupil, spark });
    const cheek = mesh(new SphereGeometry(0.1, 14, 10), blush, side * 0.4, 0.4, 0.45);
    cheek.scale.set(1.1, 0.7, 0.4);
    const brow = mesh(new CapsuleGeometry(0.032, 0.17, 4, 8), materials.hair, side * 0.23, 0.9, 0.62);
    brows.push({ part: brow, side });
    head.add(eye, cheek, brow);
  }
  const nose = mesh(new SphereGeometry(0.085, 16, 12), materials.nose, 0, 0.5, 0.65);
  const open = new Group();
  open.position.set(0, 0.27, 0.56);
  open.rotation.x = 0.35;
  const hole = mesh(new SphereGeometry(0.2, 22, 16), black);
  hole.scale.set(1, 0.85, 0.35);
  const tongue = mesh(new SphereGeometry(0.11, 16, 12), new MeshBasicMaterial({ color: '#f43f5e' }), 0.05, -0.2, 0.1);
  tongue.scale.set(1.1, 1.5, 0.4);
  const teeth = mesh(new BoxGeometry(0.2, 0.05, 0.03), shine, 0, 0.115, 0.055);
  open.add(hole, tongue, teeth);
  // חיוך רחב עם שיניים
  const grin = new Group();
  grin.position.y = SMILE_Y;
  grin.add(
    smilePart(new MeshBasicMaterial({ color: '#7f1d3a' }), { lift: 0.015 }),
    smilePart(new MeshBasicMaterial({ color: '#fb7185' }), { to: 0.36, reach: 0.6, lift: 0.02 }),
    smilePart(shine, { from: 0.56, to: 0.97, reach: 0.93, lift: 0.025 })
  );
  head.add(nose, open, grin);

  // טיפות זיעה, רק כשעייפים
  const water = new MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.15 });
  const sweat = [[-0.5, 1], [0.52, 0.9], [-0.3, 1.12], [0.28, 1.1]].map(([x, y], i) => {
    const drop = mesh(new SphereGeometry(0.055, 12, 10), water, x, y, 0.45);
    drop.scale.y = 1.5;
    drop.visible = false;
    head.add(drop);
    return { drop, x, y, delay: i * 0.27 };
  });

  let blinkAt = 2;
  return {
    head,
    /** מחייכים תמיד, חוץ מכשעייפים. mood - 0 רגוע, 1 מאושר. look - לאן מסתכלים. tired - פרצוף מותש, עם לשון בחוץ */
    setFace(time, mood, look, tired = false) {
      if (time > blinkAt + 0.13) blinkAt = time + 1.5 + Math.random() * 3;
      const opened = tired ? 0.36 + Math.sin(time * 2) * 0.1 : 1;
      const lids = time > blinkAt ? 0.08 : opened;
      eyes.forEach(({ group, pupil, spark }) => {
        group.scale.y += (lids - group.scale.y) * 0.5;
        pupil.position.x = look.x * 0.05;
        pupil.position.y = look.y * 0.06;
        spark.position.x = 0.03 + look.x * 0.05;
        spark.position.y = 0.04 + look.y * 0.06;
      });
      brows.forEach(({ part, side }) => {
        part.position.y = tired ? 0.86 : 0.88 + mood * 0.12;
        const tilt = tired ? 0.55 : 0.25;
        part.rotation.z = Math.PI / 2 - side * tilt;
      });
      open.visible = tired; // פה פתוח רק כשמתנשפים
      open.scale.y = 0.85 + Math.sin(time * 9) * 0.12;
      grin.visible = !tired;
      grin.scale.y = 0.75 + Math.min(mood, 1) * 0.35;
      sweat.forEach(({ drop, x, y, delay }) => {
        const part = (time * 0.9 + delay) % 1;
        drop.visible = tired;
        drop.position.set(x * (1 + part * 0.45), y + 0.15 * part - 0.75 * part * part, 0.45);
      });
      pigtails.forEach(({ tail, side }) => {
        tail.rotation.z = side * (0.1 + Math.abs(Math.sin(time * 5)) * 0.45 * mood);
      });
    },
  };
}

/** kind - 'boy' | 'girl' */
export function createCharacter(kind) {
  const girl = kind === 'girl';
  const materials = Object.fromEntries(
    Object.entries(girl ? GIRL : BOY).map(([name, color]) => [name, toon(color)])
  );
  const root = new Group(); // הרגליים מחוברות לרצפה, ולכן מחוץ לגוף
  const body = new Group();
  root.add(body);

  const chest = mesh(new CapsuleGeometry(0.44, 0.5, 8, 28), materials.shirt, 0, 0.58, 0);
  chest.scale.z = 0.78;
  const stripe = mesh(new CylinderGeometry(0.446, 0.446, 0.12, 32), materials.sock, 0, 0.6, 0);
  stripe.scale.z = 0.79;
  const hips = mesh(new CapsuleGeometry(0.38, 0.14, 8, 24), materials.shorts, 0, 0.08, 0);
  hips.scale.z = 0.82;
  const neck = mesh(new CylinderGeometry(0.16, 0.18, 0.2, 18), materials.skin, 0, 1.26, 0);
  const { head, setFace } = createHead(materials, girl);
  head.position.y = 1.28;
  body.add(chest, stripe, hips, neck, head);
  if (girl) {
    const skirt = mesh(new CylinderGeometry(0.37, 0.6, 0.38, 32), materials.shorts, 0, 0.04, 0);
    skirt.scale.z = 0.9;
    body.add(skirt);
  }
  const shadow = mesh(
    new CircleGeometry(0.85, 36).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#020617', transparent: true, opacity: 0.6 }),
    0,
    0.01
  );
  root.add(shadow);

  const sides = [-1, 1];
  const arms = sides.map(() => createArm(materials));
  const legs = sides.map(() => createLeg(materials));
  arms.forEach((arm) => body.add(...arm.parts));
  legs.forEach((leg) => body.add(...leg.parts));

  const foot = new Vector3();
  const turnBack = new Quaternion();
  return {
    root,
    body,
    head,
    shadow,
    setFace,
    setArm: (side, forearm, upper, stretch) =>
      arms[side === 1 ? 1 : 0].set(side, forearm, upper, stretch),
    /** target - מיקום הקרסול ביחס ל-root, כדי שהרגל תישאר על הרצפה כשהגוף זז */
    setFoot(side, target) {
      turnBack.copy(body.quaternion).invert();
      foot.copy(target).sub(body.position).applyQuaternion(turnBack);
      legs[side === 1 ? 1 : 0].set(side, foot);
    },
  };
}
