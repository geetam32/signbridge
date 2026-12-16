import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Experimental3DAvatarProps {
  poseKey?: string;
  playbackSpeed?: number;
  isPlaying?: boolean;
}

interface PoseTargets {
  rShoulderZ: number;
  rShoulderX: number;
  rShoulderY: number;
  rElbowX: number;
  rWristX: number;
  rWristY: number;
  rWristZ: number;
  lShoulderZ: number;
  lShoulderX: number;
  lShoulderY: number;
  lElbowX: number;
  lWristX: number;
  lWristY: number;
  lWristZ: number;
  headY: number;
  headX: number;
  browLift: number;
  rFingers: [number, number, number, number, number]; // 0 = open, 1.45 = curled
  lFingers: [number, number, number, number, number];
}

function getPoseTargets(key: string, t: number): PoseTargets {
  const breath = Math.sin(t * 1.4) * 0.015;
  const base: PoseTargets = {
    rShoulderZ: -0.22,
    rShoulderX: 0.08 + breath,
    rShoulderY: 0.05,
    rElbowX: -0.45,
    rWristX: 0,
    rWristY: 0,
    rWristZ: 0,
    lShoulderZ: 0.22,
    lShoulderX: 0.08 + breath,
    lShoulderY: -0.05,
    lElbowX: -0.45,
    lWristX: 0,
    lWristY: 0,
    lWristZ: 0,
    headY: 0,
    headX: 0,
    browLift: 0,
    rFingers: [0.22, 0.25, 0.28, 0.3, 0.32],
    lFingers: [0.22, 0.25, 0.28, 0.3, 0.32],
  };

  switch (key) {
    case 'wave_hello':
      return {
        ...base,
        rShoulderZ: -1.85 + Math.sin(t * 3.4) * 0.18,
        rShoulderX: -0.25,
        rElbowX: -1.05,
        rWristZ: Math.sin(t * 3.4) * 0.22,
        rFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
        headY: -0.08,
      };
    case 'thank_you':
      return {
        ...base,
        rShoulderZ: -0.45,
        rShoulderX: -0.55,
        rElbowX: -1.75 + Math.sin(t * 2.2) * 0.45,
        rWristX: -0.2,
        rFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
        headX: 0.1 + Math.sin(t * 2.2) * 0.06,
      };
    case 'please_chest':
      return {
        ...base,
        rShoulderZ: -0.35 + Math.cos(t * 2.6) * 0.1,
        rShoulderX: -0.42,
        rShoulderY: 0.45,
        rElbowX: -1.55 + Math.sin(t * 2.6) * 0.14,
        rWristY: -0.4,
        rFingers: [0.08, 0.05, 0.05, 0.05, 0.05],
      };
    case 'sorry_chest':
      return {
        ...base,
        rShoulderZ: -0.35 + Math.cos(t * 2.6) * 0.1,
        rShoulderX: -0.42,
        rShoulderY: 0.45,
        rElbowX: -1.55 + Math.sin(t * 2.6) * 0.14,
        rFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        headX: 0.14,
      };
    case 'point_self':
      return {
        ...base,
        rShoulderZ: -0.25,
        rShoulderX: -0.4,
        rShoulderY: 0.5,
        rElbowX: -1.85,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
      };
    case 'point_forward':
      return {
        ...base,
        rShoulderZ: -0.18,
        rShoulderX: -0.85,
        rElbowX: -0.55,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
      };
    case 'nod_fist':
      return {
        ...base,
        rShoulderZ: -0.42,
        rShoulderX: -0.45,
        rElbowX: -1.25 + Math.sin(t * 3.6) * 0.2,
        rWristX: Math.sin(t * 3.6) * 0.3,
        rFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        headX: Math.sin(t * 3.6) * 0.12,
      };
    case 'pinch_no':
      return {
        ...base,
        rShoulderZ: -0.45,
        rShoulderX: -0.45,
        rElbowX: -1.25,
        rFingers: [0.7 + Math.sin(t * 4) * 0.3, 0.4 + Math.sin(t * 4) * 0.3, 0.4, 1.45, 1.45],
        headY: Math.sin(t * 3) * 0.16,
      };
    case 'pull_want':
      return {
        ...base,
        rShoulderZ: -0.42,
        lShoulderZ: 0.42,
        rShoulderX: -0.55,
        lShoulderX: -0.55,
        rElbowX: -1.05 + Math.sin(t * 2.3) * 0.3,
        lElbowX: -1.05 + Math.sin(t * 2.3) * 0.3,
        rWristY: -0.5,
        lWristY: 0.5,
        rFingers: [0.45, 0.65, 0.65, 0.65, 0.65],
        lFingers: [0.45, 0.65, 0.65, 0.65, 0.65],
      };
    case 'hook_need':
      return {
        ...base,
        rShoulderZ: -0.45,
        rShoulderX: -0.45,
        rElbowX: -1.1 - Math.abs(Math.sin(t * 2.5)) * 0.3,
        rFingers: [1.2, 0.75, 1.45, 1.45, 1.45],
      };
    case 'water_chin':
      return {
        ...base,
        rShoulderZ: -0.48,
        rShoulderX: -0.55,
        rShoulderY: 0.35,
        rElbowX: -1.85 + Math.sin(t * 3) * 0.14,
        rFingers: [1.2, 0.05, 0.05, 0.05, 1.45],
      };
    case 'eat_mouth':
      return {
        ...base,
        rShoulderZ: -0.45,
        rShoulderX: -0.55,
        rShoulderY: 0.35,
        rElbowX: -1.8 + Math.sin(t * 3.2) * 0.18,
        rFingers: [0.9, 0.9, 0.9, 0.9, 0.9],
      };
    case 'help_lift':
      return {
        ...base,
        rShoulderZ: -0.25,
        lShoulderZ: 0.25,
        rShoulderX: -0.55,
        lShoulderX: -0.55,
        rShoulderY: 0.38,
        lShoulderY: -0.38,
        rElbowX: -1.2 + Math.sin(t * 2.4) * 0.25,
        lElbowX: -1.2 + Math.sin(t * 2.4) * 0.25,
        lWristY: 0.8,
        rFingers: [0.08, 1.45, 1.45, 1.45, 1.45],
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
      };
    case 'doctor_pulse':
      return {
        ...base,
        lShoulderZ: 0.3,
        lShoulderX: -0.45,
        lShoulderY: -0.45,
        lElbowX: -1.25,
        rShoulderZ: -0.35,
        rShoulderX: -0.48,
        rShoulderY: 0.45,
        rElbowX: -1.25 + Math.sin(t * 3.6) * 0.16,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
      };
    case 'pain_twist':
      return {
        ...base,
        rShoulderZ: -0.38,
        lShoulderZ: 0.38,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rElbowX: -1.3,
        lElbowX: -1.3,
        rWristZ: Math.sin(t * 3.6) * 0.35,
        lWristZ: -Math.sin(t * 3.6) * 0.35,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        lFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        headX: 0.08,
      };
    case 'what_palms':
      return {
        ...base,
        rShoulderZ: -0.58,
        lShoulderZ: 0.58,
        rShoulderX: -0.45,
        lShoulderX: -0.45,
        rElbowX: -1.05,
        lElbowX: -1.05,
        rWristZ: Math.sin(t * 3) * 0.22,
        lWristZ: -Math.sin(t * 3) * 0.22,
        rFingers: [0.1, 0.1, 0.1, 0.1, 0.1],
        lFingers: [0.1, 0.1, 0.1, 0.1, 0.1],
        headX: -0.06,
        browLift: 0.025,
      };
    case 'where_wave':
      return {
        ...base,
        rShoulderZ: -0.85,
        rShoulderX: -0.45,
        rElbowX: -1.05,
        rWristZ: Math.sin(t * 3.6) * 0.3,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        browLift: 0.025,
      };
    case 'clap_school':
    case 'open_book':
      return {
        ...base,
        rShoulderZ: -0.22 - Math.abs(Math.sin(t * 2.5)) * 0.22,
        lShoulderZ: 0.22 + Math.abs(Math.sin(t * 2.5)) * 0.22,
        rShoulderX: -0.5,
        lShoulderX: -0.5,
        rElbowX: -1.25,
        lElbowX: -1.25,
        rFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
      };
    case 'stop_chop':
      return {
        ...base,
        lShoulderZ: 0.28,
        lShoulderX: -0.5,
        lElbowX: -1.15,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.0 - Math.abs(Math.sin(t * 2.6)) * 0.35,
        rFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
      };
    case 'steer_bus':
      return {
        ...base,
        rShoulderZ: -0.38,
        lShoulderZ: 0.38,
        rShoulderX: -0.55,
        lShoulderX: -0.55,
        rElbowX: -1.05 + Math.sin(t * 2.2) * 0.18,
        lElbowX: -1.05 - Math.sin(t * 2.2) * 0.18,
        rFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        lFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
      };
    case 'num_0':
    case 'alpha_o':
      return {
        ...base,
        rShoulderZ: -0.5,
        rShoulderX: -0.45,
        rElbowX: -1.2,
        rFingers: key === 'num_0' ? [0.85, 0.9, 1.35, 1.35, 1.35] : [0.85, 0.9, 0.05, 0.05, 0.05],
      };
    case 'num_1':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [1.2, 0.05, 1.45, 1.45, 1.45] };
    case 'num_2':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [1.2, 0.05, 0.05, 1.45, 1.45] };
    case 'num_3':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [1.2, 0.05, 0.05, 0.05, 1.45] };
    case 'num_4':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [1.2, 0.05, 0.05, 0.05, 0.05] };
    case 'num_5':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [0.05, 0.05, 0.05, 0.05, 0.05] };
    case 'num_6':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [1.2, 1.45, 1.45, 1.45, 0.05] };
    case 'num_7':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [1.2, 0.7, 1.45, 1.45, 1.45] };
    case 'num_8':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [0.05, 0.05, 0.05, 1.45, 1.45] };
    case 'num_9':
    case 'bad_thumb':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rWristZ: 2.5, rFingers: [0.08, 1.45, 1.45, 1.45, 1.45] };
    case 'good_thumb':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [0.05, 1.45, 1.45, 1.45, 1.45] };
    case 'alpha_l':
      return { ...base, rShoulderZ: -0.5, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [0.05, 0.05, 1.45, 1.45, 1.45] };
    case 'call_me':
      return { ...base, rShoulderZ: -0.75, rShoulderX: -0.5, rElbowX: -1.65, rFingers: [0.05, 1.45, 1.45, 1.45, 0.05] };
    case 'love_you':
      return { ...base, rShoulderZ: -0.55, rShoulderX: -0.45, rElbowX: -1.2, rFingers: [0.05, 0.05, 1.45, 1.45, 0.05] };
    default:
      return {
        ...base,
        headY: Math.sin(t * 0.7) * 0.06,
      };
  }
}

