import {
  AmbientLight,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  GridHelper,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  SRGBColorSpace,
  Scene,
  Shape,
  ShapeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';

const FLOOR_Y = -2.1;
const SHIFT_SCALE = 7; // כמה יחידות בתמונה שווה מטר ביד
const FOLLOW = 22; // ככל שגדול יותר, האובייקט צמוד יותר לטלפון ופחות חלק

function roundedShape(width, height, radius) {
  const [x, y] = [width / 2, height / 2];
  const shape = new Shape();
  shape.absarc(x - radius, y - radius, radius, 0, Math.PI / 2);
  shape.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI);
  shape.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5);
  shape.absarc(x - radius, -y + radius, radius, Math.PI * 1.5, Math.PI * 2);
  return shape;
}

// חץ שמצביע לקצה העליון, כדי שיהיה ברור איך הטלפון מסובב
function screenTexture(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#38bdf8');
  gradient.addColorStop(1, '#7c3aed');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(128, 130);
  ctx.lineTo(205, 230);
  ctx.lineTo(155, 230);
  ctx.lineTo(155, 370);
  ctx.lineTo(101, 370);
  ctx.lineTo(101, 230);
  ctx.lineTo(51, 230);
  ctx.fill();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // הקואורדינטות של ShapeGeometry הן המידות עצמן, סביב האמצע
  texture.repeat.set(1 / width, 1 / height);
  texture.offset.set(0.5, 0.5);
  return texture;
}

function createPhone() {
  const phone = new Group();
  const bevel = 0.05;
  const depth = 0.12;
  const body = new Mesh(
    new ExtrudeGeometry(roundedShape(1.5, 3.1, 0.24), {
      depth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 4,
      curveSegments: 12,
    }),
    new MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.3 })
  );
  body.position.z = -depth / 2;
  const front = depth / 2 + bevel;

  const screen = new Mesh(
    new ShapeGeometry(roundedShape(1.46, 3.06, 0.2), 12),
    new MeshBasicMaterial({ map: screenTexture(1.46, 3.06) })
  );
  screen.position.z = front + 0.004;

  // המצלמות בגב
  const bump = new Mesh(
    new ExtrudeGeometry(roundedShape(0.6, 0.6, 0.16), {
      depth: 0.05,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    }),
    new MeshStandardMaterial({ color: '#475569', roughness: 0.4 })
  );
  bump.position.set(0.38, 1.12, -front - 0.05);
  phone.add(body, screen, bump);
  for (const [x, y] of [[0.24, 1.26], [0.52, 1.26], [0.24, 0.98]]) {
    const lens = new Mesh(
      new CircleGeometry(0.1, 24),
      new MeshStandardMaterial({ color: '#020617', roughness: 0.1 })
    );
    lens.position.set(x, y, -front - 0.075);
    lens.rotation.y = Math.PI;
    phone.add(lens);
  }
  return phone;
}

// הידית לאורך הטלפון, כמו משקולת שמחזיקים באגרוף
function createDumbbell() {
  const dumbbell = new Group();
  const steel = new MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.4 });
  const rubber = new MeshStandardMaterial({ color: '#0284c7', roughness: 0.5 });
  const add = (radius, height, y, material) => {
    const part = new Mesh(new CylinderGeometry(radius, radius, height, 36), material);
    part.position.y = y;
    dumbbell.add(part);
  };
  add(0.16, 3.7, 0, steel);
  for (const end of [-1, 1]) {
    add(0.95, 0.4, end * 1.05, rubber);
    add(0.7, 0.34, end * 1.45, rubber);
    add(0.26, 0.14, end * 1.7, steel);
  }
  return dumbbell;
}

const OBJECTS = { phone: createPhone, dumbbell: createDumbbell };

/**
 * האובייקט בתלת ממד: 'phone' או 'dumbbell'. setPose({ m, p }) מזיז אותו, ו-setPose(null) מחזיר אותו להסתובב לבד.
 * נכשל כשאין WebGL.
 */
export function createMotionScene(container, object) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  container.append(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 0.7, 8.4);
  camera.lookAt(0, -0.15, 0);

  const key = new DirectionalLight('#ffffff', 2.6);
  key.position.set(3, 5, 6);
  const back = new DirectionalLight('#a78bfa', 1.6);
  back.position.set(-4, 2, -5);
  const grid = new GridHelper(24, 24, '#475569', '#334155');
  grid.position.y = FLOOR_Y;
  const shadow = new Mesh(
    new CircleGeometry(1, 40),
    new MeshBasicMaterial({ color: '#020617', transparent: true, opacity: 0.6 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = FLOOR_Y + 0.01;
  const model = OBJECTS[object]();
  scene.add(new AmbientLight('#ffffff', 1.3), key, back, grid, shadow, model);

  if (object === 'dumbbell') {
    // מוצגת בקטן: בלי רצפה, ומקרוב
    grid.visible = false;
    shadow.visible = false;
    camera.position.set(0, 0.5, 6.4);
    camera.lookAt(0, 0, 0);
  }

  const target = { rotation: new Quaternion(), position: new Vector3() };
  const matrix = new Matrix4();
  const idleAxis = object === 'phone' ? new Vector3(0, 1, 0) : new Vector3(0.5, 0.2, 0.85).normalize();
  let idle = true;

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
    if (idle) target.rotation.setFromAxisAngle(idleAxis, now / 1400);
    const amount = 1 - Math.exp(-(idle ? 4 : FOLLOW) * seconds);
    model.quaternion.slerp(target.rotation, amount);
    model.position.lerp(target.position, amount);
    const height = Math.max(model.position.y - FLOOR_Y, 0.5);
    shadow.position.x = model.position.x;
    shadow.position.z = model.position.z;
    shadow.scale.setScalar(0.55 + height * 0.12);
    renderer.render(scene, camera);
  });

  return {
    setPose(pose) {
      idle = !pose;
      if (idle) {
        target.position.set(0, 0, 0);
        return;
      }
      const [a, b, c, d, e, f, g, h, i] = pose.m;
      matrix.set(a, b, c, 0, d, e, f, 0, g, h, i, 0, 0, 0, 0, 1);
      target.rotation.setFromRotationMatrix(matrix);
      target.position.fromArray(pose.p).multiplyScalar(SHIFT_SCALE);
    },
    destroy() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      scene.traverse((item) => {
        item.geometry?.dispose();
        item.material?.map?.dispose();
        item.material?.dispose?.();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
