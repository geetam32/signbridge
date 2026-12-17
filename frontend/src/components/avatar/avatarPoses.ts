export type AvatarExpression = 'neutral' | 'smile' | 'question' | 'concern';

export interface PoseTargets {
  // Anatomical right arm (mounted at x < 0, viewer's left)
  rShoulderZ: number; // < 0 abducts outward (-X)
  rShoulderX: number; // < 0 swings forward (+Z)
  rShoulderY: number; // > 0 rotates inward (+X)
  rElbowX: number;    // < 0 bends forearm forward/up
  rWristX: number;    // flexion/extension
  rWristY: number;    // pronation/supination around forearm axis (0 = palm faces -Z when elbow bent up, PI = palm faces +Z)
  rWristZ: number;    // radial/ulnar tilt
  // Anatomical left arm (mounted at x > 0, viewer's right)
  lShoulderZ: number; // > 0 abducts outward (+X)
  lShoulderX: number;
  lShoulderY: number; // < 0 rotates inward (-X)
  lElbowX: number;
  lWristX: number;
  lWristY: number;
  lWristZ: number;
  // Head & Torso & Expression
  torsoX: number;
  torsoY: number;
  headY: number;
  headX: number;
  headZ: number;
  browLift: number;
  browFurrow: number;
  expression: AvatarExpression;
  // [thumb, index, middle, ring, pinky] curl: 0 = straight, 1.45 = curled
  rFingers: [number, number, number, number, number];
  lFingers: [number, number, number, number, number];
  rThumbAbduct?: number;
  lThumbAbduct?: number;
  rFingerSpread?: number;
  lFingerSpread?: number;
}

