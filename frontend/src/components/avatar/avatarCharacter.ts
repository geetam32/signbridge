import * as THREE from 'three';

export interface ArticulatedFinger {
  base: THREE.Group;
  proximal: THREE.Group;
  middle: THREE.Group;
  distal: THREE.Group;
  isThumb: boolean;
  spreadSign: number;
}

export interface ArticulatedArm {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  fingers: ArticulatedFinger[];
}

export interface AvatarRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  ponytailGroup: THREE.Group;
  rightArm: ArticulatedArm;
  leftArm: ArticulatedArm;
  eyeLids: THREE.Group[];
  lowerLids: THREE.Mesh[];
  brows: THREE.Group[];
  cheekBlushes: THREE.Mesh[];
  smileMouthGroup: THREE.Group;
  openMouth: THREE.Mesh;
  frownMouthGroup: THREE.Group;
  neutralMouth: THREE.Mesh;
  dispose: () => void;
}

function createSignBridgeLogoTexture(withLabel: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);

    const grad = ctx.createLinearGradient(56, 30, 200, 175);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.5, '#6366f1');
    grad.addColorStop(1, '#a855f7');
    ctx.fillStyle = grad;

    const drawPill = (x: number, y: number, w: number, h: number, angle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h, w, h, w / 2);
      ctx.fill();
      ctx.restore();
    };

    drawPill(84, 118, 17, 52, -0.22);
    drawPill(107, 108, 18, 66, -0.08);
    drawPill(130, 104, 19, 72, 0.02);
    drawPill(153, 110, 18, 64, 0.14);
    drawPill(175, 138, 17, 46, 0.58);

    ctx.beginPath();
    ctx.roundRect(88, 106, 78, 62, 30);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(127, 144, 20, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    if (withLabel) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 28px Inter, Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SignBridge AI', 128, 212);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSkinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 110, 18, 128, 128, 142);
    grad.addColorStop(0, '#f0b392');
    grad.addColorStop(0.62, '#df9c79');
    grad.addColorStop(1, '#cc8460');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 360; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 228, 210, 0.04)' : 'rgba(175, 92, 62, 0.03)';
      ctx.beginPath();
      ctx.arc(x, y, 4 + (i % 5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIrisTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = 128;
    const cy = 128;
    const rad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 124);
    rad.addColorStop(0, '#2a1509');
    rad.addColorStop(0.32, '#5c341b');
    rad.addColorStop(0.68, '#774525');
    rad.addColorStop(0.92, '#3a1f0e');
    rad.addColorStop(1, '#1a0d06');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 124, 78, 0.28)' : 'rgba(42, 20, 8, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      ctx.lineTo(cx + Math.cos(a) * 114, cy + Math.sin(a) * 114);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHairTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1b110d';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(98, 58, 42, 0.3)' : 'rgba(10, 6, 5, 0.35)';
      ctx.fillRect(x, 0, 2, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDenimTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#4f76a9');
    grad.addColorStop(0.5, '#6c96cc');
    grad.addColorStop(1, '#4f76a9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 1800; i++) {
      const x = (i * 43) % 256;
      const y = (i * 79) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(12,26,56,0.065)';
      ctx.fillRect(x, y, 2, 5);
    }

    ctx.strokeStyle = 'rgba(218, 178, 118, 0.38)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(12, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function buildStylizedAvatar(scene: THREE.Scene): AvatarRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const skinTex = trackTex(createSkinTexture());
  const skinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: skinTex,
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.01,
      sheen: 0.38,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(0xffb49a),
      clearcoat: 0.06,
      clearcoatRoughness: 0.55,
    })
  );
  const palmInnerMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xebac8f,
      roughness: 0.48,
      sheen: 0.32,
      sheenColor: new THREE.Color(0xffc3ad),
    })
  );
  const nailMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf9dcd2,
      roughness: 0.16,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })
  );
  const creaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb06647,
      roughness: 0.6,
      transparent: true,
      opacity: 0.52,
    })
  );
  const blushMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe9786b,
      transparent: true,
      opacity: 0.24,
    })
  );
  const hairTex = trackTex(createHairTexture());
  const hairMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: hairTex,
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.05,
      sheen: 0.48,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0x5d3726),
    })
  );
  const poloMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x142447,
      roughness: 0.7,
      metalness: 0.03,
      sheen: 0.28,
      sheenRoughness: 0.78,
      sheenColor: new THREE.Color(0x3b5998),
    })
  );
  const poloCollarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c315e,
      roughness: 0.64,
    })
  );
  const buttonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.24,
      metalness: 0.25,
    })
  );
  const denimTex = trackTex(createDenimTexture());
  const denimMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: denimTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.03,
    })
  );
  const denimBeltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x456b9c,
      roughness: 0.74,
    })
  );
  const denimStitchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcba66e,
      roughness: 0.65,
    })
  );
  const sneakerMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.34,
      clearcoat: 0.24,
      clearcoatRoughness: 0.32,
    })
  );
  const sneakerSoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      roughness: 0.55,
    })
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.06,
    })
  );
  const irisTex = trackTex(createIrisTexture());
  const irisMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: irisTex,
      color: 0xffffff,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );
  const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x080709 }));
  const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const lashMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x130b09, roughness: 0.45 }));
  const lipMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc46b60,
      roughness: 0.3,
      clearcoat: 0.34,
      clearcoatRoughness: 0.26,
    })
  );
  const teethMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }));
  const innerMouthMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x481a19 }));

  // === HOLOGRAM 360 FLOOR PLATFORM ===
  const platformGroup = new THREE.Group();
  const shadowDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.36, 40)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x171313,
        roughness: 0.9,
        transparent: true,
        opacity: 0.78,
      })
    )
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.002;
  shadowDisc.receiveShadow = true;
  platformGroup.add(shadowDisc);

  const outerRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.39, 0.415, 72)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe54855,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    )
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.004;
  platformGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.28, 0.294, 72)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff5e9,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      })
    )
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.003;
  platformGroup.add(innerRing);
  scene.add(platformGroup);

  const root = new THREE.Group();
  scene.add(root);

  // === LOWER BODY: White Chunky Sneakers + High-Waisted Wide-Leg Jeans ===
  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.088, 0, 0);

    const sole = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.044, 0.095, 8, 16)),
      sneakerSoleMat
    );
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.02, 1.0, 0.34);
    sole.position.set(0, 0.016, 0.025);
    leg.add(sole);

    const shoeUpper = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.041, 0.088, 10, 16)),
      sneakerMat
    );
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(0.96, 1.0, 0.72);
    shoeUpper.position.set(0, 0.044, 0.026);
    leg.add(shoeUpper);

    const ankleCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.046, 18)),
      sneakerMat
    );
    ankleCollar.position.set(0, 0.062, -0.006);
    leg.add(ankleCollar);

    // Wide-straight flared denim trouser leg matching reference
    const lowerLeg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.068, 0.084, 0.44, 24)),
      denimMat
    );
    lowerLeg.position.y = 0.285;
    leg.add(lowerLeg);

    const upperLeg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.068, 0.42, 24)),
      denimMat
    );
    upperLeg.position.y = 0.685;
    leg.add(upperLeg);

    // Outer thigh cargo pocket detail matching side/45° views
    const cargoPocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.115, 0.072)),
      denimBeltMat
    );
    cargoPocket.position.set(side * 0.072, 0.61, 0.006);
    leg.add(cargoPocket);

    const cargoFlap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.019, 0.026, 0.074)),
      denimMat
    );
    cargoFlap.position.set(side * 0.073, 0.662, 0.006);
    leg.add(cargoFlap);

    root.add(leg);
  };
  buildLeg(-1);
  buildLeg(1);

  const hips = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.132, 0.156, 0.19, 28)),
    denimMat
  );
  hips.position.y = 0.91;
  hips.scale.set(1.04, 1, 0.72);
  root.add(hips);

  const waistband = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.133, 0.135, 0.044, 28)),
    denimBeltMat
  );
  waistband.position.y = 1.015;
  waistband.scale.set(1.04, 1, 0.73);
  root.add(waistband);

  // Belt loops
  [-0.076, -0.028, 0.028, 0.076].forEach((lx) => {
    const loop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.01, 0.042, 0.01)),
      denimMat
    );
    loop.position.set(lx, 1.015, 0.097);
    root.add(loop);
  });

  // Front fly stitch + Back denim pockets (visible in Front and Back views!)
  const flyLine = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.004, 0.11, 0.006)),
    denimStitchMat
  );
  flyLine.position.set(0, 0.94, 0.104);
  root.add(flyLine);

  [-1, 1].forEach((side) => {
    const backPocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.068, 0.078, 0.01)),
      denimBeltMat
    );
    backPocket.position.set(side * 0.062, 0.92, -0.105);
    backPocket.rotation.y = side * -0.18;
    root.add(backPocket);
  });

  const jeanButton = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 14)),
    buttonMat
  );
  jeanButton.rotation.x = Math.PI / 2;
  jeanButton.position.set(0, 1.015, 0.101);
  root.add(jeanButton);

  // === UPPER BODY: Tailored Navy Polo Shirt ===
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.02;
  root.add(torsoGroup);

  const waistShirt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.128, 0.16, 28)),
    poloMat
  );
  waistShirt.position.y = 0.08;
  waistShirt.scale.set(1.04, 1, 0.72);
  torsoGroup.add(waistShirt);

  const chestShirt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.162, 0.14, 0.22, 28)),
    poloMat
  );
  chestShirt.position.y = 0.24;
  chestShirt.scale.set(1.1, 1, 0.74);
  torsoGroup.add(chestShirt);

  const shoulderYoke = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.064, 0.23, 12, 18)),
    poloMat
  );
  shoulderYoke.rotation.z = Math.PI / 2;
  shoulderYoke.scale.set(1, 1, 0.84);
  shoulderYoke.position.y = 0.315;
  torsoGroup.add(shoulderYoke);

  const collarRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.064, 0.015, 12, 28)),
    poloCollarMat
  );
  collarRing.rotation.x = Math.PI / 2 + 0.2;
  collarRing.position.set(0, 0.368, 0.004);
  torsoGroup.add(collarRing);

  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.034, 0.014)),
      poloCollarMat
    );
    flap.position.set(side * 0.03, 0.348, 0.086);
    flap.rotation.z = side * -0.45;
    flap.rotation.y = side * 0.28;
    flap.rotation.x = -0.35;
    torsoGroup.add(flap);
  });

  const placket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.024, 0.095, 0.012)),
    poloCollarMat
  );
  placket.position.set(0, 0.305, 0.114);
  placket.rotation.x = -0.1;
  torsoGroup.add(placket);

  [0.325, 0.285].forEach((by) => {
    const btn = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 14)),
      buttonMat
    );
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 0.121);
    torsoGroup.add(btn);
  });

  const chestLogoTex = trackTex(createSignBridgeLogoTexture(true));
  const chestBadge = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.062, 0.062)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: chestLogoTex,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  chestBadge.position.set(0.08, 0.258, 0.125);
  chestBadge.rotation.y = 0.24;
  torsoGroup.add(chestBadge);

  const backLogoTex = trackTex(createSignBridgeLogoTexture(true));
  const backBadge = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.132, 0.132)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: backLogoTex,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  backBadge.position.set(0, 0.25, -0.126);
  backBadge.rotation.y = Math.PI;
  torsoGroup.add(backBadge);

  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.044, 0.05, 0.105, 24)),
    skinMat
  );
  neck.position.y = 0.402;
  torsoGroup.add(neck);

  // === HEAD GROUP: Pixar-Inspired Sculpted Face & Expressions ===
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.55;
  torsoGroup.add(headGroup);

  const cranium = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.136, 36, 36)),
    skinMat
  );
  cranium.scale.set(0.96, 1.04, 0.96);
  cranium.position.y = 0.016;
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.106, 28, 28)),
    skinMat
  );
  jaw.scale.set(0.87, 0.92, 0.88);
  jaw.position.set(0, -0.032, 0.016);
  headGroup.add(jaw);

  const cheekBlushes: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const cheekbone = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.036, 18, 18)),
      skinMat
    );
    cheekbone.scale.set(1.1, 0.85, 0.72);
    cheekbone.position.set(side * 0.062, -0.015, 0.095);
    headGroup.add(cheekbone);

    const blush = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.026, 20)),
      blushMat
    );
    blush.position.set(side * 0.067, -0.015, 0.119);
    blush.rotation.y = side * 0.44;
    headGroup.add(blush);
    cheekBlushes.push(blush);
  });

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.024, 16, 16)),
      skinMat
    );
    ear.scale.set(0.42, 0.86, 0.58);
    ear.position.set(side * 0.129, 0.0, -0.005);
    headGroup.add(ear);
  });

  const eyeLids: THREE.Group[] = [];
  const lowerLids: THREE.Mesh[] = [];
  const brows: THREE.Group[] = [];

  [-1, 1].forEach((side) => {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * 0.047, 0.022, 0.112);
    eyeSocket.rotation.y = side * 0.14;
    headGroup.add(eyeSocket);

    const sclera = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.026, 24, 24)),
      eyeWhiteMat
    );
    sclera.scale.set(1.08, 0.94, 0.48);
    eyeSocket.add(sclera);

    const iris = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0168, 24, 24)),
      irisMat
    );
    iris.scale.set(1, 1.04, 0.46);
    iris.position.z = 0.0078;
    eyeSocket.add(iris);

    const pupil = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0085, 16, 16)),
      pupilMat
    );
    pupil.scale.set(1, 1, 0.45);
    pupil.position.z = 0.0128;
    eyeSocket.add(pupil);

    const catch1 = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0042, 12, 12)),
      catchlightMat
    );
    catch1.position.set(0.0055, 0.006, 0.0162);
    eyeSocket.add(catch1);

    const catch2 = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.002, 10, 10)),
      catchlightMat
    );
    catch2.position.set(-0.0045, -0.0045, 0.0162);
    eyeSocket.add(catch2);

    const lash = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.0255, 0.0036, 10, 22, Math.PI * 0.95)),
      lashMat
    );
    lash.rotation.z = 0.08;
    lash.position.set(0, 0.0025, 0.0082);
    eyeSocket.add(lash);

    const eyelidGroup = new THREE.Group();
    eyelidGroup.position.set(0, 0.023, 0.003);
    const lidMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0275, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      skinMat
    );
    lidMesh.scale.set(1.1, 0.96, 0.56);
    lidMesh.position.y = -0.023;
    eyelidGroup.add(lidMesh);
    eyelidGroup.scale.y = 0.08;
    eyeSocket.add(eyelidGroup);
    eyeLids.push(eyelidGroup);

    const lowerLid = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.024, 0.0032, 8, 18, Math.PI * 0.72)),
      skinMat
    );
    lowerLid.rotation.z = Math.PI * 1.14;
    lowerLid.position.set(0, -0.014, 0.008);
    eyeSocket.add(lowerLid);
    lowerLids.push(lowerLid);

    const browGroup = new THREE.Group();
    browGroup.position.set(side * 0.047, 0.058, 0.123);
    browGroup.rotation.y = side * 0.14;
    const browMesh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.026, 0.0045, 10, 20, Math.PI * 0.76)),
      hairMat
    );
    browMesh.rotation.z = Math.PI * 0.12;
    browMesh.position.y = -0.015;
    browGroup.add(browMesh);
    headGroup.add(browGroup);
    brows.push(browGroup);
  });

  const noseTip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.0135, 16, 16)),
    skinMat
  );
  noseTip.scale.set(0.95, 0.84, 1.15);
  noseTip.position.set(0, -0.008, 0.132);
  headGroup.add(noseTip);

  const noseBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.0068, 0.02, 8, 12)),
    skinMat
  );
  noseBridge.position.set(0, 0.008, 0.126);
  noseBridge.rotation.x = 0.25;
  headGroup.add(noseBridge);

  const smileMouthGroup = new THREE.Group();
  smileMouthGroup.position.set(0, -0.047, 0.114);
  const smileUpperLip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.023, 0.0038, 10, 22, Math.PI * 0.82)),
    lipMat
  );
  smileUpperLip.rotation.z = Math.PI * 1.09;
  smileUpperLip.position.y = 0.003;
  smileMouthGroup.add(smileUpperLip);

  const smileTeeth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.028, 0.007, 0.008)),
    teethMat
  );
  smileTeeth.position.set(0, -0.004, -0.002);
  smileMouthGroup.add(smileTeeth);

  const smileLowerLip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.024, 0.0045, 10, 22, Math.PI * 0.86)),
    lipMat
  );
  smileLowerLip.rotation.z = Math.PI * 1.07;
  smileLowerLip.position.y = -0.003;
  smileMouthGroup.add(smileLowerLip);
  headGroup.add(smileMouthGroup);

  const openMouth = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.0145, 0.0045, 12, 22)),
    lipMat
  );
  openMouth.position.set(0, -0.056, 0.116);
  openMouth.scale.set(0.95, 1.18, 0.72);
  openMouth.visible = false;
  const mouthCavity = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.012, 16)),
    innerMouthMat
  );
  mouthCavity.position.z = -0.001;
  openMouth.add(mouthCavity);
  headGroup.add(openMouth);

  const frownMouthGroup = new THREE.Group();
  frownMouthGroup.position.set(0, -0.062, 0.114);
  frownMouthGroup.visible = false;
  const frownLip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.02, 0.0042, 10, 20, Math.PI * 0.78)),
    lipMat
  );
  frownLip.rotation.z = Math.PI * 0.11;
  frownMouthGroup.add(frownLip);
  headGroup.add(frownMouthGroup);

  const neutralMouth = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.0038, 0.028, 8, 12)),
    lipMat
  );
  neutralMouth.rotation.z = Math.PI / 2;
  neutralMouth.position.set(0, -0.053, 0.116);
  neutralMouth.visible = false;
  headGroup.add(neutralMouth);

  // === HAIR + PARTED BANGS + LUSH WAVY HIGH PONYTAIL ===
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.144, 32, 28, 0, Math.PI * 2, 0, Math.PI * 0.64)),
    hairMat
  );
  hairCap.position.set(0, 0.022, -0.012);
  hairCap.scale.set(0.98, 1.04, 1.02);
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  const backHair = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.14, 28, 28, Math.PI * 0.62, Math.PI * 0.76, 0.22, Math.PI * 0.76)),
    hairMat
  );
  backHair.position.set(0, 0.008, -0.014);
  headGroup.add(backHair);

  [-1, 1].forEach((side) => {
    const bangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.006, 0.135, 0.068),
      new THREE.Vector3(side * 0.065, 0.108, 0.109),
      new THREE.Vector3(side * 0.118, 0.056, 0.078),
      new THREE.Vector3(side * 0.128, -0.015, 0.012),
    ]);
    const bang = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(bangCurve, 20, 0.027, 12, false)),
      hairMat
    );
    bang.scale.set(1, 0.85, 0.9);
    headGroup.add(bang);
  });

  const ponytailGroup = new THREE.Group();
  ponytailGroup.position.set(0, 0.078, -0.13);
  headGroup.add(ponytailGroup);

  const scrunchie = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.027, 0.0085, 10, 20)),
    poloMat
  );
  scrunchie.rotation.x = Math.PI * 0.32;
  ponytailGroup.add(scrunchie);

  const strandOffsets: Array<[number, number, number]> = [
    [0, 0, 0.032],
    [-0.025, -0.01, 0.025],
    [0.025, -0.01, 0.025],
    [-0.012, -0.026, 0.022],
    [0.012, -0.026, 0.022],
  ];
  strandOffsets.forEach(([ox, oz, radius], idx) => {
    const waveSign = idx % 2 === 0 ? 1 : -1;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(ox * 0.8, -0.055, -0.058 + oz),
      new THREE.Vector3(ox + waveSign * 0.024, -0.145, -0.092 + oz),
      new THREE.Vector3(ox - waveSign * 0.018, -0.24, -0.062 + oz),
      new THREE.Vector3(ox * 0.9, -0.33, -0.085 + oz),
    ]);
    const strand = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 24, radius, 12, false)),
      hairMat
    );
    ponytailGroup.add(strand);

    const tip = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(radius * 0.72, 10, 10)),
      hairMat
    );
    tip.position.set(ox * 0.9, -0.335, -0.085 + oz);
    ponytailGroup.add(tip);
  });

  // === ARTICULATED ARMS & ANATOMICALLY ACCURATE HANDS ===
  // Coordinate convention in wrist-local space:
  //   Fingers extend downward (-Y)
  //   rotation.x < 0 (curl > 0) curls fingers toward +Z -> therefore:
  //     +Z = PALM (inside face of hand, thumb pads, palm creases)
  //     -Z = DORSAL / BACK OF HAND (fingernails, knuckle ridge)
  const buildArm = (side: -1 | 1): ArticulatedArm => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.192, 0.315, 0);

    const sleeveCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.05, 18, 18)),
      poloMat
    );
    shoulder.add(sleeveCap);

    const sleeveBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.047, 0.044, 0.118, 18)),
      poloMat
    );
    sleeveBody.position.y = -0.058;
    shoulder.add(sleeveBody);

    const sleeveCuff = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.044, 0.0048, 8, 20)),
      poloCollarMat
    );
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.116;
    shoulder.add(sleeveCuff);

    const upperArm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.037, 0.032, 0.145, 18)),
      skinMat
    );
    upperArm.position.y = -0.174;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.248;
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.031, 16, 16)),
      skinMat
    );
    elbow.add(elbowCap);

    const forearm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.024, 0.22, 18)),
      skinMat
    );
    forearm.position.y = -0.11;
    elbow.add(forearm);

    const wrist = new THREE.Group();
    wrist.position.y = -0.224;
    elbow.add(wrist);

    const wristJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0235, 14, 14)),
      skinMat
    );
    wrist.add(wristJoint);

    // Sculpted Palm (slightly scaled up +10% for ultra-clear finger & palm readability during signs)
    const palmCore = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.045, 22, 20)),
      skinMat
    );
    palmCore.scale.set(0.86, 1.0, 0.34);
    palmCore.position.set(0, -0.043, 0);
    wrist.add(palmCore);

    // Palm-side cushion & creases on +Z (side fingers curl INTO!)
    const palmCenterPad = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.029, 16, 14)),
      palmInnerMat
    );
    palmCenterPad.scale.set(0.92, 1.06, 0.34);
    palmCenterPad.position.set(0, -0.046, 0.006);
    wrist.add(palmCenterPad);

    const thenarCushion = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.0155, 0.03, 8, 12)),
      palmInnerMat
    );
    thenarCushion.position.set(side * 0.022, -0.034, 0.006);
    thenarCushion.rotation.z = side * -0.38;
    wrist.add(thenarCushion);

    const palmCrease = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.023, 0.0014, 6, 16, Math.PI * 0.72)),
      creaseMat
    );
    palmCrease.position.set(side * -0.004, -0.05, 0.0145);
    palmCrease.rotation.z = Math.PI * 0.14;
    wrist.add(palmCrease);

    const palmThumbPad = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.012, 0.054, 8, 12)),
      skinMat
    );
    palmThumbPad.position.set(side * 0.034, -0.042, 0);
    wrist.add(palmThumbPad);

    const palmPinkyPad = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.011, 0.054, 8, 12)),
      skinMat
    );
    palmPinkyPad.position.set(side * -0.033, -0.042, 0);
    wrist.add(palmPinkyPad);

    // Smooth capsule 3-phalanx fingers + knuckles + palm-side joint creases + dorsal (-Z) fingernails
    const fingerSpecs = [
      { x: side * 0.037, y: -0.034, p1: 0.027, p2: 0.023, p3: 0.018, r: 0.0096, isThumb: true, spread: 1.5 },
      { x: side * 0.026, y: -0.08, p1: 0.031, p2: 0.023, p3: 0.018, r: 0.0084, isThumb: false, spread: 1.0 },
      { x: side * 0.0085, y: -0.083, p1: 0.034, p2: 0.025, p3: 0.019, r: 0.0086, isThumb: false, spread: 0.25 },
      { x: side * -0.0095, y: -0.081, p1: 0.031, p2: 0.023, p3: 0.018, r: 0.008, isThumb: false, spread: -0.45 },
      { x: side * -0.027, y: -0.075, p1: 0.025, p2: 0.019, p3: 0.016, r: 0.0072, isThumb: false, spread: -1.1 },
    ];

    const fingers: ArticulatedFinger[] = [];
    for (const spec of fingerSpecs) {
      const base = new THREE.Group();
      base.position.set(spec.x, spec.y, spec.isThumb ? 0.006 : 0);

      const knuckle = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(spec.r * 1.05, 12, 12)),
        skinMat
      );
      base.add(knuckle);

      const proximal = new THREE.Group();
      base.add(proximal);

      const seg1 = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(spec.r * 0.94, spec.p1 * 0.72, 8, 14)),
        skinMat
      );
      seg1.position.y = -spec.p1 / 2;
      proximal.add(seg1);

      const j1 = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(spec.r * 0.92, 10, 10)),
        skinMat
      );
      j1.position.y = -spec.p1;
      proximal.add(j1);

      const crease1 = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(spec.r * 0.92, 0.0009, 6, 14)),
        creaseMat
      );
      crease1.rotation.x = Math.PI / 2;
      crease1.position.y = -spec.p1;
      proximal.add(crease1);

      const middle = new THREE.Group();
      middle.position.y = -spec.p1;
      proximal.add(middle);

      const seg2 = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(spec.r * 0.86, spec.p2 * 0.7, 8, 14)),
        skinMat
      );
      seg2.position.y = -spec.p2 / 2;
      middle.add(seg2);

      const j2 = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(spec.r * 0.84, 10, 10)),
        skinMat
      );
      j2.position.y = -spec.p2;
      middle.add(j2);

      const crease2 = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(spec.r * 0.84, 0.0008, 6, 14)),
        creaseMat
      );
      crease2.rotation.x = Math.PI / 2;
      crease2.position.y = -spec.p2;
      middle.add(crease2);

      const distal = new THREE.Group();
      distal.position.y = -spec.p2;
      middle.add(distal);

      const seg3 = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(spec.r * 0.74, spec.p3 * 0.62, 8, 14)),
        skinMat
      );
      seg3.position.y = -spec.p3 / 2;
      distal.add(seg3);

      const tip = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(spec.r * 0.72, 12, 12)),
        skinMat
      );
      tip.position.y = -spec.p3;
      distal.add(tip);

      // Glossy dorsal fingernail on -Z (back of finger) so fingers curl INTO +Z palm naturally!
      const nail = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(spec.r * 0.62, 12, 10)),
        nailMat
      );
      nail.scale.set(0.95, 1.35, 0.35);
      nail.position.set(0, -spec.p3 * 0.66, -spec.r * 0.62);
      distal.add(nail);

      wrist.add(base);
      fingers.push({
        base,
        proximal,
        middle,
        distal,
        isThumb: spec.isThumb,
        spreadSign: side * spec.spread,
      });
    }

    torsoGroup.add(shoulder);
    return { shoulder, elbow, wrist, fingers };
  };

  const rightArm = buildArm(-1);
  const leftArm = buildArm(1);

  enableShadows(root);

  return {
    root,
    torsoGroup,
    headGroup,
    ponytailGroup,
    rightArm,
    leftArm,
    eyeLids,
    lowerLids,
    brows,
    cheekBlushes,
    smileMouthGroup,
    openMouth,
    frownMouthGroup,
    neutralMouth,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
