/** Procedural SignBridge signer: navy polo, light wide-leg jeans, white sneakers, wavy ponytail. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface Finger {
  proximal: THREE.Group;
  distal: THREE.Group;
  isThumb: boolean;
}

export interface Arm {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  fingers: Finger[];
}

export type Expression = 'neutral' | 'happy' | 'wink' | 'surprised' | 'sad';

export interface Character {
  root: THREE.Group;
  head: THREE.Group;
  rightArm: Arm;
  leftArm: Arm;
  /** blink: 0 = eyes open, 1 = closed */
  setFace: (expression: Expression, blink: number, browLift: number) => void;
}

type Vec = [number, number, number];

const std = (color: number, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });

function add(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: Vec = [0, 0, 0],
  scale: Vec = [1, 1, 1]
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

const sphere = (r: number) => new THREE.SphereGeometry(r, 28, 24);

/** Tapered, round-ended limb hanging down from its parent's origin. */
function limb(parent: THREE.Object3D, top: number, bottom: number, length: number, mat: THREE.Material) {
  add(parent, new THREE.CylinderGeometry(top, bottom, length, 20), mat, [0, -length / 2, 0]);
  add(parent, sphere(top), mat);
  add(parent, sphere(bottom), mat, [0, -length, 0]);
}

/** Smooth body of revolution from [radius, height] pairs, flattened front to back. */
function lathe(parent: THREE.Object3D, profile: [number, number][], mat: THREE.Material, depth: number) {
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
  return add(parent, new THREE.LatheGeometry(points, 40), mat, [0, 0, 0], [1, 1, depth]);
}

/** Tube that tapers to a point, used for hair locks. */
function lock(parent: THREE.Object3D, points: Vec[], radius: number, mat: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const r = radius * (0.35 + 0.65 * Math.sin(Math.PI * (0.18 + 0.82 * u)));
    add(parent, sphere(r), mat).position.copy(curve.getPoint(u));
  }
}

/** Chest and back print: hand mark plus wordmark, painted on a canvas. */
function logoMaterial(scale: number): THREE.MeshStandardMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createLinearGradient(170, 60, 340, 330);
    gradient.addColorStop(0, '#22d3ee');
    gradient.addColorStop(1, '#8b5cf6');
    ctx.strokeStyle = gradient;
    ctx.fillStyle = gradient;
    ctx.lineCap = 'round';
    ctx.lineWidth = 36;
    const fingers: [number, number, number, number][] = [
      [200, 240, 190, 120],
      [243, 230, 243, 80],
      [286, 232, 292, 100],
      [325, 250, 342, 150],
      [200, 290, 140, 220],
    ];
    for (const [x1, y1, x2, y2] of fingers) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(260, 275, 80, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(66 * scale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SignBridge AI', 256, 430);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.75 });
}

/** side: -1 is the avatar's right (screen left when she faces the camera), 1 is her left. */
function buildArm(parent: THREE.Object3D, side: -1 | 1, skin: THREE.Material, polo: THREE.Material): Arm {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.175, 1.325, 0);
  parent.add(shoulder);
  limb(shoulder, 0.052, 0.038, 0.13, polo); // short sleeve
  limb(shoulder, 0.036, 0.029, 0.25, skin);

  const elbow = new THREE.Group();
  elbow.position.y = -0.25;
  shoulder.add(elbow);
  limb(elbow, 0.029, 0.021, 0.23, skin);

  const wrist = new THREE.Group();
  wrist.position.y = -0.235;
  wrist.rotation.order = 'ZYX';
  elbow.add(wrist);
  add(wrist, new RoundedBoxGeometry(0.072, 0.078, 0.028, 4, 0.013), skin, [0, -0.04, 0]);

  // Palm faces +z with fingers down, so the thumb sits on the outer side.
  const layout = [
    { x: side * 0.033, y: -0.022, len: 0.034, r: 0.0125, isThumb: true },
    { x: side * 0.027, y: -0.074, len: 0.036, r: 0.0095, isThumb: false },
    { x: side * 0.009, y: -0.077, len: 0.04, r: 0.0098, isThumb: false },
    { x: side * -0.009, y: -0.076, len: 0.037, r: 0.0093, isThumb: false },
    { x: side * -0.027, y: -0.072, len: 0.03, r: 0.0085, isThumb: false },
  ];
  const fingers = layout.map((cfg) => {
    const proximal = new THREE.Group();
    proximal.position.set(cfg.x, cfg.y, 0);
    if (cfg.isThumb) proximal.rotation.z = side * 0.7;
    limb(proximal, cfg.r, cfg.r * 0.9, cfg.len, skin);
    const distal = new THREE.Group();
    distal.position.y = -cfg.len;
    proximal.add(distal);
    limb(distal, cfg.r * 0.9, cfg.r * 0.75, cfg.len * 0.85, skin);
    wrist.add(proximal);
    return { proximal, distal, isThumb: cfg.isThumb };
  });

  return { shoulder, elbow, wrist, fingers };
}

