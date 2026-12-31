import {
  AmbientLight,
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
import { createDog } from './dog.js';
import { createFatigue } from './fatigue.js';
import { createGroove } from './groove.js';
import { createLesson } from './lesson.js';
import { moveBody } from './moveBody.js';

const GIRL_X = -3;
const BACKSTAGE_X = -7.5;
const WALK_SPEED = 2.6;
const GREET_SECONDS = 1.8;
const BOY_X = 0.55; // בשיעור. מימינו מקום לשם התנועה
const DOG_ALONE = { x: -1.95, z: 0.5 };
const DOG_LESSON = { x: -1.3, z: 1 }; // בין המדריכה לתלמיד
const TILES = 10;
const FOLLOW = 20; // כמה היד צמודה לטלפון
const OTHER_FOLLOW = 7; // היד השנייה מתעכבת קצת, כדי שלא תיראה כמו מראה מושלמת
const GRAVITY = 13;
const SPIN_FOLLOW = 12;
const UP = new Vector3(0, 1, 0);
const TILE_COLORS = ['#7c3aed', '#db2777', '#0284c7', '#0d9488'].map((color) => new Color(color));

const ARM_DOWN = new Vector3(0.12, -1, 0.1).normalize();
const LYING_LOW = { arm: [-0.3, 1, 0.3], upper: [-0.15, 0.9, 0.5] };
const LYING_HIGH = { arm: [0.45, -0.6, 0.55], upper: [0.05, -0.75, 0.75] };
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
 * הדמות הרוקדת, ובשיעור גם המדריכה. setPose(pose) מקבל את מה שהטלפון שולח, ו-null כשאין חיבור.
 * היד עם הטלפון זזה לפי החיישנים, וגם הסיבוב של הגוף. כל השאר מומצא, לפי הקצב והעוצמה.
 * onLesson - ראו createLesson. מקבל null כשאין שיעור
 */
export function createDanceScene(container, onLesson) {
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
  const boy = createCharacter('boy');
  const girl = createCharacter('girl');
  girl.root.position.x = BACKSTAGE_X;
  girl.root.visible = false;
  const dog = createDog();
  dog.root.position.set(DOG_ALONE.x, 0, DOG_ALONE.z);
  dog.root.rotation.y = 0.5; // פונה קצת אל הילד
  scene.add(new AmbientLight('#ffffff', 1.5), key, back, floor, boy.root, girl.root, dog.root);

  const groove = createGroove();
  const fatigue = createFatigue();
  let resting = false; // עייף, ולכן לא עוקב אחרי הטלפון
  let lesson = null;
  let wanted = false; // קראו למדריכה
  let greeting = 0;
  let strength = 0;
  let step = 'down';
  let demo = false; // רוקד לבד, ולכן לא מתעייף
  let side = 1; // הצד במסך של היד עם הטלפון
  const target = ARM_DOWN.clone();
  const lead = ARM_DOWN.clone(); // ביחס לחדר
  const local = ARM_DOWN.clone(); // אותה יד, ביחס לגוף
  let spinTarget = 0;
  let spin = 0;
  const other = ARM_DOWN.clone();
  const wish = new Vector3();
  const look = new Vector3();
  const girlArm = new Vector3();
  let turn = 0;
  let height = 0;
  let speed = 0;
  let time = 0;

  const follow = (arm, to, rate, seconds) => {
    arm.lerp(to, 1 - Math.exp(-rate * seconds));
    if (arm.lengthSq() < 0.01) arm.copy(to); // באמצע הדרך בין שני כיוונים הפוכים
    arm.normalize();
  };

  const endLesson = () => {
    greeting = 0;
    if (!lesson) return;
    lesson = null;
    onLesson(null);
  };

  /** נכנסת לבמה, אומרת שלום ומתחילה ללמד. כשהשיעור נגמר היא יוצאת */
  const animateGirl = (seconds, guide) => {
    const { root } = girl;
    const goal = wanted ? GIRL_X : BACKSTAGE_X;
    const distance = goal - root.position.x;
    root.visible = wanted || distance !== 0;
    if (!root.visible) return;

    if (distance) {
      const direction = Math.sign(distance);
      root.position.x += direction * Math.min(WALK_SPEED * seconds, Math.abs(distance));
      root.rotation.y = direction * 1.2;
      for (const s of [1, -1]) {
        girl.setArm(s, girlArm.set(s * 0.25, -0.75, s * Math.sin(time * 9) * 0.8).normalize());
      }
      moveBody(girl, { time, phase: time * 2.9, groovy: 0.55 });
      girl.setFace(time, 0.5, look.set(0, 0, 0));
      return;
    }
    if (!guide) {
      // מנופפת לשלום. גם מחכה ככה אם התלמיד נח
      greeting += seconds;
      const waving = greeting < GREET_SECONDS;
      root.rotation.y = 0;
      girl.setArm(-1, girlArm.set(-ARM_DOWN.x - 0.1, ARM_DOWN.y, ARM_DOWN.z).normalize());
      if (waving) girlArm.set(0.15 + Math.sin(time * 11) * 0.5, 1, 0.1).normalize();
      else girlArm.set(ARM_DOWN.x + 0.1, ARM_DOWN.y, ARM_DOWN.z).normalize();
      girl.setArm(1, girlArm);
      moveBody(girl, { time, phase: time * 1.5, groovy: 0.12 });
      girl.setFace(time, waving ? 0.6 : 0.3, look.set(waving ? 0 : 1, 0, 0));
      return;
    }
    for (const s of [1, -1]) girl.setArm(s, guide.arms[s], guide.upper(s), guide.stretch);
    root.rotation.y = (guide.spin * Math.PI) / 180;
    moveBody(girl, {
      time,
      phase: guide.beat,
      groovy: 0.8,
      height: guide.jump ? Math.abs(Math.sin(guide.beat * Math.PI)) * 0.45 : 0,
    });
    girl.setFace(time, 0.35 + guide.match * 0.5, look.set(0.5, 0, 0)); // מסתכלת על התלמיד
  };

  /** מנגב את המצח, ואז שוכב על הצד: יד אחת מתחת לראש והשנייה על הבטן */
  const animateTired = (seconds, { stage, fall }) => {
    const wiping = stage === 'wipe';
    const lying = fall > 0.25;
    const pose = (s) => {
      if (lying) return s === 1 ? LYING_LOW : LYING_HIGH;
      if (wiping && s === side) {
        return {
          arm: [-s * (0.8 + Math.sin(time * 6) * 0.14), 0.5, 0.3],
          upper: [s * 0.55, 0.75, 0.42],
          stretch: 1.5,
        };
      }
      return { arm: [s * 0.1, -1, 0.35] };
    };
    for (const [s, arm] of [[side, local], [-side, other]]) {
      const { arm: to, upper, stretch } = pose(s);
      follow(arm, wish.fromArray(to).normalize(), 9, seconds);
      boy.setArm(s, arm, upper, stretch);
    }
    lead.copy(local).applyAxisAngle(UP, spin); // כשקמים היד ממשיכה מכאן
    moveBody(boy, { time, phase: 0, groovy: 0, slump: 1, fall });
    boy.setFace(time, 0, look.set(0, wiping ? 0.4 : 0, 0), true);
  };

  const animate = (seconds) => {
    time += seconds;
    const dancing = step === 'on';
    const beat = groove.add(dancing ? strength : 0, seconds);
    const energy = dancing ? beat.energy : 0;
    const groovy = Math.min(energy * 2.5, 1);

    if (!resting) follow(lead, target, FOLLOW, seconds);
    spin += (spinTarget - spin) * (1 - Math.exp(-SPIN_FOLLOW * seconds));
    boy.root.rotation.y = spin;
    local.copy(lead).applyAxisAngle(UP, -spin);

    const tired = fatigue.update(seconds, demo ? 0 : energy);
    resting = dancing && tired.stage !== 'fresh';
    if (wanted && dancing && !lesson && greeting > GREET_SECONDS) lesson = createLesson(onLesson);
    const guide =
      dancing && lesson && !resting
        ? lesson.update(seconds, { arm: local, side, spin: (spinTarget * 180) / Math.PI, energy })
        : null;
    animateGirl(seconds, guide);
    const { position } = boy.root;
    const moving = 1 - Math.exp(-2.5 * seconds);
    position.x += ((wanted ? BOY_X : 0) - position.x) * moving;
    const dogPlace = wanted ? DOG_LESSON : DOG_ALONE;
    dog.root.position.x += (dogPlace.x - dog.root.position.x) * moving;
    dog.root.position.z += (dogPlace.z - dog.root.position.z) * moving;
    dog.update({
      time,
      phase: guide ? guide.beat : beat.phase,
      groovy: resting ? 0 : guide ? Math.max(groovy, 0.6) : groovy,
    });

    if (resting) {
      height = 0;
      animateTired(seconds, tired);
      updateFloor(beat.phase, 0.2);
      return;
    }

    // היד השנייה: תמונת מראה, ועם העוצמה גם תנועה משלה
    if (dancing) {
      wish.set(-local.x, local.y, local.z);
      wish.y += Math.sin(beat.phase * Math.PI + 1) * 0.55 * groovy;
      wish.x += Math.cos(beat.phase * Math.PI) * 0.35 * groovy;
      // מי שמחקה טוב את המדריכה, גם היד השנייה שלו עושה את מה שצריך
      if (guide) wish.normalize().lerp(guide.arms[-side], Math.min(guide.match * 1.4, 1));
    } else {
      wish.set(-side * ARM_DOWN.x, ARM_DOWN.y, ARM_DOWN.z);
    }
    follow(other, wish.normalize(), OTHER_FOLLOW, seconds);
    boy.setArm(side, local);
    boy.setArm(-side, other);

    if (dancing && beat.jump && height === 0) speed = 3.4;
    speed -= GRAVITY * seconds;
    height = Math.max(0, height + speed * seconds);
    if (height === 0) speed = 0;

    turn += ((dancing ? local.x * 0.3 : 0) - turn) * (1 - Math.exp(-5 * seconds));
    const bored = dancing && energy < 0.06;
    moveBody(boy, { time, phase: guide ? guide.beat : beat.phase, groovy, turn, height, bored });
    look.set(local.x * 0.8, dancing ? local.y * 0.6 : 0, 0);
    if (guide && bored) look.set(-1, 0, 0); // מציץ במדריכה
    boy.setFace(time, dancing ? Math.max(energy, 0.3) : 0.3, look);
    updateFloor(guide ? guide.beat : beat.phase, guide ? 0.7 : 0.25 + energy * 0.75);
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
      demo = Boolean(pose.dance.demo);
      side = pose.dance.side === 'left' ? -1 : 1;
      spinTarget = (-(pose.dance.spin ?? 0) * Math.PI) / 180; // במראה הסיבוב הפוך
      wanted = Boolean(pose.dance.lesson) && step === 'on';
      if (!wanted) endLesson();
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