/**
 * Realistic articulated Three.js human signer avatar with studio lighting,
 * facial features, blinking, contoured torso, and multi-jointed 3-phalanx fingers.
 * Drag horizontally to inspect the sign from different angles.
 */
export const Experimental3DAvatar: React.FC<Experimental3DAvatarProps> = ({
  poseKey = 'idle',
  playbackSpeed = 1,
  isPlaying = true,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const poseRef = useRef(poseKey);
  const speedRef = useRef(playbackSpeed);
  const playingRef = useRef(isPlaying);

  useEffect(() => {
    poseRef.current = poseKey;
  }, [poseKey]);

  useEffect(() => {
    speedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 280;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1120');
    scene.fog = new THREE.Fog('#0b1120', 4.5, 9);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 1.38, 2.55);
    camera.lookAt(0, 1.24, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3-Point Studio Lighting
    const hemi = new THREE.HemisphereLight(0xe0e7ff, 0x0f172a, 0.7);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e6, 1.5);
    keyLight.position.set(1.8, 2.8, 2.6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    fillLight.position.set(-2.2, 1.8, 1.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.9);
    rimLight.position.set(0, 2.4, -2.5);
    scene.add(rimLight);

    // Realistic Materials
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xd99b72,
      roughness: 0.52,
      metalness: 0.02,
    });
    const jacketMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.78,
      metalness: 0.05,
    });
    const shirtInnerMat = new THREE.MeshStandardMaterial({
      color: 0x4f46e5,
      roughness: 0.68,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b18,
      roughness: 0.85,
    });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15 });
    const lipMat = new THREE.MeshStandardMaterial({ color: 0xb06b5c, roughness: 0.55 });

    const avatarRoot = new THREE.Group();
    scene.add(avatarRoot);

    // Contoured Torso + Shoulders + Neck
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.42, 24), jacketMat);
    waist.position.y = 0.74;
    avatarRoot.add(waist);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.36, 24), jacketMat);
    chest.position.y = 1.08;
    chest.scale.set(1.18, 1, 0.72);
    avatarRoot.add(chest);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 20), shirtInnerMat);
    collar.position.y = 1.28;
    avatarRoot.add(collar);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.14, 20), skinMat);
    neck.position.y = 1.36;
    avatarRoot.add(neck);

    // Sculpted Head + Expressive Face
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.54;
    avatarRoot.add(headGroup);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 28, 28), skinMat);
    cranium.scale.set(0.92, 1.12, 0.98);
    headGroup.add(cranium);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hairCap.position.set(0, 0.025, -0.01);
    hairCap.scale.set(0.95, 1.08, 1.02);
    headGroup.add(hairCap);

    // Eyes + Brows + Nose + Mouth
    const eyes: THREE.Mesh[] = [];
    const brows: THREE.Mesh[] = [];
    [-1, 1].forEach((side) => {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 14), eyeWhiteMat);
      eyeWhite.position.set(side * 0.056, 0.02, 0.142);
      eyeWhite.scale.set(1, 0.75, 0.5);
      headGroup.add(eyeWhite);
      eyes.push(eyeWhite);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 12), irisMat);
      iris.position.set(side * 0.056, 0.02, 0.151);
      headGroup.add(iris);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 0.012), hairMat);
      brow.position.set(side * 0.056, 0.052, 0.148);
      brow.rotation.z = side * -0.06;
      headGroup.add(brow);
      brows.push(brow);
    });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.048, 12), skinMat);
    nose.position.set(0, -0.005, 0.16);
    nose.rotation.x = 0.35;
    headGroup.add(nose);

    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 10, 20, Math.PI), lipMat);
    mouth.position.set(0, -0.055, 0.142);
    mouth.rotation.z = Math.PI;
    headGroup.add(mouth);

    // Articulated Arm + 2-Phalanx Fingers
    const buildArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.33, 1.22, 0);

      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), jacketMat);
      shoulder.add(shoulderCap);

      const upperArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.05, 0.3, 16),
        jacketMat
      );
      upperArm.position.y = -0.15;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.y = -0.31;
      shoulder.add(elbow);

      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 14), jacketMat);
      elbow.add(elbowJoint);

      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.036, 0.27, 16),
        skinMat
      );
      forearm.position.y = -0.135;
      elbow.add(forearm);

      const wrist = new THREE.Group();
      wrist.position.y = -0.28;
      elbow.add(wrist);

      // Sculpted rounded palm
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.095, 0.028), skinMat);
      palm.position.y = -0.045;
      wrist.add(palm);

      const fingerConfigs = [
        { x: side * -0.042, y: -0.035, len: 0.032, isThumb: true },
        { x: side * -0.028, y: -0.092, len: 0.042, isThumb: false },
        { x: side * -0.008, y: -0.095, len: 0.046, isThumb: false },
        { x: side * 0.012, y: -0.093, len: 0.042, isThumb: false },
        { x: side * 0.032, y: -0.088, len: 0.034, isThumb: false },
      ];

      const fingers: { proximal: THREE.Group; distal: THREE.Group; isThumb: boolean }[] = [];
      for (const cfg of fingerConfigs) {
        const proximal = new THREE.Group();
        proximal.position.set(cfg.x, cfg.y, 0.002);
        if (cfg.isThumb) {
          proximal.rotation.z = side * -0.55;
        }

        const p1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0095, 0.0085, cfg.len, 10),
          skinMat
        );
        p1.position.y = -cfg.len / 2;
        proximal.add(p1);

        const distal = new THREE.Group();
        distal.position.y = -cfg.len;
        proximal.add(distal);

        const p2 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.0065, cfg.len * 0.85, 10),
          skinMat
        );
        p2.position.y = -(cfg.len * 0.85) / 2;
        distal.add(p2);

        wrist.add(proximal);
        fingers.push({ proximal, distal, isThumb: cfg.isThumb });
      }

      avatarRoot.add(shoulder);
      return { shoulder, elbow, wrist, fingers };
    };

    const rightArm = buildArm(1);
    const leftArm = buildArm(-1);

    // Interactive drag-to-orbit
    let isDragging = false;
    let prevX = 0;
    let targetYaw = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      targetYaw += (e.clientX - prevX) * 0.01;
      prevX = e.clientX;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let t = 0;
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (playingRef.current) {
        t += 0.04 * speedRef.current;
      }

      const targets = getPoseTargets(poseRef.current, t);

      avatarRoot.rotation.y = THREE.MathUtils.lerp(avatarRoot.rotation.y, targetYaw, 0.12);

      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, targets.rShoulderZ, 0.15);
      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, targets.rShoulderX, 0.15);
      rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(rightArm.shoulder.rotation.y, targets.rShoulderY, 0.15);
      rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, targets.rElbowX, 0.15);
      rightArm.wrist.rotation.x = THREE.MathUtils.lerp(rightArm.wrist.rotation.x, targets.rWristX, 0.15);
      rightArm.wrist.rotation.y = THREE.MathUtils.lerp(rightArm.wrist.rotation.y, targets.rWristY, 0.15);
      rightArm.wrist.rotation.z = THREE.MathUtils.lerp(rightArm.wrist.rotation.z, targets.rWristZ, 0.15);

      leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, targets.lShoulderZ, 0.15);
      leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, targets.lShoulderX, 0.15);
      leftArm.shoulder.rotation.y = THREE.MathUtils.lerp(leftArm.shoulder.rotation.y, targets.lShoulderY, 0.15);
      leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, targets.lElbowX, 0.15);
      leftArm.wrist.rotation.x = THREE.MathUtils.lerp(leftArm.wrist.rotation.x, targets.lWristX, 0.15);
      leftArm.wrist.rotation.y = THREE.MathUtils.lerp(leftArm.wrist.rotation.y, targets.lWristY, 0.15);
      leftArm.wrist.rotation.z = THREE.MathUtils.lerp(leftArm.wrist.rotation.z, targets.lWristZ, 0.15);

      rightArm.fingers.forEach((f, i) => {
        const curl = targets.rFingers[i];
        f.proximal.rotation.x = THREE.MathUtils.lerp(f.proximal.rotation.x, -curl * 0.8, 0.18);
        f.distal.rotation.x = THREE.MathUtils.lerp(f.distal.rotation.x, -curl * 0.9, 0.18);
      });
      leftArm.fingers.forEach((f, i) => {
        const curl = targets.lFingers[i];
        f.proximal.rotation.x = THREE.MathUtils.lerp(f.proximal.rotation.x, -curl * 0.8, 0.18);
        f.distal.rotation.x = THREE.MathUtils.lerp(f.distal.rotation.x, -curl * 0.9, 0.18);
      });

      headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targets.headY, 0.12);
      headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targets.headX, 0.12);

      // Natural blinking every ~4s
      const blinkCycle = (t * 0.6) % 4;
      const eyeScaleY = blinkCycle > 3.88 ? 0.1 : 0.75;
      eyes.forEach((e) => {
        e.scale.y = THREE.MathUtils.lerp(e.scale.y, eyeScaleY, 0.35);
      });
      brows.forEach((b) => {
        b.position.y = THREE.MathUtils.lerp(b.position.y, 0.052 + targets.browLift, 0.15);
      });

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 280;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      cancelAnimationFrame(frameId);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative rounded-xl overflow-hidden border border-amber-500/40 bg-slate-950">
      <div className="px-3 py-1.5 bg-amber-500/15 border-b border-amber-500/30 text-[11px] font-semibold text-amber-200 flex items-center justify-between">
        <span>EXPERIMENTAL 3D SIGN AVATAR (Drag to rotate)</span>
        <span>Pose: {poseKey}</span>
      </div>
      <div
        ref={mountRef}
        className="w-full h-72 cursor-grab active:cursor-grabbing"
        aria-label={`Experimental 3D avatar demonstrating ${poseKey}`}
      />
    </div>
  );
};
