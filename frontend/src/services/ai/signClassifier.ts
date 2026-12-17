import * as ort from 'onnxruntime-web';
import type {
  CalibratedSample,
  FrameLandmarks,
  LandmarkPoint,
  ModelMode,
  RecognitionResult,
  RecognitionStatus,
  SignPrediction,
} from '../../types/sign';
import {
  computeDtwDistance,
  computeMotionEnergy,
  cosineSimilarity,
  extractFrameFeatureVector,
} from './landmarkProcessor';
import {
  dist2D,
  dist3D,
  isFingerExtended,
  isThumbExtendedOut,
  predictAlphabetFromFrame,
  predictNumberFromFrame,
  selectActiveSigningHand,
} from './alphabetClassifier';

export interface SignClassifierAdapter {
  readonly mode: ModelMode;
  isReady(): boolean;
  predict(sequence: number[][]): Promise<SignPrediction[]>;
}

interface ModelMetadata {
  labels: string[];
  sequence_length?: number;
  feature_dim?: number;
}

/**
 * ONNX Runtime Web classifier for exported Python/scikit-learn or PyTorch LSTM/TCN models.
 */
export class OnnxSignClassifier implements SignClassifierAdapter {
  readonly mode: ModelMode = 'onnx';
  private session: ort.InferenceSession | null = null;
  private labels: string[] = [];
  private featureDim = 126;

  async load(modelUrl = '/models/asl_sign_classifier.onnx', metaUrl = '/models/model_metadata.json'): Promise<boolean> {
    try {
      const metaRes = await fetch(metaUrl);
      if (!metaRes.ok) return false;
      const meta = (await metaRes.json()) as ModelMetadata;
      this.labels = meta.labels || [];
      this.featureDim = meta.feature_dim || 126;

      const modelRes = await fetch(modelUrl, { method: 'HEAD' });
      if (!modelRes.ok) return false;

      this.session = await ort.InferenceSession.create(modelUrl, {
        executionProviders: ['wasm'],
      });
      return true;
    } catch {
      this.session = null;
      return false;
    }
  }

  isReady(): boolean {
    return this.session !== null && this.labels.length > 0;
  }

  async predict(sequence: number[][]): Promise<SignPrediction[]> {
    if (!this.session || sequence.length === 0) return [];

    // Pool sequence by averaging frames if static/MLP ONNX model expects [1, featureDim]
    const avgVec = new Float32Array(this.featureDim);
    for (const frame of sequence) {
      for (let i = 0; i < this.featureDim; i++) {
        avgVec[i] += (frame[i] ?? 0) / sequence.length;
      }
    }

    const inputName = this.session.inputNames[0];
    const tensor = new ort.Tensor('float32', avgVec, [1, this.featureDim]);
    const outputs = await this.session.run({ [inputName]: tensor });
    const outputName = this.session.outputNames[0];
    const probs = Array.from(outputs[outputName].data as Float32Array);

    // Softmax if logits
    const maxVal = Math.max(...probs);
    const exps = probs.map((v) => Math.exp(v - maxVal));
    const sumExp = exps.reduce((a, b) => a + b, 0) || 1;
    const normalized = exps.map((e) => e / sumExp);

    return normalized
      .map((conf, idx) => ({
        gloss: this.labels[idx] ?? `CLASS_${idx}`,
        confidence: conf,
        isUnknown: (this.labels[idx] ?? '').toUpperCase() === 'UNKNOWN',
        source: 'onnx' as const,
      }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3);
  }
}

/**
 * Personalized local classifier using cosine similarity + DTW over user-calibrated samples.
 */
export class PersonalizedKnnClassifier implements SignClassifierAdapter {
  readonly mode: ModelMode = 'calibrated-knn';
  private samples: CalibratedSample[] = [];

  setSamples(samples: CalibratedSample[]): void {
    this.samples = samples;
  }

  isReady(): boolean {
    return this.samples.length > 0;
  }