export function getPoseTargets(key: string, t: number): PoseTargets {
  const breath = Math.sin(t * 1.4) * 0.015;
  const idleSway = Math.sin(t * 0.7) * 0.02;

  const base: PoseTargets = {
    rShoulderZ: -0.12,
    rShoulderX: 0.03 + breath,
    rShoulderY: -0.04,
    rElbowX: -0.14,
    rWristX: 0,
    rWristY: Math.PI * 0.45,
    rWristZ: 0,
    lShoulderZ: 0.12,
    lShoulderX: 0.03 + breath,
    lShoulderY: 0.04,
    lElbowX: -0.14,
    lWristX: 0,
    lWristY: -Math.PI * 0.45,
    lWristZ: 0,
    torsoX: breath * 0.4,
    torsoY: idleSway * 0.5,
    headY: idleSway,
    headX: 0,
    headZ: 0,
    browLift: 0,
    browFurrow: 0,
    expression: 'smile',
    rFingers: [0.22, 0.25, 0.28, 0.32, 0.36],
    lFingers: [0.22, 0.25, 0.28, 0.32, 0.36],
    rThumbAbduct: 0.35,
    lThumbAbduct: 0.35,
    rFingerSpread: 0.05,
    lFingerSpread: 0.05,
  };

  switch (key) {
    case 'wave_hello':
      return {
        ...base,
        rShoulderZ: -0.42,
        rShoulderX: -0.35,
        rShoulderY: -0.15,
        rElbowX: -2.05,
        rWristY: Math.PI,
        rWristZ: Math.sin(t * 4.0) * 0.24,
        rFingers: [0.06, 0.04, 0.04, 0.04, 0.05],
        rThumbAbduct: 0.55,
        rFingerSpread: 0.14,
        headY: 0.06,
        headZ: -0.05,
        browLift: 0.006,
        expression: 'smile',
      };

    case 'thank_you': {
      const forward = (Math.sin(t * 2.4) + 1) * 0.5;
      return {
        ...base,
        rShoulderZ: -0.18,
        rShoulderX: -0.65 - forward * 0.18,
        rShoulderY: 0.35,
        rElbowX: -1.95 + forward * 0.72,
        rWristX: -0.15,
        rWristY: 0.25,
        rFingers: [0.08, 0.04, 0.04, 0.04, 0.04],
        rFingerSpread: 0.02,
        headX: 0.08 + forward * 0.06,
        expression: 'smile',
      };
    }

    case 'please_chest': {
      const cx = Math.cos(t * 2.8) * 0.12;
      const cy = Math.sin(t * 2.8) * 0.12;
      return {
        ...base,
        rShoulderZ: -0.22 + cx,
        rShoulderX: -0.45,
        rShoulderY: 0.65,
        rElbowX: -1.75 + cy,
        rWristY: -0.35,
        rFingers: [0.08, 0.04, 0.04, 0.04, 0.04],
        rFingerSpread: 0.02,
        expression: 'smile',
      };
    }

    case 'sorry_chest': {
      const cx = Math.cos(t * 2.8) * 0.12;
      const cy = Math.sin(t * 2.8) * 0.12;
      return {
        ...base,
        rShoulderZ: -0.22 + cx,
        rShoulderX: -0.45,
        rShoulderY: 0.65,
        rElbowX: -1.75 + cy,
        rWristY: -0.2,
        rFingers: [1.25, 1.45, 1.45, 1.45, 1.45],
        headX: 0.12,
        headZ: 0.05,
        browFurrow: 0.12,
        expression: 'concern',
      };
    }

    case 'point_self':
      return {
        ...base,
        rShoulderZ: -0.16,
        rShoulderX: -0.42,
        rShoulderY: 0.72,
        rElbowX: -1.85,
        rWristY: 0.15,
        rFingers: [1.2, 0.04, 1.45, 1.45, 1.45],
        headX: 0.05,
        expression: 'neutral',
      };

    case 'point_forward':
      return {
        ...base,
        rShoulderZ: -0.12,
        rShoulderX: -1.1,
        rShoulderY: 0.12,
        rElbowX: -0.38,
        rWristY: Math.PI * 0.85,
        rFingers: [1.2, 0.04, 1.45, 1.45, 1.45],
        expression: 'neutral',
      };

    case 'nod_fist':
      return {
        ...base,
        rShoulderZ: -0.24,
        rShoulderX: -0.55,
        rShoulderY: 0.1,
        rElbowX: -1.55,
        rWristX: Math.sin(t * 3.8) * 0.32,
        rWristY: Math.PI,
        rFingers: [1.25, 1.45, 1.45, 1.45, 1.45],
        headX: Math.sin(t * 3.8) * 0.12,
        expression: 'smile',
      };

    case 'pinch_no': {
      const pinch = (Math.sin(t * 4.2) + 1) * 0.5;
      return {
        ...base,
        rShoulderZ: -0.28,
        rShoulderX: -0.55,
        rShoulderY: 0.1,
        rElbowX: -1.55,
        rWristY: Math.PI * 0.75,
        rFingers: [0.5 + pinch * 0.45, 0.25 + pinch * 0.55, 0.25 + pinch * 0.55, 1.4, 1.4],
        headY: Math.sin(t * 3.0) * 0.16,
        browFurrow: 0.06,
        expression: 'neutral',
      };
    }

    case 'pull_want': {
      const pull = (Math.sin(t * 2.4) + 1) * 0.5;
      return {
        ...base,
        rShoulderZ: -0.25,
        lShoulderZ: 0.25,
        rShoulderX: -0.65 + pull * 0.25,
        lShoulderX: -0.65 + pull * 0.25,
        rShoulderY: 0.2,
        lShoulderY: -0.2,
        rElbowX: -0.95 - pull * 0.45,
        lElbowX: -0.95 - pull * 0.45,
        rWristY: 0.2,
        lWristY: -0.2,
        rFingers: [0.5, 0.75, 0.75, 0.75, 0.75],
        lFingers: [0.5, 0.75, 0.75, 0.75, 0.75],
        expression: 'neutral',
      };
    }

    case 'hook_need': {
      const bob = Math.sin(t * 2.8) * 0.18;
      return {
        ...base,
        rShoulderZ: -0.26,
        rShoulderX: -0.55,
        rElbowX: -1.35 + bob,
        rWristX: bob * 0.6,
        rWristY: Math.PI * 0.5,
        rFingers: [1.15, 0.85, 1.45, 1.45, 1.45],
        expression: 'neutral',
      };
    }

    case 'water_chin':
      return {
        ...base,
        rShoulderZ: -0.24,
        rShoulderX: -0.65,
        rShoulderY: 0.42,
        rElbowX: -1.95 + Math.sin(t * 3.2) * 0.1,
        rWristY: -0.45,
        rFingers: [1.15, 0.05, 0.05, 0.05, 1.35],
        rFingerSpread: 0.12,
        expression: 'neutral',
      };

    case 'eat_mouth':
      return {
        ...base,
        rShoulderZ: -0.22,
        rShoulderX: -0.68,
        rShoulderY: 0.46,
        rElbowX: -1.92 + Math.sin(t * 3.4) * 0.15,
        rWristY: 0.15,
        rFingers: [0.85, 0.92, 0.92, 0.92, 0.92],
        expression: 'smile',
      };

    case 'help_lift': {
      const lift = (Math.sin(t * 2.4) + 1) * 0.5;
      return {
        ...base,
        rShoulderZ: -0.18,
        lShoulderZ: 0.18,
        rShoulderX: -0.62 - lift * 0.16,
        lShoulderX: -0.62 - lift * 0.16,
        rShoulderY: 0.42,
        lShoulderY: -0.42,
        rElbowX: -1.25 - lift * 0.25,
        lElbowX: -1.25 - lift * 0.25,
        rWristY: 0.35,
        lWristY: 0.1,
        rFingers: [0.08, 1.45, 1.45, 1.45, 1.45],
        lFingers: [0.06, 0.05, 0.05, 0.05, 0.05],
        rThumbAbduct: 0.7,
        expression: 'concern',
      };
    }

    case 'doctor_pulse':
      return {
        ...base,
        lShoulderZ: 0.22,
        lShoulderX: -0.58,
        lShoulderY: -0.48,
        lElbowX: -1.35,
        lWristY: 0.2,
        rShoulderZ: -0.24,
        rShoulderX: -0.6,
        rShoulderY: 0.52,
        rElbowX: -1.35 + Math.sin(t * 3.8) * 0.1,
        rWristY: Math.PI * 0.85,
        rFingers: [1.15, 0.06, 0.06, 1.45, 1.45],
        lFingers: [0.08, 0.06, 0.06, 0.06, 0.06],
        expression: 'concern',
      };

    case 'pain_twist':
      return {
        ...base,
        rShoulderZ: -0.25,
        lShoulderZ: 0.25,
        rShoulderX: -0.58,
        lShoulderX: -0.58,
        rShoulderY: 0.32,
        lShoulderY: -0.32,
        rElbowX: -1.38,
        lElbowX: -1.38,
        rWristZ: Math.sin(t * 4.0) * 0.32,
        lWristZ: -Math.sin(t * 4.0) * 0.32,
        rFingers: [1.15, 0.05, 1.45, 1.45, 1.45],
        lFingers: [1.15, 0.05, 1.45, 1.45, 1.45],
        headX: 0.08,
        browFurrow: 0.2,
        expression: 'concern',
      };

    case 'emergency_shake':
      return {
        ...base,
        rShoulderZ: -0.48,
        rShoulderX: -0.48,
        rElbowX: -1.95,
        rWristY: Math.PI,
        rWristZ: Math.sin(t * 7.5) * 0.36,
        rFingers: [0.08, 0.06, 0.06, 0.06, 0.06],
        rFingerSpread: 0.16,
        headX: -0.04,
        browLift: 0.008,
        browFurrow: 0.1,
        expression: 'concern',
      };

    case 'name_tap': {
      const tap = Math.abs(Math.sin(t * 3.4));
      return {
        ...base,
        rShoulderZ: -0.2,
        lShoulderZ: 0.2,
        rShoulderX: -0.6,
        lShoulderX: -0.56,
        rShoulderY: 0.5,
        lShoulderY: -0.45,
        rElbowX: -1.32 - tap * 0.18,
        lElbowX: -1.3,
        rWristY: Math.PI * 0.65,
        lWristY: -Math.PI * 0.35,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
        lFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
        expression: 'smile',
      };
    }

    case 'what_palms':
      return {
        ...base,
        rShoulderZ: -0.38,
        lShoulderZ: 0.38,
        rShoulderX: -0.55,
        lShoulderX: -0.55,
        rElbowX: -1.18,
        lElbowX: -1.18,
        rWristY: 0.1,
        lWristY: -0.1,
        rWristZ: Math.sin(t * 3.2) * 0.2,
        lWristZ: -Math.sin(t * 3.2) * 0.2,
        rFingers: [0.1, 0.12, 0.12, 0.12, 0.12],
        lFingers: [0.1, 0.12, 0.12, 0.12, 0.12],
        rFingerSpread: 0.14,
        lFingerSpread: 0.14,
        headX: -0.06,
        headZ: 0.04,
        browLift: 0.014,
        expression: 'question',
      };

    case 'where_wave':
      return {
        ...base,
        rShoulderZ: -0.45,
        rShoulderX: -0.45,
        rElbowX: -1.85,
        rWristY: Math.PI,
        rWristZ: Math.sin(t * 4.0) * 0.28,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        headX: -0.04,
        browLift: 0.014,
        expression: 'question',
      };

    case 'bathroom_shake':
      return {
        ...base,
        rShoulderZ: -0.35,
        rShoulderX: -0.48,
        rElbowX: -1.65,
        rWristY: Math.PI * 0.85,
        rWristZ: Math.sin(t * 5.2) * 0.22,
        rFingers: [1.1, 1.35, 1.45, 1.45, 1.45],
        browLift: 0.008,
        expression: 'neutral',
      };

    case 'clap_school': {
      const gap = Math.abs(Math.sin(t * 3.4)) * 0.16;
      return {
        ...base,
        rShoulderZ: -0.18 - gap,
        lShoulderZ: 0.18 + gap,
        rShoulderX: -0.58,
        lShoulderX: -0.58,
        rShoulderY: 0.45 - gap * 0.8,
        lShoulderY: -0.45 + gap * 0.8,
        rElbowX: -1.42,
        lElbowX: -1.42,
        rWristY: Math.PI * 0.5,
        lWristY: -Math.PI * 0.5,
        rFingers: [0.08, 0.05, 0.05, 0.05, 0.05],
        lFingers: [0.08, 0.05, 0.05, 0.05, 0.05],
        expression: 'smile',
      };
    }

    case 'open_book': {
      const open = (Math.sin(t * 2.2) + 1) * 0.5;
      return {
        ...base,
        rShoulderZ: -0.16 - open * 0.12,
        lShoulderZ: 0.16 + open * 0.12,
        rShoulderX: -0.58,
        lShoulderX: -0.58,
        rShoulderY: 0.35 - open * 0.18,
        lShoulderY: -0.35 + open * 0.18,
        rElbowX: -1.32,
        lElbowX: -1.32,
        rWristY: Math.PI * 0.45 - open * 0.38,
        lWristY: -Math.PI * 0.45 + open * 0.38,
        rFingers: [0.08, 0.05, 0.05, 0.05, 0.05],
        lFingers: [0.08, 0.05, 0.05, 0.05, 0.05],
        headX: 0.08,
        expression: 'smile',
      };
    }

    case 'learn_forehead': {
      const raise = (Math.sin(t * 2.2) + 1) * 0.5;
      return {
        ...base,
        lShoulderZ: 0.2,
        lShoulderX: -0.56,
        lShoulderY: -0.42,
        lElbowX: -1.35,
        lWristY: 0.05,
        lFingers: [0.08, 0.05, 0.05, 0.05, 0.05],
        rShoulderZ: -0.22,
        rShoulderX: -0.62 - raise * 0.15,
        rShoulderY: 0.35,
        rElbowX: -1.45 - raise * 0.68,
        rWristY: 0.2,
        rFingers: [0.6 + raise * 0.3, 0.5 + raise * 0.45, 0.5 + raise * 0.45, 0.5 + raise * 0.45, 0.5 + raise * 0.45],
        expression: 'smile',
      };
    }

    case 'know_temple': {
      const tap = Math.sin(t * 3.4) * 0.08;
      return {
        ...base,
        rShoulderZ: -0.36,
        rShoulderX: -0.62,
        rShoulderY: -0.05,
        rElbowX: -2.08 + tap,
        rWristY: 0.25,
        rFingers: [1.15, 0.12, 0.12, 1.45, 1.45],
        rFingerSpread: 0.01,
        headX: 0.06 + tap * 0.5,
        expression: 'smile',
      };
    }

    case 'steer_bus': {
      const turn = Math.sin(t * 2.4) * 0.2;
      return {
        ...base,
        rShoulderZ: -0.26,
        lShoulderZ: 0.26,
        rShoulderX: -0.65,
        lShoulderX: -0.65,
        rShoulderY: 0.12,
        lShoulderY: -0.12,
        rElbowX: -1.12 + turn,
        lElbowX: -1.12 - turn,
        rWristY: Math.PI * 0.5,
        lWristY: -Math.PI * 0.5,
        rFingers: [1.25, 1.45, 1.45, 1.45, 1.45],
        lFingers: [1.25, 1.45, 1.45, 1.45, 1.45],
        expression: 'neutral',
      };
    }

    case 'stop_chop': {
      const chop = Math.abs(Math.sin(t * 2.8));
      return {
        ...base,
        lShoulderZ: 0.2,
        lShoulderX: -0.58,
        lShoulderY: -0.45,
        lElbowX: -1.28,
        lWristY: 0.05,
        lFingers: [0.06, 0.05, 0.05, 0.05, 0.05],
        rShoulderZ: -0.24,
        rShoulderX: -0.58,
        rShoulderY: 0.45,
        rElbowX: -1.22 - chop * 0.38,
        rWristY: Math.PI * 0.5,
        rFingers: [0.06, 0.05, 0.05, 0.05, 0.05],
        expression: 'neutral',
      };
    }

    case 'alpha_a':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [0.08, 1.45, 1.45, 1.45, 1.45],
        rThumbAbduct: 0.52,
        expression: 'neutral',
      };

    case 'alpha_b':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [1.22, 0.04, 0.04, 0.04, 0.04],
        rFingerSpread: 0.01,
        expression: 'neutral',
      };

    case 'alpha_c':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.65,
        rWristY: Math.PI * 0.75,
        rFingers: [0.55, 0.72, 0.72, 0.72, 0.72],
        rThumbAbduct: 0.7,
        expression: 'neutral',
      };

    case 'num_0':
    case 'alpha_o':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.65,
        rWristY: Math.PI * 0.85,
        rFingers: key === 'num_0' ? [0.82, 0.92, 1.35, 1.35, 1.35] : [0.82, 0.92, 0.88, 0.88, 0.88],
        rThumbAbduct: 0.08,
        expression: 'neutral',
      };

    case 'num_1':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [1.2, 0.04, 1.45, 1.45, 1.45],
        expression: 'neutral',
      };

    case 'num_2':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [1.2, 0.04, 0.04, 1.45, 1.45],
        rFingerSpread: 0.16,
        expression: 'neutral',
      };

    case 'num_3':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [1.18, 0.05, 0.05, 0.05, 1.45],
        rFingerSpread: 0.16,
        expression: 'neutral',
      };

    case 'num_4':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [1.25, 0.04, 0.04, 0.04, 0.04],
        rFingerSpread: 0.12,
        expression: 'neutral',
      };

    case 'num_5':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        rThumbAbduct: 0.65,
        rFingerSpread: 0.16,
        expression: 'neutral',
      };

    case 'num_6':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [0.82, 0.95, 0.05, 0.05, 0.05],
        rThumbAbduct: 0.08,
        rFingerSpread: 0.12,
        expression: 'neutral',
      };

    case 'num_7':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [1.2, 0.08, 0.2, 1.45, 1.45],
        rFingerSpread: -0.08,
        expression: 'neutral',
      };

    case 'num_8':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [0.85, 0.05, 1.1, 0.05, 0.05],
        rFingerSpread: 0.12,
        expression: 'neutral',
      };

    case 'num_9':
      return {
        ...base,
        rShoulderZ: -0.34,
        rShoulderX: -0.68,
        rElbowX: -1.1,
        rWristX: 0.72,
        rWristY: 0.15,
        rFingers: [1.15, 0.05, 0.05, 1.45, 1.45],
        rFingerSpread: 0.06,
        expression: 'neutral',
      };

    case 'num_10':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [1.35, 1.45, 1.45, 1.45, 1.45],
        expression: 'neutral',
      };

    case 'bad_thumb':
      return {
        ...base,
        rShoulderZ: -0.34,
        rShoulderX: -0.52,
        rElbowX: -1.45,
        rWristY: Math.PI * 0.5,
        rWristZ: 2.3,
        rFingers: [0.06, 1.45, 1.45, 1.45, 1.45],
        rThumbAbduct: 0.75,
        expression: 'concern',
      };

    case 'good_thumb':
      return {
        ...base,
        rShoulderZ: -0.28,
        rShoulderX: -0.56,
        rShoulderY: 0.18,
        rElbowX: -1.55,
        rWristY: Math.PI * 0.45,
        rFingers: [0.05, 1.45, 1.45, 1.45, 1.45],
        rThumbAbduct: 0.85,
        headZ: -0.04,
        expression: 'smile',
      };

    case 'alpha_l':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7,
        rWristY: Math.PI,
        rFingers: [0.05, 0.04, 1.45, 1.45, 1.45],
        rThumbAbduct: 0.85,
        expression: 'neutral',
      };

    case 'alpha_d':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [0.85, 0.04, 1.05, 1.05, 1.05],
        rThumbAbduct: -0.05,
        expression: 'neutral',
      };

    case 'alpha_e':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [1.15, 0.92, 0.95, 0.95, 0.95],
        expression: 'neutral',
      };

    case 'alpha_i':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [1.22, 1.45, 1.45, 1.45, 0.05],
        expression: 'neutral',
      };

    case 'alpha_u':
    case 'alpha_v':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [1.2, 0.04, 0.04, 1.45, 1.45],
        rFingerSpread: key === 'alpha_v' ? 0.2 : 0.02,
        expression: 'neutral',
      };

    case 'alpha_f':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [0.82, 0.95, 0.05, 0.05, 0.05],
        rThumbAbduct: 0.08,
        rFingerSpread: 0.12,
        expression: 'neutral',
      };

    case 'alpha_n':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [1.15, 1.28, 1.28, 1.45, 1.45],
        rThumbAbduct: -0.24,
        expression: 'neutral',
      };

    case 'alpha_g':
      return {
        ...base,
        rShoulderZ: -0.34, rShoulderX: -0.52, rShoulderY: 0.45, rElbowX: -1.55, rWristY: Math.PI * 0.45,
        rFingers: [0.08, 0.05, 1.45, 1.45, 1.45],
        rThumbAbduct: 0.45,
        expression: 'neutral',
      };

    case 'alpha_h':
      return {
        ...base,
        rShoulderZ: -0.34, rShoulderX: -0.52, rShoulderY: 0.45, rElbowX: -1.55, rWristY: Math.PI * 0.45,
        rFingers: [1.15, 0.05, 0.05, 1.45, 1.45],
        rFingerSpread: 0.02,
        expression: 'neutral',
      };

    case 'alpha_j':
      return {
        ...base,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.7 + Math.sin(t * 2.8) * 0.16,
        rWristY: Math.PI,
        rWristZ: Math.sin(t * 2.8) * 0.35,
        rFingers: [1.22, 1.45, 1.45, 1.45, 0.05],
        expression: 'neutral',
      };

    case 'alpha_k':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [0.4, 0.04, 0.25, 1.45, 1.45],
        rThumbAbduct: 0.38,
        rFingerSpread: 0.14,
        expression: 'neutral',
      };

    case 'alpha_p':
      return {
        ...base,
        rShoulderZ: -0.34, rShoulderX: -0.68, rElbowX: -1.1, rWristX: 0.72, rWristY: 0.15,
        rFingers: [0.4, 0.04, 0.25, 1.45, 1.45],
        rFingerSpread: 0.12,
        expression: 'neutral',
      };

    case 'alpha_q':
      return {
        ...base,
        rShoulderZ: -0.34, rShoulderX: -0.68, rElbowX: -1.1, rWristX: 0.72, rWristY: 0.15,
        rFingers: [0.08, 0.05, 1.45, 1.45, 1.45],
        rThumbAbduct: 0.45,
        expression: 'neutral',
      };

    case 'alpha_t':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [0.95, 1.38, 1.45, 1.45, 1.45],
        rThumbAbduct: -0.06,
        expression: 'neutral',
      };

    case 'alpha_m':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [1.22, 1.28, 1.28, 1.28, 1.45],
        rThumbAbduct: -0.4,
        expression: 'neutral',
      };

    case 'alpha_r':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [1.2, 0.08, 0.2, 1.45, 1.45],
        rFingerSpread: -0.08,
        expression: 'neutral',
      };

    case 'alpha_s':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [1.35, 1.45, 1.45, 1.45, 1.45],
        expression: 'neutral',
      };

    case 'alpha_w':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [1.18, 0.05, 0.05, 0.05, 1.45],
        rFingerSpread: 0.16,
        expression: 'neutral',
      };

    case 'alpha_x':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI * 0.65,
        rFingers: [1.2, 0.85, 1.45, 1.45, 1.45],
        expression: 'neutral',
      };

    case 'alpha_y':
      return {
        ...base,
        rShoulderZ: -0.32, rShoulderX: -0.5, rElbowX: -1.7, rWristY: Math.PI,
        rFingers: [0.05, 1.45, 1.45, 1.45, 0.05],
        rThumbAbduct: 0.82,
        expression: 'neutral',
      };

    case 'alpha_z':
      return {
        ...base,
        rShoulderZ: -0.32 + Math.sin(t * 3.2) * 0.1,
        rShoulderX: -0.5,
        rElbowX: -1.7 + Math.cos(t * 3.2) * 0.1,
        rWristY: Math.PI,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        expression: 'neutral',
      };

    case 'call_me':
      return {
        ...base,
        rShoulderZ: -0.38,
        rShoulderX: -0.55,
        rShoulderY: 0.2,
        rElbowX: -1.95,
        rWristY: Math.PI * 0.35,
        rFingers: [0.06, 1.45, 1.45, 1.45, 0.06],
        rThumbAbduct: 0.75,
        headZ: -0.1,
        expression: 'smile',
      };

    case 'love_you':
      return {
        ...base,
        rShoulderZ: -0.34,
        rShoulderX: -0.52,
        rElbowX: -1.72,
        rWristY: Math.PI,
        rFingers: [0.05, 0.04, 1.45, 1.45, 0.05],
        rThumbAbduct: 0.8,
        headZ: -0.04,
        expression: 'smile',
      };

    default:
      return base;
  }
}
