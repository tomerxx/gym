import {
  AmbientLight,
  CircleGeometry,
  Color,
  DirectionalLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { createCharacter } from './character.js';
import { createGroove } from './groove.js';

const HIP_HEIGHT = 1.2;
const ANKLE = 0.2;
const TILES = 10;
const FOLLOW = 20; // כמה היד צמודה לטלפון
const OTHER_FOLLOW = 7; // היד השנייה מתעכבת קצת, כדי שלא תיראה כמו מראה מושלמת
const GRAVITY = 13;
const SPIN_FOLLOW = 12;
const UP = new Vector3(0, 1, 0);
const TILE_COLORS = ['#7c3aed', '#db2777', '#0284c7', '#0d9488'].map((color) => new Color(color));

const ARM_DOWN = new Vector3(0.12, -1, 0.1).normalize();
const ARM_POINT = new Vector3(0, 0.05, 1).normalize();

/** רצפת ריקודים שמהבהבת בקצב */
function createFloor() {
  const floor = new InstancedMesh(
    new PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2),
    new MeshBasicMaterial(),
    TILES * TILES
  );
  const matrix = new Matrix4();
  const color = new Color();
  for (let i = 0; i < TILES * TILES; i += 1) {
    const [column, row] = [i % TILES, Math.floor(i / TILES)];
    floor.setMatrixAt(i, matrix.makeTranslation(column - TILES / 2 + 0.5, 0, row - TILES / 2 - 0.5));
    floor.setColorAt(i, color);
  }
  return {
    floor,
    update(phase, energy) {
      const beat = Math.floor(phase);
      const pulse = 1 - (phase - beat);
      for (let i = 0; i < TILES * TILES; i += 1) {
        const [column, row] = [i % TILES, Math.floor(i / TILES)];
        const lit = (column * 3 + row * 5 + beat * 7) % 4 === 0;
        color.copy(TILE_COLORS[(column + row * 2 + beat) % 4]);
        floor.setColorAt(i, color.multiplyScalar(lit ? 0.3 + energy * pulse * 0.8 : 0.14 + energy * 0.08));
      }
      floor.instanceColor.needsUpdate = true;
    },
  };
}

/**
 * הדמות הרוקדת. setPose(pose) מקבל את מה שהטלפון שולח, ו-null כשאין חיבור.
 * היד עם הטלפון זזה לפי החיישנים, וגם הסיבוב של הגוף. כל השאר מומצא, לפי הקצב והעוצמה.
 */