  async predict(sequence: number[][]): Promise<SignPrediction[]> {
    if (this.samples.length === 0 || sequence.length === 0) return [];

    const latestVec = sequence[sequence.length - 1];
    const scoresByGloss = new Map<string, number>();

    for (const sample of this.samples) {
      const cosSim = Math.max(0, cosineSimilarity(latestVec, sample.featureVector));
      let combinedScore = cosSim;

      if (sample.sequenceFrames.length > 1 && sequence.length > 1) {
        const dtwDist = computeDtwDistance(sequence.slice(-15), sample.sequenceFrames.slice(-15));
        const dtwSim = Math.exp(-dtwDist * 2.5);
        combinedScore = 0.45 * cosSim + 0.55 * dtwSim;
      }

      const prev = scoresByGloss.get(sample.gloss) ?? 0;
      if (combinedScore > prev) {
        scoresByGloss.set(sample.gloss, combinedScore);
      }
    }

    return Array.from(scoresByGloss.entries())
      .map(([gloss, confidence]) => ({
        gloss,
        confidence: Math.min(0.99, confidence),
        isUnknown: false,
        source: 'calibrated' as const,
      }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3);
  }
}

/**
 * Geometric hand-shape classifier using real 21-point MediaPipe landmarks.
 * Measures finger extension ratios relative to wrist (0) so basic static hand shapes
 * work out-of-the-box without requiring pre-trained ONNX weights.
 */
export class GeometricLandmarkClassifier {
  readonly mode: ModelMode = 'geometric-landmarks';

