export type MascotAnimationState =
  | 'idle'
  | 'hello_wave'
  | 'listening'
  | 'explaining'
  | 'sign_mode'
  | 'ai_processing'
  | 'success';

export interface MascotStateMeta {
  id: MascotAnimationState;
  label: string;
  description: string;
}

export const MASCOT_STATES: MascotStateMeta[] = [
  { id: 'idle', label: 'Idle', description: 'Relaxed standing posture with natural breathing and eye blinks' },
  { id: 'hello_wave', label: 'Hello Wave', description: 'Friendly open-palm wave greeting' },
  { id: 'listening', label: 'Listening', description: 'Attentive head tilt with pulsing headphone sensors' },
  { id: 'explaining', label: 'Explaining', description: 'Expressive open-hand conversational gestures' },
  { id: 'sign_mode', label: 'Sign Mode', description: 'Active chest-to-shoulder ASL ready framing' },
  { id: 'ai_processing', label: 'AI Processing', description: 'Analytical posture with active smart-glasses pulse' },
  { id: 'success', label: 'Success', description: 'Celebratory thumbs-up and emerald recognition glow' },
];

export type MascotExpression = 'smile' | 'neutral' | 'thinking' | 'attentive' | 'celebrate';

export interface MascotPoseTargets {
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
  torsoX: number;
  torsoY: number;
  headX: number;
  headY: number;
  headZ: number;
  browLift: number;
  browFurrow: number;
  expression: MascotExpression;
  // [thumb, index, middle, ring, pinky] curl: 0 = extended, 1.45 = curled
  rFingers: [number, number, number, number, number];
  lFingers: [number, number, number, number, number];
  rThumbAbduct?: number;
  lThumbAbduct?: number;
  rFingerSpread?: number;
  lFingerSpread?: number;
  accentMode: 'crimson' | 'pulse' | 'success';
}