export function createDanceScene(container) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  container.append(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 2.3, 8.2);
  camera.lookAt(0, 1.72, 0);
  const key = new DirectionalLight('#ffffff', 2.4);
  key.position.set(2.5, 5, 6);
  const back = new DirectionalLight('#a78bfa', 2);
  back.position.set(-4, 3, -4);
  const { floor, update: updateFloor } = createFloor();
  const shadow = new Mesh(
    new CircleGeometry(0.85, 36).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#020617', transparent: true, opacity: 0.6 })
  );
  shadow.position.y = 0.01;
  const character = createCharacter();
  scene.add(new AmbientLight('#ffffff', 1.5), key, back, floor, shadow, character.root);

  const groove = createGroove();
  let strength = 0;
  let step = 'down';
  let side = 1; // הצד במסך של היד עם הטלפון
  const target = ARM_DOWN.clone();
  const lead = ARM_DOWN.clone(); // ביחס לחדר
  const local = ARM_DOWN.clone(); // אותה יד, ביחס לגוף
  let spinTarget = 0;
  let spin = 0;
  const other = ARM_DOWN.clone();
  const wish = new Vector3();
  const look = new Vector3();
  const foot = new Vector3();
  let energy = 0;
  let turn = 0;
  let height = 0;
  let speed = 0;
  let time = 0;

  const follow = (arm, to, rate, seconds) => {
    arm.lerp(to, 1 - Math.exp(-rate * seconds));
    if (arm.lengthSq() < 0.01) arm.copy(to); // באמצע הדרך בין שני כיוונים הפוכים
    arm.normalize();
  };

  const animate = (seconds) => {
    time += seconds;
    const dancing = step === 'on';
    const beat = groove.add(dancing ? strength : 0, seconds);
    energy = dancing ? beat.energy : 0;
    const swing = Math.sin(beat.phase * Math.PI); // צד אחר בכל פעימה
    const bounce = Math.abs(Math.cos(beat.phase * Math.PI));
    const groovy = Math.min(energy * 2.5, 1);

    follow(lead, target, FOLLOW, seconds);
    spin += (spinTarget - spin) * (1 - Math.exp(-SPIN_FOLLOW * seconds));
    character.root.rotation.y = spin;
    local.copy(lead).applyAxisAngle(UP, -spin);
    // היד השנייה: תמונת מראה, ועם העוצמה גם תנועה משלה
    wish.set(-local.x, local.y, local.z);
    if (dancing) {
      wish.y += Math.sin(beat.phase * Math.PI + 1) * 0.55 * groovy;
      wish.x += Math.cos(beat.phase * Math.PI) * 0.35 * groovy;
    } else {
      wish.set(-side * ARM_DOWN.x, ARM_DOWN.y, ARM_DOWN.z);
    }
    follow(other, wish.normalize(), OTHER_FOLLOW, seconds);
    character.setArm(side, local);
    character.setArm(-side, other);

    if (dancing && beat.jump && height === 0) speed = 3.4;
    speed -= GRAVITY * seconds;
    height = Math.max(0, height + speed * seconds);
    if (height === 0) speed = 0;

    const { body, head } = character;
    turn += ((dancing ? local.x * 0.3 : 0) - turn) * (1 - Math.exp(-5 * seconds));
    const breath = Math.sin(time * 1.8) * 0.012;
    body.position.set(
      swing * 0.2 * groovy,
      HIP_HEIGHT - 0.06 - (1 - bounce) * 0.2 * groovy + breath + height,
      0
    );
    body.rotation.set(0.05 * groovy, turn + swing * 0.16 * groovy, -swing * 0.1 * groovy);
    head.rotation.set(
      (1 - bounce) * 0.22 * groovy - 0.04,
      dancing && energy < 0.06 ? Math.sin(time * 0.7) * 0.35 : turn * 0.4,
      swing * 0.2 * groovy
    );

    for (const footSide of [-1, 1]) {
      // בכל פעימה רגל אחרת עולה
      const lift = Math.max(0, swing * footSide) * groovy;
      // כשמשתעממים, תופפים ברגל
      const tap = dancing && energy < 0.06 && footSide === 1 ? Math.max(0, Math.sin(time * 7)) * 0.05 : 0;
      foot.set(
        footSide * (0.3 + groovy * 0.1) + swing * 0.05 * groovy,
        ANKLE + lift * 0.34 + tap + height,
        0.05 + lift * 0.22
      );
      character.setFoot(footSide, foot);
    }

    look.set(local.x * 0.8, dancing ? local.y * 0.6 : 0, 0);
    character.setFace(time, dancing ? Math.max(energy, 0) : 0.2, look);
    shadow.position.x = body.position.x;
    shadow.scale.setScalar(1 - Math.min(height * 0.4, 0.5));
    updateFloor(beat.phase, 0.25 + energy * 0.75);
  };

  const resize = () => {
    const { clientWidth, clientHeight } = container;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.1);
    last = now;
    animate(seconds);
    renderer.render(scene, camera);
  });

  return {
    setPose(pose) {
      strength = pose ? Math.hypot(...pose.a) : 0;
      if (!pose?.dance) return;
      const { forearm: [x, y, z] } = pose.dance;
      step = pose.dance.step;
      side = pose.dance.side === 'left' ? -1 : 1;
      spinTarget = (-(pose.dance.spin ?? 0) * Math.PI) / 180; // במראה הסיבוב הפוך
      // בזמן הכיול הדמות מדגימה את התנוחה
      if (step === 'down') target.set(side * ARM_DOWN.x, ARM_DOWN.y, ARM_DOWN.z);
      else if (step === 'point') target.copy(ARM_POINT);
      else target.set(x, y, -z).normalize(); // הדמות מול המשתמש, ולכן קדימה מתהפך
    },
    destroy() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      scene.traverse((item) => {
        item.geometry?.dispose();
        item.material?.dispose?.();
      });
      floor.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