export function buildCharacter(): Character {
  const skin = std(0xd9936a, 0.55);
  const polo = std(0x141f4a, 0.8);
  const denim = std(0x6f9bd1, 0.85);
  const seam = std(0x49729f, 0.85);
  const hair = std(0x221512, 0.6);
  const white = std(0xf4f5f8, 0.45);
  const iris = std(0x4a2a18, 0.2);
  const black = std(0x0d0806, 0.25);
  const lip = std(0xb35a55, 0.45);
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const root = new THREE.Group();

  // Sneakers and wide-leg jeans
  for (const side of [-1, 1]) {
    add(root, new RoundedBoxGeometry(0.13, 0.04, 0.23, 4, 0.02), white, [side * 0.092, 0.022, 0.035]);
    add(root, new RoundedBoxGeometry(0.122, 0.075, 0.2, 4, 0.034), white, [side * 0.092, 0.072, 0.028]);
    add(root, new THREE.CylinderGeometry(0.064, 0.092, 0.82, 28), denim, [side * 0.09, 0.485, 0]);
    add(root, new THREE.BoxGeometry(0.006, 0.8, 0.006), seam, [side * 0.168, 0.485, 0]);
    add(root, new RoundedBoxGeometry(0.02, 0.12, 0.085, 3, 0.008), denim, [side * 0.158, 0.55, 0]);
    add(root, new RoundedBoxGeometry(0.075, 0.08, 0.012, 3, 0.005), seam, [side * 0.066, 0.88, -0.108]);
  }
  lathe(root, [[0.02, 0.8], [0.12, 0.84], [0.165, 0.91], [0.155, 0.97], [0.12, 1.04]], denim, 0.7);
  lathe(root, [[0.124, 1.028], [0.121, 1.052]], seam, 0.72);

  // Polo shirt, collar, buttons and prints
  lathe(
    root,
    [[0.118, 1.045], [0.125, 1.1], [0.15, 1.2], [0.172, 1.27], [0.17, 1.32], [0.12, 1.365], [0.055, 1.385]],
    polo,
    0.68
  );
  for (const side of [-1, 1]) {
    const flap = add(root, new THREE.ConeGeometry(0.038, 0.075, 3), polo, [side * 0.035, 1.368, 0.075], [1, 1, 0.3]);
    flap.rotation.set(-0.35, 0, side * 2.45);
  }
  for (const y of [1.335, 1.3]) add(root, sphere(0.006), seam, [0, y, 0.119]);

  const chest = add(root, new THREE.PlaneGeometry(0.075, 0.075), logoMaterial(1), [0.075, 1.255, 0.126]);
  chest.rotation.y = 0.35;
  const back = add(root, new THREE.PlaneGeometry(0.19, 0.19), logoMaterial(1), [0, 1.23, -0.128]);
  back.rotation.y = Math.PI;

  add(root, new THREE.CylinderGeometry(0.04, 0.045, 0.11, 24), skin, [0, 1.415, 0]);

  // Head
  const head = new THREE.Group();
  head.position.y = 1.545;
  root.add(head);
  add(head, sphere(0.128), skin, [0, 0, 0], [0.95, 1.05, 0.95]);
  add(head, sphere(0.085), skin, [0, -0.047, 0.02], [0.95, 0.85, 0.92]); // soft jaw and chin
  for (const side of [-1, 1]) {
    add(head, sphere(0.024), skin, [side * 0.121, -0.008, 0], [0.5, 1, 0.8]);
    add(head, sphere(0.007), glint, [side * 0.131, -0.035, 0.004]); // earring
  }
  add(head, sphere(0.014), skin, [0, -0.026, 0.121], [0.9, 0.85, 1]);

  // Eyes: each group squashes vertically to blink or wink
  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Group();
    eye.position.set(side * 0.047, 0.008, 0.108);
    eye.rotation.y = side * 0.22;
    head.add(eye);
    add(eye, sphere(0.027), white, [0, 0, 0], [1, 0.92, 0.45]);
    add(eye, sphere(0.0175), iris, [0, 0, 0.008], [1, 1, 0.45]);
    add(eye, sphere(0.0095), black, [0, 0, 0.0145], [1, 1, 0.35]);
    add(eye, sphere(0.004), glint, [0.006, 0.007, 0.0175]);
    const lash = add(eye, new THREE.TorusGeometry(0.027, 0.0035, 8, 24, Math.PI * 0.8), black, [0, 0, 0.006]);
    lash.rotation.z = Math.PI * 0.1;
    lash.scale.y = 0.92;
    return eye;
  });

  const brows = [-1, 1].map((side) => {
    const brow = add(head, new THREE.TorusGeometry(0.035, 0.0042, 8, 20, Math.PI * 0.5), hair, [side * 0.049, 0.022, 0.119]);
    brow.rotation.z = Math.PI * 0.25;
    return brow;
  });

  const smile = add(head, new THREE.TorusGeometry(0.03, 0.0048, 10, 28, Math.PI * 0.7), lip, [0, -0.04, 0.114]);
  smile.rotation.z = Math.PI * 1.15;
  const frown = add(head, new THREE.TorusGeometry(0.026, 0.0045, 10, 28, Math.PI * 0.6), lip, [0, -0.09, 0.108]);
  frown.rotation.z = Math.PI * 0.2;
  const openMouth = add(head, sphere(0.018), black, [0, -0.062, 0.108], [0.85, 1, 0.45]);
  const grin = add(head, new THREE.CircleGeometry(0.027, 28, Math.PI, Math.PI), white, [0, -0.056, 0.117], [1, 0.62, 1]);

  // Hair: cap, back of head, centre-parted front locks and a wavy ponytail
  const cap = add(head, new THREE.SphereGeometry(0.139, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.43), hair, [0, 0.012, -0.008], [0.98, 1.06, 1]);
  cap.rotation.x = -0.32;
  add(head, new THREE.SphereGeometry(0.137, 36, 24, Math.PI, Math.PI, 0, Math.PI * 0.74), hair, [0, 0.008, -0.008], [0.99, 1.06, 1]);
  for (const s of [-1, 1]) {
    lock(head, [[s * 0.012, 0.135, 0.05], [s * 0.075, 0.105, 0.09], [s * 0.115, 0.045, 0.07], [s * 0.122, -0.02, 0.04]], 0.022, hair);
    lock(head, [[s * 0.115, 0.05, 0.065], [s * 0.132, -0.05, 0.055], [s * 0.114, -0.11, 0.065], [s * 0.126, -0.17, 0.05]], 0.009, hair);
  }
  add(head, new THREE.TorusGeometry(0.038, 0.012, 10, 24), polo, [0, 0.085, -0.135]).rotation.x = -0.7;
  lock(head, [[0, 0.095, -0.13], [0, 0.1, -0.2], [0.02, -0.01, -0.215], [-0.025, -0.11, -0.19], [0.022, -0.21, -0.18], [-0.005, -0.29, -0.165]], 0.058, hair);
  lock(head, [[-0.02, 0.085, -0.15], [-0.065, 0, -0.19], [-0.035, -0.11, -0.2], [-0.075, -0.22, -0.17]], 0.028, hair);
  lock(head, [[0.02, 0.085, -0.15], [0.07, -0.01, -0.185], [0.04, -0.12, -0.2], [0.072, -0.23, -0.165]], 0.028, hair);

  const rightArm = buildArm(root, -1, skin, polo);
  const leftArm = buildArm(root, 1, skin, polo);

  const setFace = (expression: Expression, blink: number, browLift: number) => {
    eyes.forEach((eye, i) => {
      const winking = expression === 'wink' && i === 1;
      const wide = expression === 'surprised' ? 1.15 : 1;
      const target = winking ? 0.12 : Math.max(0.1, wide * (1 - blink));
      eye.scale.y = THREE.MathUtils.lerp(eye.scale.y, target, 0.35);
    });
    brows.forEach((brow, i) => {
      const lift = browLift + (expression === 'surprised' ? 0.014 : 0);
      brow.position.y = THREE.MathUtils.lerp(brow.position.y, 0.022 + lift, 0.2);
      const tilt = expression === 'sad' ? (i === 0 ? 0.22 : -0.22) : 0;
      brow.rotation.z = THREE.MathUtils.lerp(brow.rotation.z, Math.PI * 0.25 + tilt, 0.2);
    });
    smile.visible = expression === 'neutral' || expression === 'wink';
    grin.visible = expression === 'happy';
    openMouth.visible = expression === 'surprised';
    frown.visible = expression === 'sad';
  };
  setFace('neutral', 0, 0);

  return { root, head, rightArm, leftArm, setFace };
}