export function getMascotStateTargets(state: MascotAnimationState, t: number): MascotPoseTargets {
  const breath = Math.sin(t * 1.45) * 0.014;
  const idleSway = Math.sin(t * 0.75) * 0.024;

  const base: MascotPoseTargets = {
    rShoulderZ: -0.12,
    rShoulderX: 0.03 + breath,
    rShoulderY: -0.04,
    rElbowX: -0.16,
    rWristX: 0,
    rWristY: Math.PI * 0.45,
    rWristZ: 0,
    lShoulderZ: 0.12,
    lShoulderX: 0.03 + breath,
    lShoulderY: 0.04,
    lElbowX: -0.16,
    lWristX: 0,
    lWristY: -Math.PI * 0.45,
    lWristZ: 0,
    torsoX: breath * 0.45,
    torsoY: idleSway * 0.4,
    headX: Math.sin(t * 0.9) * 0.015,
    headY: idleSway,
    headZ: 0,
    browLift: 0,
    browFurrow: 0,
    expression: 'smile',
    rFingers: [0.22, 0.25, 0.28, 0.32, 0.35],
    lFingers: [0.22, 0.25, 0.28, 0.32, 0.35],
    rThumbAbduct: 0.35,
    lThumbAbduct: 0.35,
    rFingerSpread: 0.05,
    lFingerSpread: 0.05,
    accentMode: 'crimson',
  };

  switch (state) {
    case 'idle':
      return base;

    case 'hello_wave':
      return {
        ...base,
        rShoulderZ: -0.44,
        rShoulderX: -0.35,
        rShoulderY: -0.14,
        rElbowX: -2.05,
        rWristY: Math.PI,
        rWristZ: Math.sin(t * 4.2) * 0.26,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.05],
        rThumbAbduct: 0.58,
        rFingerSpread: 0.15,
        headY: 0.07,
        headZ: -0.05,
        browLift: 0.004,
        expression: 'celebrate',
        accentMode: 'crimson',
      };

    case 'listening':
      return {
        ...base,
        rShoulderZ: -0.16,
        rShoulderX: -0.22,
        rElbowX: -0.78,
        rWristY: Math.PI * 0.45,
        lShoulderZ: 0.16,
        lShoulderX: -0.22,
        lElbowX: -0.78,
        lWristY: -Math.PI * 0.45,
        headX: -0.03,
        headY: Math.sin(t * 0.9) * 0.04,
        headZ: 0.09,
        browLift: 0.005,
        expression: 'attentive',
        rFingers: [0.35, 0.42, 0.45, 0.48, 0.52],
        lFingers: [0.35, 0.42, 0.45, 0.48, 0.52],
        accentMode: 'pulse',
      };

    case 'explaining': {
      const g1 = Math.sin(t * 2.6);
      const g2 = Math.cos(t * 2.6);
      return {
        ...base,
        rShoulderZ: -0.24 - g1 * 0.05,
        rShoulderX: -0.42,
        rShoulderY: 0.18,
        rElbowX: -1.35 + g1 * 0.16,
        rWristY: Math.PI * 0.65,
        rWristZ: g1 * 0.12,
        lShoulderZ: 0.24 + g2 * 0.05,
        lShoulderX: -0.38,
        lShoulderY: -0.18,
        lElbowX: -1.28 + g2 * 0.14,
        lWristY: -Math.PI * 0.65,
        lWristZ: -g2 * 0.12,
        torsoY: g1 * 0.045,
        headY: g1 * 0.06,
        headX: Math.sin(t * 2.0) * 0.04,
        browLift: 0.003,
        rFingers: [0.08, 0.06, 0.08, 0.12, 0.15],
        lFingers: [0.08, 0.06, 0.08, 0.12, 0.15],
        rFingerSpread: 0.11,
        lFingerSpread: 0.11,
        expression: 'smile',
        accentMode: 'crimson',
      };
    }

    case 'sign_mode': {
      const poise = Math.sin(t * 1.8) * 0.04;
      return {
        ...base,
        rShoulderZ: -0.22,
        rShoulderX: -0.46,
        rShoulderY: 0.24,
        rElbowX: -1.55 + poise,
        rWristY: Math.PI * 0.85,
        lShoulderZ: 0.22,
        lShoulderX: -0.46,
        lShoulderY: -0.24,
        lElbowX: -1.55 - poise,
        lWristY: -Math.PI * 0.85,
        headX: 0.02,
        browLift: 0.003,
        rFingers: [0.08, 0.05, 0.05, 0.05, 0.06],
        lFingers: [0.08, 0.05, 0.05, 0.05, 0.06],
        rFingerSpread: 0.1,
        lFingerSpread: 0.1,
        expression: 'attentive',
        accentMode: 'pulse',
      };
    }

    case 'ai_processing':
      return {
        ...base,
        rShoulderZ: -0.2,
        rShoulderX: -0.62,
        rShoulderY: 0.36,
        rElbowX: -2.02 + Math.sin(t * 2.2) * 0.04,
        rWristY: 0.3,
        rFingers: [0.22, 0.1, 1.38, 1.38, 1.38],
        rThumbAbduct: 0.42,
        lShoulderZ: 0.16,
        lShoulderX: -0.25,
        lElbowX: -1.1,
        lWristY: -Math.PI * 0.45,
        headX: -0.05,
        headY: Math.sin(t * 1.2) * 0.06,
        headZ: -0.07,
        browLift: 0.002,
        browFurrow: 0.08,
        expression: 'thinking',
        accentMode: 'pulse',
      };

    case 'success': {
      const bounce = Math.abs(Math.sin(t * 3.0)) * 0.05;
      return {
        ...base,
        rShoulderZ: -0.3,
        rShoulderX: -0.56,
        rShoulderY: 0.18,
        rElbowX: -1.58 - bounce,
        rWristY: Math.PI * 0.45,
        rFingers: [0.04, 1.45, 1.45, 1.45, 1.45],
        rThumbAbduct: 0.85,
        lShoulderZ: 0.18,
        lShoulderX: -0.18,
        lElbowX: -0.65,
        headX: Math.sin(t * 3.2) * 0.04,
        headZ: -0.04,
        browLift: 0.006,
        expression: 'celebrate',
        accentMode: 'success',
      };
    }
  }
}
