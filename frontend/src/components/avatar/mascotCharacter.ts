import * as THREE from 'three';
import type { ArticulatedArm, ArticulatedFinger } from './avatarCharacter';

export interface MascotRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  rightArm: ArticulatedArm;
  leftArm: ArticulatedArm;
  eyeLids: THREE.Group[];
  lowerLids: THREE.Mesh[];
  brows: THREE.Group[];
  cheekBlushes: THREE.Mesh[];
  smileMouthGroup: THREE.Group;
  thinkingMouth: THREE.Mesh;
  attentiveMouth: THREE.Mesh;
  headphoneGlowRings: THREE.Mesh[];
  glassesLed: THREE.Mesh;
  platformOuterRing: THREE.Mesh;
  dispose: () => void;
}

function createSbChestBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);

    // Dark shield circle with crimson glowing ring
    ctx.fillStyle = '#171313';
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.fill();

    const ringGrad = ctx.createLinearGradient(20, 20, 236, 236);
    ringGrad.addColorStop(0, '#E54855');
    ringGrad.addColorStop(1, '#A71930');
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(128, 128, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFF5E9';
    ctx.font = '800 96px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SB', 128, 134);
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
    grad.addColorStop(0, '#f3bfa1');
    grad.addColorStop(0.65, '#e3a582');
    grad.addColorStop(1, '#cf8c68');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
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
    rad.addColorStop(0.35, '#593119');
    rad.addColorStop(0.7, '#754122');
    rad.addColorStop(0.92, '#3a1f0e');
    rad.addColorStop(1, '#1a0d06');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(204, 136, 86, 0.28)' : 'rgba(42, 20, 8, 0.34)';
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

function createBlackHairTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#121012';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(72, 62, 66, 0.26)' : 'rgba(6, 5, 6, 0.38)';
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

/**
 * Builds the fully rigged SignBridge AI Mascot:
 * friendly young AI assistant with expressive eyes, stylish black hair,
 * smart glasses, black hoodie with crimson-red accents & SB logo, headphones,
 * and crisp 3-phalanx articulated hands.
 */