  predictFromFrame(frame: FrameLandmarks): SignPrediction[] {
    const activeLeft =
      frame.leftHand && frame.leftHand.length === 21 && frame.leftHand[0].y <= 0.78
        ? frame.leftHand
        : undefined;
    const activeRight =
      frame.rightHand && frame.rightHand.length === 21 && frame.rightHand[0].y <= 0.78
        ? frame.rightHand
        : undefined;

    // Two-handed gestures (only when BOTH hands are actively raised in signing space)
    if (activeLeft && activeRight) {
      const lThumb = isThumbExtendedOut(activeLeft);
      const rThumb = isThumbExtendedOut(activeRight);
      const leftOpen = [
        [8, 6, 5],
        [12, 10, 9],
        [16, 14, 13],
        [20, 18, 17],
      ].filter(([t, p, m]) => isFingerExtended(activeLeft, t, p, m)).length;
      const rightOpen = [
        [8, 6, 5],
        [12, 10, 9],
        [16, 14, 13],
        [20, 18, 17],
      ].filter(([t, p, m]) => isFingerExtended(activeRight, t, p, m)).length;

      const wristDist = dist2D(activeLeft[0], activeRight[0]);

      // Both hands open & close together -> BOOK / SCHOOL
      if (leftOpen >= 4 && rightOpen >= 4 && wristDist < 0.28) {
        return [
          { gloss: 'BOOK', confidence: 0.84, isUnknown: false, source: 'geometric' },
          { gloss: 'SCHOOL', confidence: 0.11, isUnknown: false, source: 'geometric' },
          { gloss: 'STOP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both hands open & apart -> WHAT (with question facial cue) or WANT
      if (leftOpen >= 3 && rightOpen >= 3) {
        if (frame.faceExpression?.label === 'question') {
          return [
            { gloss: 'WHAT', confidence: 0.86, isUnknown: false, source: 'geometric' },
            { gloss: 'WANT', confidence: 0.09, isUnknown: false, source: 'geometric' },
            { gloss: 'WHERE', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'WANT', confidence: 0.82, isUnknown: false, source: 'geometric' },
          { gloss: 'WHAT', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'SCHOOL', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both fists -> BUS / PAIN
      if (leftOpen === 0 && rightOpen === 0) {
        return [
          { gloss: 'BUS', confidence: 0.79, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.14, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.07, isUnknown: false, source: 'geometric' },
        ];
      }

      // One hand open + one hand fist (thumb up) -> HELP / STOP
      if ((leftOpen >= 3 && rightOpen <= 1) || (rightOpen >= 3 && leftOpen <= 1)) {
        if (lThumb || rThumb) {
          return [
            { gloss: 'HELP', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'STOP', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'DOCTOR', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'STOP', confidence: 0.81, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.13, isUnknown: false, source: 'geometric' },
          { gloss: 'LEARN', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      // Two-finger taps -> NAME / DOCTOR / PAIN
      if (leftOpen === 2 && rightOpen === 2) {
        return [
          { gloss: 'NAME', confidence: 0.82, isUnknown: false, source: 'geometric' },
          { gloss: 'DOCTOR', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      return [
        { gloss: 'PAIN', confidence: 0.78, isUnknown: false, source: 'geometric' },
        { gloss: 'HELP', confidence: 0.14, isUnknown: false, source: 'geometric' },
        { gloss: 'DOCTOR', confidence: 0.08, isUnknown: false, source: 'geometric' },
      ];
    }

    const primary = selectActiveSigningHand(frame);
    if (!primary) {
      return [
        { gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: 'geometric' },
      ];
    }

    const thumb = isThumbExtendedOut(primary);
    const index = isFingerExtended(primary, 8, 6, 5);
    const middle = isFingerExtended(primary, 12, 10, 9);
    const ring = isFingerExtended(primary, 16, 14, 13);
    const pinky = isFingerExtended(primary, 20, 18, 17);
    const wristY = primary[0].y;

    const thumbIndexDist = dist2D(primary[4], primary[8]);
    const palmSize = dist3D(primary[9], primary[0]) || 0.1;
    const isPinching = thumbIndexDist < palmSize * 0.42;
    const indexMiddleDist = dist2D(primary[8], primary[12]);

    // Pose-aware body location checks (temple/forehead -> KNOW, chest -> I)
    if (frame.pose && frame.pose.length > 12) {
      const tip = primary[8];
      const templeAnchors = [frame.pose[2], frame.pose[5], frame.pose[7], frame.pose[8]].filter(
        Boolean
      );
      const nearTemple = templeAnchors.some(
        (anchor) => Math.hypot(tip.x - anchor.x, tip.y - anchor.y) < 0.1
      );
      if (nearTemple && index && !pinky) {
        return [
          { gloss: 'KNOW', confidence: 0.88, isUnknown: false, source: 'geometric' },
          { gloss: 'HELLO', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'I', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }

      const leftShoulder = frame.pose[11];
      const rightShoulder = frame.pose[12];
      if (leftShoulder && rightShoulder) {
        const chestX = (leftShoulder.x + rightShoulder.x) / 2;
        const chestY = (leftShoulder.y + rightShoulder.y) / 2 + 0.05;
        const nearChest = Math.hypot(tip.x - chestX, tip.y - chestY) < 0.12;
        if (nearChest && index && !middle && !ring && !pinky) {
          return [
            { gloss: 'I', confidence: 0.87, isUnknown: false, source: 'geometric' },
            { gloss: 'YOU', confidence: 0.08, isUnknown: false, source: 'geometric' },
            { gloss: 'KNOW', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
      }
    }

    // 1. O / GOOD / PLEASE (thumb+index pinched, middle+ring+pinky extended)
    if (isPinching && middle && ring && pinky) {
      return [
        { gloss: 'GOOD', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'PLEASE', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'THANK_YOU', confidence: 0.06, isUnknown: false, source: 'geometric' },
      ];
    }

    // 2. FOOD (flattened O pinch near mouth/upper chest)
    if (isPinching && !middle && !ring && !pinky && wristY < 0.65) {
      return [
        { gloss: 'FOOD', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'NO', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'WATER', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 3. LOVE_YOU (ASL ILY: thumb + index + pinky)
    if (thumb && index && !middle && !ring && pinky) {
      return [
        { gloss: 'LOVE_YOU', confidence: 0.87, isUnknown: false, source: 'geometric' },
        { gloss: 'CALL', confidence: 0.08, isUnknown: false, source: 'geometric' },
        { gloss: 'HELLO', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 4. CALL (ASL Y handshape: thumb + pinky)
    if (thumb && !index && !middle && !ring && pinky) {
      return [
        { gloss: 'CALL', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'LOVE_YOU', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 5. NEED (hooked index finger, other fingers curled)
    if (
      !index &&
      !middle &&
      !ring &&
      !pinky &&
      dist3D(primary[6], primary[0]) > dist3D(primary[5], primary[0]) * 1.18 &&
      primary[8].y < primary[12].y - palmSize * 0.12
    ) {
      return [
        { gloss: 'NEED', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'YES', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'WANT', confidence: 0.06, isUnknown: false, source: 'geometric' },
      ];
    }

    // 6. Open palm (all 5 fingers) -> HELLO (upper), THANK_YOU (mid/lower)
    if (thumb && index && middle && ring && pinky) {
      if (wristY < 0.5) {
        return [
          { gloss: 'HELLO', confidence: 0.88, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'THANK_YOU', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'HELLO', confidence: 0.11, isUnknown: false, source: 'geometric' },
        { gloss: 'PLEASE', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 7. 4 fingers open (thumb tucked) -> PLEASE / THANK_YOU
    if (!thumb && index && middle && ring && pinky) {
      return [
        { gloss: 'PLEASE', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'THANK_YOU', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'HELLO', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 8. 3 fingers (index, middle, ring - ASL W) -> WATER
    if (index && middle && ring && !pinky) {
      return [
        { gloss: 'WATER', confidence: 0.87, isUnknown: false, source: 'geometric' },
        { gloss: 'PLEASE', confidence: 0.09, isUnknown: false, source: 'geometric' },
        { gloss: 'FOOD', confidence: 0.04, isUnknown: false, source: 'geometric' },
      ];
    }

    // 9. 2 fingers (index + middle) -> KNOW (temple/together) / NO (pinch) / NAME
    if (index && middle && !ring && !pinky) {
      if (indexMiddleDist < palmSize * 0.44 && (primary[8].y < 0.45 || wristY < 0.5)) {
        return [
          { gloss: 'KNOW', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'NO', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'NAME', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'NO', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'KNOW', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'NAME', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 10. 1 finger (index only) -> I (chest/horizontal), KNOW (temple-angled), WHERE (high upright), YOU
    if (!thumb && index && !middle && !ring && !pinky) {
      const dx = Math.abs(primary[8].x - primary[5].x);
      const dy = Math.abs(primary[8].y - primary[5].y);
      if (wristY > 0.54 || dx > dy * 1.15) {
        return [
          { gloss: 'I', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'YOU', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'WHERE', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (wristY < 0.44) {
        return [
          { gloss: 'WHERE', confidence: 0.84, isUnknown: false, source: 'geometric' },
          { gloss: 'KNOW', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'I', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'YOU', confidence: 0.83, isUnknown: false, source: 'geometric' },
        { gloss: 'I', confidence: 0.11, isUnknown: false, source: 'geometric' },
        { gloss: 'WHERE', confidence: 0.06, isUnknown: false, source: 'geometric' },
      ];
    }

    // 11. Thumbs Up (GOOD) / Thumbs Down (BAD)
    if (thumb && !index && !middle && !ring && !pinky) {
      const thumbTipY = primary[4].y;
      const thumbMcpY = primary[2].y;
      if (thumbTipY < thumbMcpY - 0.035) {
        return [
          { gloss: 'GOOD', confidence: 0.87, isUnknown: false, source: 'geometric' },
          { gloss: 'YES', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (thumbTipY > thumbMcpY + 0.035) {
        return [
          { gloss: 'BAD', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'NO', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'SORRY', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
    }

    // 12. Closed fist -> SORRY (chest) / YES (nod fist)
    if (!index && !middle && !ring && !pinky) {
      if (wristY > 0.6) {
        return [
          { gloss: 'SORRY', confidence: 0.83, isUnknown: false, source: 'geometric' },
          { gloss: 'YES', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'BATHROOM', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'YES', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'SORRY', confidence: 0.11, isUnknown: false, source: 'geometric' },
        { gloss: 'FOOD', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    return [
      { gloss: 'UNKNOWN', confidence: 0.38, isUnknown: true, source: 'geometric' },
      { gloss: 'FOOD', confidence: 0.25, isUnknown: false, source: 'geometric' },
      { gloss: 'PLEASE', confidence: 0.2, isUnknown: false, source: 'geometric' },
    ];
  }
}

export interface PipelineConfig {
  confidenceThreshold: number;
  unknownThreshold: number;
  duplicateCooldownMs: number;
  mode?: 'words' | 'asl-alphabets' | 'asl-numbers';
}

/**
 * Stateful real-time recognition pipeline:
 * handles temporal buffering, sign boundary detection, duplicate prevention, and confidence gating.
 */
export class RecognitionPipeline {
  private onnxClassifier = new OnnxSignClassifier();
  private calibratedClassifier = new PersonalizedKnnClassifier();
  private geometricClassifier = new GeometricLandmarkClassifier();
  private frameBuffer: number[][] = [];
  private indexTipTrail: LandmarkPoint[] = [];
  private pinkyTipTrail: LandmarkPoint[] = [];
  private prevFeatureVec: number[] | null = null;
  private lastAcceptedGloss: string | null = null;
  private lastAcceptedTime = 0;
  private voteWindow: string[] = [];
  private onnxChecked = false;

  async init(): Promise<void> {
    if (!this.onnxChecked) {
      this.onnxChecked = true;
      await this.onnxClassifier.load();
    }
  }

  updateCalibratedSamples(samples: CalibratedSample[]): void {
    this.calibratedClassifier.setSamples(samples);
  }

  getActiveModelMode(): ModelMode {
    if (this.onnxClassifier.isReady()) return 'onnx';
    if (this.calibratedClassifier.isReady()) return 'calibrated-knn';
    return 'geometric-landmarks';
  }

  async processFrame(
    frame: FrameLandmarks | null,
    fps: number,
    config: PipelineConfig
  ): Promise<RecognitionResult> {
    const start = performance.now();

    if (!frame || frame.handedness.length === 0) {
      this.frameBuffer = [];
      this.indexTipTrail = [];
      this.pinkyTipTrail = [];
      this.prevFeatureVec = null;
      this.voteWindow = [];
      return {
        status: 'waiting_for_hands',
        topPredictions: [],
        acceptedGloss: null,
        detectedHands: 0,
        handedness: [],
        latencyMs: Math.round(performance.now() - start),
        fps,
        modelAvailable: this.getActiveModelMode() !== 'unavailable',
        modelMode: this.getActiveModelMode(),
        message: 'Show one or both hands clearly in front of the camera.',
      };
    }

    const primaryHand = frame.rightHand || frame.leftHand;
    if (primaryHand && primaryHand.length === 21) {
      this.indexTipTrail.push(primaryHand[8]);
      this.pinkyTipTrail.push(primaryHand[20]);
      if (this.indexTipTrail.length > 20) this.indexTipTrail.shift();
      if (this.pinkyTipTrail.length > 20) this.pinkyTipTrail.shift();
    }

    const vec = extractFrameFeatureVector(frame);
    const motion = computeMotionEnergy(this.prevFeatureVec, vec);
    this.prevFeatureVec = vec;

    this.frameBuffer.push(vec);
    if (this.frameBuffer.length > 24) {
      this.frameBuffer.shift();
    }

    // Reject high-speed transition spikes while allowing dynamic ASL gestures (e.g., HELLO, THANK_YOU, J, Z)
    if (motion > 0.25) {
      this.voteWindow = [];
      return {
        status: 'detecting',
        topPredictions: [],
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs: Math.round(performance.now() - start),
        fps,
        modelAvailable: this.getActiveModelMode() !== 'unavailable',
        modelMode: this.getActiveModelMode(),
        faceExpression: frame.faceExpression,
        message: 'Moving rapidly between signs — hold or complete gesture cleanly to accept.',
      };
    }

    const activeMode = this.getActiveModelMode();
    if (activeMode === 'unavailable') {
      return {
        status: 'detecting',
        topPredictions: [],
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs: Math.round(performance.now() - start),
        fps,
        modelAvailable: false,
        modelMode: 'unavailable',
        message:
          'Hand landmarks active. No trained ONNX weights or personal calibration samples loaded yet.',
      };
    }

    if (this.frameBuffer.length < 3) {
      return {
        status: 'processing',
        topPredictions: [],
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs: Math.round(performance.now() - start),
        fps,
        modelAvailable: true,
        modelMode: activeMode,
        message: 'Buffering landmark sequence...',
      };
    }

    let predictions: SignPrediction[];
    const useAslAlphabets = config.mode === 'asl-alphabets';
    const useAslNumbers = config.mode === 'asl-numbers';

    if (useAslAlphabets) {
      predictions = predictAlphabetFromFrame(frame, {
        indexTips: this.indexTipTrail,
        pinkyTips: this.pinkyTipTrail,
      });
    } else if (useAslNumbers) {
      predictions = predictNumberFromFrame(frame);
    } else if (activeMode === 'onnx') {
      predictions = await this.onnxClassifier.predict(this.frameBuffer);
    } else if (activeMode === 'calibrated-knn') {
      const calibratedPreds = await this.calibratedClassifier.predict(this.frameBuffer);
      const geometricPreds = this.geometricClassifier.predictFromFrame(frame);
      const topCal = calibratedPreds[0];
      predictions =
        topCal && topCal.confidence >= Math.max(config.confidenceThreshold, 0.78)
          ? calibratedPreds
          : geometricPreds;
    } else {
      predictions = this.geometricClassifier.predictFromFrame(frame);
    }

    const latencyMs = Math.round(performance.now() - start);
    const top = predictions[0];

    if (!top || top.isUnknown || top.confidence < config.unknownThreshold) {
      this.voteWindow = [];
      return {
        status: 'unknown_sign',
        topPredictions: predictions,
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs,
        fps,
        modelAvailable: true,
        modelMode: activeMode,
        message: useAslAlphabets
          ? 'Show one clear handshape in front of the camera for official one-handed ASL A–Z fingerspelling.'
          : useAslNumbers
            ? 'Show one clear handshape in front of the camera for ASL numbers 1–10 (or 0).'
            : 'Unknown or unsupported ASL sign. Please repeat or select manually.',
      };
    }

    if (top.confidence < config.confidenceThreshold) {
      this.voteWindow = [];
      return {
        status: 'low_confidence',
        topPredictions: predictions,
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs,
        fps,
        modelAvailable: true,
        modelMode: activeMode,
        message: 'Uncertain prediction — please repeat the sign or choose from top 3.',
      };
    }

    // Majority-vote sliding window (accept when >= 4 of last 6 frames agree, tolerant of 1-frame flicker)
    this.voteWindow.push(top.gloss);
    if (this.voteWindow.length > 6) {
      this.voteWindow.shift();
    }
    const votes = this.voteWindow.filter((g) => g === top.gloss).length;

    const REQUIRED_VOTES = 4;
    const INTER_SIGN_COOLDOWN_MS = 950;
    const now = Date.now();
    let acceptedGloss: string | null = null;
    const status: RecognitionStatus = 'recognized';

    const sameSignCooling =
      this.lastAcceptedGloss === top.gloss &&
      now - this.lastAcceptedTime < config.duplicateCooldownMs;
    const interSignCooling = now - this.lastAcceptedTime < INTER_SIGN_COOLDOWN_MS;

    if (votes >= REQUIRED_VOTES && !sameSignCooling && !interSignCooling) {
      acceptedGloss = top.gloss;
      this.lastAcceptedGloss = top.gloss;
      this.lastAcceptedTime = now;
      this.voteWindow = [];
    }

    return {
      status,
      topPredictions: predictions,
      acceptedGloss,
      detectedHands: frame.handedness.length,
      handedness: frame.handedness,
      latencyMs,
      fps,
      modelAvailable: true,
      modelMode: activeMode,
      faceExpression: frame.faceExpression,
    };
  }

  reset(): void {
    this.frameBuffer = [];
    this.indexTipTrail = [];
    this.pinkyTipTrail = [];
    this.prevFeatureVec = null;
    this.lastAcceptedGloss = null;
    this.lastAcceptedTime = 0;
    this.voteWindow = [];
  }
}

export const recognitionPipeline = new RecognitionPipeline();