export function buildSignBridgeMascot(scene: THREE.Scene): MascotRig {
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
      sheen: 0.36,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xffb49a),
      clearcoat: 0.06,
    })
  );
  const palmInnerMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xedb496,
      roughness: 0.48,
      sheen: 0.3,
      sheenColor: new THREE.Color(0xffc8b3),
    })
  );
  const nailMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf9ded4,
      roughness: 0.16,
      clearcoat: 0.72,
    })
  );
  const creaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb26a4b,
      roughness: 0.6,
      transparent: true,
      opacity: 0.5,
    })
  );
  const blushMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe54855,
      transparent: true,
      opacity: 0.2,
    })
  );
  const hairTex = trackTex(createBlackHairTexture());
  const hairMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: hairTex,
      color: 0xffffff,
      roughness: 0.38,
      metalness: 0.08,
      sheen: 0.45,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0x52484a),
    })
  );
  const hoodieMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x181517,
      roughness: 0.74,
      metalness: 0.04,
      sheen: 0.28,
      sheenRoughness: 0.78,
      sheenColor: new THREE.Color(0x3a1017),
    })
  );
  const hoodieAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa71930,
      roughness: 0.48,
      metalness: 0.08,
      emissive: new THREE.Color(0x3a1017),
      emissiveIntensity: 0.35,
    })
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x201a1c,
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  const sneakerDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b1618,
      roughness: 0.5,
    })
  );
  const warmSoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e9,
      roughness: 0.42,
    })
  );
  const glassesFrameMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b1719,
      roughness: 0.22,
      metalness: 0.55,
      clearcoat: 0.8,
    })
  );
  const glassesLensMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff5e9,
      transparent: true,
      opacity: 0.16,
      roughness: 0.05,
      clearcoat: 1.0,
    })
  );
  const headphoneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x221b1d,
      roughness: 0.34,
      metalness: 0.35,
      clearcoat: 0.45,
    })
  );
  const glowRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe54855,
    })
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      clearcoat: 0.88,
    })
  );
  const irisTex = trackTex(createIrisTexture());
  const irisMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: irisTex,
      color: 0xffffff,
      roughness: 0.12,
      clearcoat: 1.0,
    })
  );
  const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x080709 }));
  const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const lashMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x110c0c, roughness: 0.45 }));
  const lipMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc26960,
      roughness: 0.32,
      clearcoat: 0.32,
    })
  );
  const teethMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff5e9, roughness: 0.2 }));

  // === FLOOR PLATFORM RING ===
  const platformGroup = new THREE.Group();
  const shadowDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.36, 40)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0f0b0b,
        transparent: true,
        opacity: 0.65,
      })
    )
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.002;
  platformGroup.add(shadowDisc);

  const platformOuterRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.38, 0.41, 72)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe54855,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.82,
      })
    )
  );
  platformOuterRing.rotation.x = -Math.PI / 2;
  platformOuterRing.position.y = 0.004;
  platformGroup.add(platformOuterRing);
  scene.add(platformGroup);

  const root = new THREE.Group();
  scene.add(root);

  // === LOWER BODY: Sneakers with Crimson Trim + Dark Tapered Joggers ===
  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.088, 0, 0);

    const sole = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.044, 0.095, 8, 16)),
      warmSoleMat
    );
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.02, 1.0, 0.34);
    sole.position.set(0, 0.016, 0.025);
    leg.add(sole);

    const shoeUpper = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.041, 0.086, 10, 16)),
      sneakerDarkMat
    );
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(0.96, 1.0, 0.72);
    shoeUpper.position.set(0, 0.044, 0.025);
    leg.add(shoeUpper);

    const crimsonHeel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.041, 0.044, 0.022, 18)),
      hoodieAccentMat
    );
    crimsonHeel.position.set(0, 0.056, -0.005);
    leg.add(crimsonHeel);

    const lowerLeg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.064, 0.054, 0.44, 22)),
      pantsMat
    );
    lowerLeg.position.y = 0.285;
    leg.add(lowerLeg);

    const upperLeg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.078, 0.065, 0.42, 22)),
      pantsMat
    );
    upperLeg.position.y = 0.685;
    leg.add(upperLeg);

    root.add(leg);
  };
  buildLeg(-1);
  buildLeg(1);

  const hips = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.136, 0.148, 0.19, 26)),
    pantsMat
  );
  hips.position.y = 0.91;
  hips.scale.set(1.04, 1, 0.74);
  root.add(hips);

  // === UPPER BODY: Black Hoodie with Crimson-Red Accents + SB Badge ===
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.01;
  root.add(torsoGroup);

  const hoodieHem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.144, 0.146, 0.045, 26)),
    hoodieAccentMat
  );
  hoodieHem.position.y = 0.02;
  hoodieHem.scale.set(1.06, 1, 0.76);
  torsoGroup.add(hoodieHem);

  const waistHoodie = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.156, 0.144, 0.16, 26)),
    hoodieMat
  );
  waistHoodie.position.y = 0.1;
  waistHoodie.scale.set(1.06, 1, 0.76);
  torsoGroup.add(waistHoodie);

  const chestHoodie = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.172, 0.156, 0.22, 26)),
    hoodieMat
  );
  chestHoodie.position.y = 0.255;
  chestHoodie.scale.set(1.1, 1, 0.78);
  torsoGroup.add(chestHoodie);

  const shoulderYoke = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.066, 0.245, 12, 18)),
    hoodieMat
  );
  shoulderYoke.rotation.z = Math.PI / 2;
  shoulderYoke.scale.set(1, 1, 0.86);
  shoulderYoke.position.y = 0.325;
  torsoGroup.add(shoulderYoke);

  // Hoodie Collar / Hood Roll + Crimson Inner Trim & Drawstrings
  const hoodCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.082, 0.026, 12, 28)),
    hoodieMat
  );
  hoodCollar.rotation.x = Math.PI / 2 + 0.18;
  hoodCollar.position.set(0, 0.372, -0.008);
  torsoGroup.add(hoodCollar);

  const hoodCrimsonTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.074, 0.007, 10, 26)),
    hoodieAccentMat
  );
  hoodCrimsonTrim.rotation.x = Math.PI / 2 + 0.18;
  hoodCrimsonTrim.position.set(0, 0.374, 0.002);
  torsoGroup.add(hoodCrimsonTrim);

  [-0.028, 0.028].forEach((dx) => {
    const stringMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.11, 10)),
      hoodieAccentMat
    );
    stringMesh.position.set(dx, 0.29, 0.13);
    stringMesh.rotation.x = -0.14;
    torsoGroup.add(stringMesh);

    const aglet = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0055, 8, 8)),
      warmSoleMat
    );
    aglet.position.set(dx, 0.235, 0.138);
    torsoGroup.add(aglet);
  });

  // Kangaroo front pocket with crimson trim
  const pocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.17, 0.095, 0.022)),
    hoodieMat
  );
  pocket.position.set(0, 0.1, 0.114);
  torsoGroup.add(pocket);

  // Glowing SB Logo on left chest (viewer's right)
  const sbTex = trackTex(createSbChestBadgeTexture());
  const sbBadge = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.038, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: sbTex,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  sbBadge.position.set(0.084, 0.27, 0.136);
  sbBadge.rotation.y = 0.24;
  torsoGroup.add(sbBadge);

  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.051, 0.1, 24)),
    skinMat
  );
  neck.position.y = 0.412;
  torsoGroup.add(neck);

  // === HEAD GROUP: Friendly Pixar-Style Young AI Assistant ===
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.56;
  torsoGroup.add(headGroup);

  const cranium = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.135, 36, 36)),
    skinMat
  );
  cranium.scale.set(0.96, 1.04, 0.96);
  cranium.position.y = 0.015;
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.105, 28, 28)),
    skinMat
  );
  jaw.scale.set(0.87, 0.92, 0.88);
  jaw.position.set(0, -0.032, 0.016);
  headGroup.add(jaw);

  const cheekBlushes: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const blush = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.025, 18)),
      blushMat
    );
    blush.position.set(side * 0.066, -0.015, 0.118);
    blush.rotation.y = side * 0.44;
    headGroup.add(blush);
    cheekBlushes.push(blush);
  });

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.023, 14, 14)),
      skinMat
    );
    ear.scale.set(0.42, 0.84, 0.58);
    ear.position.set(side * 0.128, 0.0, -0.005);
    headGroup.add(ear);
  });

  // Expressive Eyes & Brows
  const eyeLids: THREE.Group[] = [];
  const lowerLids: THREE.Mesh[] = [];
  const brows: THREE.Group[] = [];

  [-1, 1].forEach((side) => {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * 0.046, 0.022, 0.111);
    eyeSocket.rotation.y = side * 0.14;
    headGroup.add(eyeSocket);

    const sclera = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0255, 24, 24)),
      eyeWhiteMat
    );
    sclera.scale.set(1.08, 0.94, 0.48);
    eyeSocket.add(sclera);

    const iris = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0165, 24, 24)),
      irisMat
    );
    iris.scale.set(1, 1.04, 0.46);
    iris.position.z = 0.0078;
    eyeSocket.add(iris);

    const pupil = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0084, 16, 16)),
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
      trackGeo(new THREE.TorusGeometry(0.025, 0.0034, 10, 22, Math.PI * 0.95)),
      lashMat
    );
    lash.rotation.z = 0.08;
    lash.position.set(0, 0.0025, 0.0082);
    eyeSocket.add(lash);

    const eyelidGroup = new THREE.Group();
    eyelidGroup.position.set(0, 0.023, 0.003);
    const lidMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.027, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      skinMat
    );
    lidMesh.scale.set(1.1, 0.96, 0.56);
    lidMesh.position.y = -0.023;
    eyelidGroup.add(lidMesh);
    eyelidGroup.scale.y = 0.08;
    eyeSocket.add(eyelidGroup);
    eyeLids.push(eyelidGroup);

    const lowerLid = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.0235, 0.003, 8, 18, Math.PI * 0.72)),
      skinMat
    );
    lowerLid.rotation.z = Math.PI * 1.14;
    lowerLid.position.set(0, -0.014, 0.008);
    eyeSocket.add(lowerLid);
    lowerLids.push(lowerLid);

    const browGroup = new THREE.Group();
    browGroup.position.set(side * 0.046, 0.058, 0.123);
    browGroup.rotation.y = side * 0.14;
    const browMesh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.025, 0.0044, 10, 20, Math.PI * 0.76)),
      hairMat
    );
    browMesh.rotation.z = Math.PI * 0.12;
    browMesh.position.y = -0.015;
    browGroup.add(browMesh);
    headGroup.add(browGroup);
    brows.push(browGroup);
  });

  // === SMART GLASSES ===
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, 0.022, 0.136);
  headGroup.add(glassesGroup);

  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.031, 0.0036, 10, 28)),
      glassesFrameMat
    );
    rim.scale.set(1.12, 0.92, 1);
    rim.position.set(side * 0.046, 0, -0.002 * Math.abs(side));
    rim.rotation.y = side * 0.12;
    glassesGroup.add(rim);

    const lens = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.029, 24)),
      glassesLensMat
    );
    lens.scale.set(1.1, 0.9, 1);
    lens.position.set(side * 0.046, 0, -0.002);
    lens.rotation.y = side * 0.12;
    glassesGroup.add(lens);

    const templeArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.004, 0.0045, 0.12)),
      glassesFrameMat
    );
    templeArm.position.set(side * 0.082, 0.002, -0.064);
    templeArm.rotation.y = side * -0.15;
    glassesGroup.add(templeArm);
  });

  const glassesBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.028, 0.0045, 0.005)),
    glassesFrameMat
  );
  glassesBridge.position.set(0, 0.006, 0.002);
  glassesGroup.add(glassesBridge);

  // Smart-glasses glowing crimson temple LED
  const glassesLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.0045, 10, 10)),
    glowRingMat
  );
  glassesLed.position.set(-0.086, 0.004, -0.015);
  glassesGroup.add(glassesLed);

  // Sculpted Nose
  const noseTip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.013, 16, 16)),
    skinMat
  );
  noseTip.scale.set(0.95, 0.84, 1.15);
  noseTip.position.set(0, -0.008, 0.131);
  headGroup.add(noseTip);

  // Expressive Mouths
  const smileMouthGroup = new THREE.Group();
  smileMouthGroup.position.set(0, -0.048, 0.114);
  const smileUpper = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.022, 0.0036, 10, 22, Math.PI * 0.82)),
    lipMat
  );
  smileUpper.rotation.z = Math.PI * 1.09;
  smileUpper.position.y = 0.003;
  smileMouthGroup.add(smileUpper);
  const smileTeeth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.026, 0.006, 0.008)),
    teethMat
  );
  smileTeeth.position.set(0, -0.003, -0.002);
  smileMouthGroup.add(smileTeeth);
  const smileLower = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.023, 0.0042, 10, 22, Math.PI * 0.86)),
    lipMat
  );
  smileLower.rotation.z = Math.PI * 1.07;
  smileLower.position.y = -0.003;
  smileMouthGroup.add(smileLower);
  headGroup.add(smileMouthGroup);

  const thinkingMouth = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.0038, 0.024, 8, 12)),
    lipMat
  );
  thinkingMouth.rotation.z = Math.PI / 2 + 0.08;
  thinkingMouth.position.set(0.006, -0.053, 0.116);
  thinkingMouth.visible = false;
  headGroup.add(thinkingMouth);

  const attentiveMouth = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.011, 0.0038, 10, 18)),
    lipMat
  );
  attentiveMouth.position.set(0, -0.055, 0.116);
  attentiveMouth.visible = false;
  headGroup.add(attentiveMouth);

  // === STYLISH BLACK HAIR ===
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.146, 32, 28, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat
  );
  hairCap.position.set(0, 0.028, -0.012);
  hairCap.scale.set(1.02, 1.06, 1.04);
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  const backHair = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.142, 26, 26, Math.PI * 0.58, Math.PI * 0.84, 0.2, Math.PI * 0.78)),
    hairMat
  );
  backHair.position.set(0, 0.01, -0.018);
  headGroup.add(backHair);

  // Tousled stylish hair tufts / front swoops
  [
    [-0.05, 0.142, 0.08, 0.028, 0.35],
    [0.01, 0.155, 0.075, 0.03, -0.18],
    [0.065, 0.138, 0.075, 0.026, -0.45],
    [-0.095, 0.098, 0.068, 0.024, 0.6],
    [0.095, 0.098, 0.068, 0.024, -0.6],
  ].forEach(([tx, ty, tz, rad, rz]) => {
    const tuft = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(rad, 0.048, 8, 12)),
      hairMat
    );
    tuft.position.set(tx, ty, tz);
    tuft.rotation.z = rz;
    tuft.rotation.x = 0.55;
    headGroup.add(tuft);
  });

  // === OVER-EAR HEADPHONES WITH CRIMSON GLOWING RINGS ===
  const headphoneGroup = new THREE.Group();
  headGroup.add(headphoneGroup);

  const headband = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.154, 0.014, 12, 32, Math.PI * 1.06)),
    headphoneMat
  );
  headband.position.set(0, 0.024, -0.006);
  headband.rotation.z = -Math.PI * 0.03;
  headphoneGroup.add(headband);

  const headbandPad = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.144, 0.008, 10, 24, Math.PI * 0.45)),
    hoodieAccentMat
  );
  headbandPad.position.set(0, 0.028, -0.006);
  headbandPad.rotation.z = Math.PI * 0.275;
  headphoneGroup.add(headbandPad);

  const headphoneGlowRings: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const earCup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.026, 24)),
      headphoneMat
    );
    earCup.rotation.z = Math.PI / 2;
    earCup.position.set(side * 0.146, 0.008, -0.006);
    headphoneGroup.add(earCup);

    const glowRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.032, 0.0045, 10, 24)),
      glowRingMat
    );
    glowRing.rotation.y = Math.PI / 2;
    glowRing.position.set(side * 0.16, 0.008, -0.006);
    headphoneGroup.add(glowRing);
    headphoneGlowRings.push(glowRing);
  });

  // === ARTICULATED ARMS & HIGH-DETAIL 3-PHALANX HANDS (+Z = Palm, -Z = Dorsal Nails) ===
  const buildArm = (side: -1 | 1): ArticulatedArm => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.195, 0.325, 0);

    const sleeveCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.052, 18, 18)),
      hoodieMat
    );
    shoulder.add(sleeveCap);

    const upperSleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.22, 18)),
      hoodieMat
    );
    upperSleeve.position.y = -0.115;
    shoulder.add(upperSleeve);

    const elbow = new THREE.Group();
    elbow.position.y = -0.235;
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.04, 16, 16)),
      hoodieMat
    );
    elbow.add(elbowCap);

    const forearmSleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.185, 18)),
      hoodieMat
    );
    forearmSleeve.position.y = -0.095;
    elbow.add(forearmSleeve);

    const sleeveCuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.032, 0.03, 18)),
      hoodieAccentMat
    );
    sleeveCuff.position.y = -0.195;
    elbow.add(sleeveCuff);

    const wrist = new THREE.Group();
    wrist.position.y = -0.22;
    elbow.add(wrist);

    const wristJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0235, 14, 14)),
      skinMat
    );
    wrist.add(wristJoint);

    // Sculpted Palm (+Z = PALM, -Z = BACK/NAILS)
    const palmCore = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.045, 22, 20)),
      skinMat
    );
    palmCore.scale.set(0.86, 1.0, 0.34);
    palmCore.position.set(0, -0.043, 0);
    wrist.add(palmCore);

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

  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return {
    root,
    torsoGroup,
    headGroup,
    rightArm,
    leftArm,
    eyeLids,
    lowerLids,
    brows,
    cheekBlushes,
    smileMouthGroup,
    thinkingMouth,
    attentiveMouth,
    headphoneGlowRings,
    glassesLed,
    platformOuterRing,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
