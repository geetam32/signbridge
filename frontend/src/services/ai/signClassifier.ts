import * as ort from 'onnxruntime-web';
import type {
  CalibratedSample,
  FrameLandmarks,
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

  async load(modelUrl = '/models/isl_sign_classifier.onnx', metaUrl = '/models/model_metadata.json'): Promise<boolean> {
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

  private isFingerExtended(hand: { x: number; y: number; z: number }[], tipIdx: number, pipIdx: number): boolean {
    const wrist = hand[0];
    const tip = hand[tipIdx];
    const pip = hand[pipIdx];
    const dTip = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
    const dPip = Math.hypot(pip.x - wrist.x, pip.y - wrist.y);
    return dTip > dPip * 1.12;
  }

  private isThumbExtended(hand: { x: number; y: number; z: number }[]): boolean {
    const pinkyMcp = hand[17];
    const thumbTip = hand[4];
    const thumbIp = hand[3];
    const dTip = Math.hypot(thumbTip.x - pinkyMcp.x, thumbTip.y - pinkyMcp.y);
    const dIp = Math.hypot(thumbIp.x - pinkyMcp.x, thumbIp.y - pinkyMcp.y);
    return dTip > dIp * 1.1;
  }

  predictFromFrame(frame: FrameLandmarks): SignPrediction[] {
    const primary = frame.rightHand || frame.leftHand;
    if (!primary || primary.length !== 21) return [];

    // Two-handed gestures
    if (frame.leftHand && frame.rightHand) {
      const lThumb = this.isThumbExtended(frame.leftHand);
      const rThumb = this.isThumbExtended(frame.rightHand);
      const leftOpen = [8, 12, 16, 20].filter((t, i) =>
        this.isFingerExtended(frame.leftHand!, t, [6, 10, 14, 18][i])
      ).length;
      const rightOpen = [8, 12, 16, 20].filter((t, i) =>
        this.isFingerExtended(frame.rightHand!, t, [6, 10, 14, 18][i])
      ).length;

      const wristDist = Math.hypot(
        frame.leftHand[0].x - frame.rightHand[0].x,
        frame.leftHand[0].y - frame.rightHand[0].y
      );

      // Both hands open & close together -> BOOK / SCHOOL
      if (leftOpen >= 4 && rightOpen >= 4 && wristDist < 0.25) {
        return [
          { gloss: 'BOOK', confidence: 0.84, isUnknown: false, source: 'geometric' },
          { gloss: 'SCHOOL', confidence: 0.11, isUnknown: false, source: 'geometric' },
          { gloss: 'STOP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both hands open & apart -> WANT / WHAT
      if (leftOpen >= 3 && rightOpen >= 3) {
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
          { gloss: 'B', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      return [
        { gloss: 'PAIN', confidence: 0.78, isUnknown: false, source: 'geometric' },
        { gloss: 'A', confidence: 0.14, isUnknown: false, source: 'geometric' },
        { gloss: 'HELP', confidence: 0.08, isUnknown: false, source: 'geometric' },
      ];
    }

    const thumb = this.isThumbExtended(primary);
    const index = this.isFingerExtended(primary, 8, 6);
    const middle = this.isFingerExtended(primary, 12, 10);
    const ring = this.isFingerExtended(primary, 16, 14);
    const pinky = this.isFingerExtended(primary, 20, 18);
    const wristY = primary[0].y; // 0 = top of frame, 1 = bottom

    // Thumb-index pinch distance (for 0 / O / C)
    const thumbIndexDist = Math.hypot(primary[4].x - primary[8].x, primary[4].y - primary[8].y);
    const palmSize = Math.hypot(primary[9].x - primary[0].x, primary[9].y - primary[0].y) || 0.1;
    const isPinching = thumbIndexDist < palmSize * 0.45;

    // 1. O / OK sign (thumb+index pinched, middle+ring+pinky extended)
    if (isPinching && middle && ring && pinky) {
      return [
        { gloss: 'O', confidence: 0.86, isUnknown: false, source: 'geometric' },
        { gloss: 'GOOD', confidence: 0.09, isUnknown: false, source: 'geometric' },
        { gloss: '0', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 2. Number 0 (thumb+index pinched, other fingers curled)
    if (isPinching && !middle && !ring && !pinky) {
      return [
        { gloss: '0', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'O', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'C', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 3. LOVE_YOU (thumb + index + pinky)
    if (thumb && index && !middle && !ring && pinky) {
      return [
        { gloss: 'LOVE_YOU', confidence: 0.87, isUnknown: false, source: 'geometric' },
        { gloss: 'CALL', confidence: 0.08, isUnknown: false, source: 'geometric' },
        { gloss: 'L', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 4. CALL / NEED (thumb + pinky only)
    if (thumb && !index && !middle && !ring && pinky) {
      return [
        { gloss: 'CALL', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'NEED', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'LOVE_YOU', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 5. Number 6 (pinky only extended)
    if (!thumb && !index && !middle && !ring && pinky) {
      return [
        { gloss: '6', confidence: 0.86, isUnknown: false, source: 'geometric' },
        { gloss: 'CALL', confidence: 0.09, isUnknown: false, source: 'geometric' },
        { gloss: 'I', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 6. Letter L (thumb + index only)
    if (thumb && index && !middle && !ring && !pinky) {
      return [
        { gloss: 'L', confidence: 0.86, isUnknown: false, source: 'geometric' },
        { gloss: '1', confidence: 0.09, isUnknown: false, source: 'geometric' },
        { gloss: 'I', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 7. Number 8 (thumb + index + middle)
    if (thumb && index && middle && !ring && !pinky) {
      return [
        { gloss: '8', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'NO', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: '2', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 8. Open palm (all 5 fingers) -> HELLO (upper), 5 / THANK_YOU (mid/lower)
    if (thumb && index && middle && ring && pinky) {
      if (wristY < 0.48) {
        return [
          { gloss: 'HELLO', confidence: 0.88, isUnknown: false, source: 'geometric' },
          { gloss: '5', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'THANK_YOU', confidence: 0.83, isUnknown: false, source: 'geometric' },
        { gloss: '5', confidence: 0.12, isUnknown: false, source: 'geometric' },
        { gloss: 'HELLO', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 9. 4 fingers open (thumb tucked) -> 4 / PLEASE
    if (!thumb && index && middle && ring && pinky) {
      if (wristY > 0.58) {
        return [
          { gloss: 'PLEASE', confidence: 0.83, isUnknown: false, source: 'geometric' },
          { gloss: '4', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: '4', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'PLEASE', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: '5', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 10. 3 fingers (index, middle, ring) -> WATER (near chin/upper) or 3 (mid/lower)
    if (index && middle && ring && !pinky) {
      if (wristY < 0.52) {
        return [
          { gloss: 'WATER', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: '3', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: '3', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'WATER', confidence: 0.11, isUnknown: false, source: 'geometric' },
        { gloss: '2', confidence: 0.04, isUnknown: false, source: 'geometric' },
      ];
    }

    // 11. 2 fingers (index + middle, thumb tucked) -> 2 / NO
    if (!thumb && index && middle && !ring && !pinky) {
      return [
        { gloss: '2', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'NO', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: '1', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 12. 1 finger (index only) -> WHERE (high) / I (chest) / 1
    if (!thumb && index && !middle && !ring && !pinky) {
      if (wristY < 0.42) {
        return [
          { gloss: 'WHERE', confidence: 0.82, isUnknown: false, source: 'geometric' },
          { gloss: '1', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'I', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: '1', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'I', confidence: 0.11, isUnknown: false, source: 'geometric' },
        { gloss: 'YOU', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 13. Thumbs Up (GOOD) / Thumbs Down (BAD / 9)
    if (thumb && !index && !middle && !ring && !pinky) {
      const thumbTipY = primary[4].y;
      const thumbMcpY = primary[2].y;
      if (thumbTipY < thumbMcpY - 0.04) {
        return [
          { gloss: 'GOOD', confidence: 0.87, isUnknown: false, source: 'geometric' },
          { gloss: 'YES', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (thumbTipY > thumbMcpY + 0.04) {
        return [
          { gloss: 'BAD', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: '9', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'NO', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
    }

    // 14. Closed fist -> YES / SORRY
    if (!index && !middle && !ring && !pinky) {
      if (wristY > 0.65) {
        return [
          { gloss: 'SORRY', confidence: 0.81, isUnknown: false, source: 'geometric' },
          { gloss: 'YES', confidence: 0.13, isUnknown: false, source: 'geometric' },
          { gloss: 'BATHROOM', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'YES', confidence: 0.82, isUnknown: false, source: 'geometric' },
        { gloss: 'FOOD', confidence: 0.12, isUnknown: false, source: 'geometric' },
        { gloss: 'SORRY', confidence: 0.06, isUnknown: false, source: 'geometric' },
      ];
    }

    // Unclear / partial finger shape -> low confidence so error recovery triggers
    return [
      { gloss: 'UNKNOWN', confidence: 0.38, isUnknown: true, source: 'geometric' },
      { gloss: 'C', confidence: 0.31, isUnknown: false, source: 'geometric' },
      { gloss: 'FOOD', confidence: 0.22, isUnknown: false, source: 'geometric' },
    ];
  }
}

export interface PipelineConfig {
  confidenceThreshold: number;
  unknownThreshold: number;
  duplicateCooldownMs: number;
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
  private prevFeatureVec: number[] | null = null;
  private lastAcceptedGloss: string | null = null;
  private lastAcceptedTime = 0;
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
      this.prevFeatureVec = null;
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

    const vec = extractFrameFeatureVector(frame);
    const motion = computeMotionEnergy(this.prevFeatureVec, vec);
    this.prevFeatureVec = vec;

    this.frameBuffer.push(vec);
    if (this.frameBuffer.length > 24) {
      this.frameBuffer.shift();
    }

    // Background / excessive erratic movement rejection
    if (motion > 0.45) {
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
        message: 'Rapid movement detected — hold the sign steadily for recognition.',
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

    if (this.frameBuffer.length < 6) {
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
        message: 'Buffering temporal landmark sequence...',
      };
    }

    const predictions =
      activeMode === 'onnx'
        ? await this.onnxClassifier.predict(this.frameBuffer)
        : activeMode === 'calibrated-knn'
          ? await this.calibratedClassifier.predict(this.frameBuffer)
          : this.geometricClassifier.predictFromFrame(frame);

    const latencyMs = Math.round(performance.now() - start);
    const top = predictions[0];

    if (!top || top.isUnknown || top.confidence < config.unknownThreshold) {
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
        message: 'Unknown or unsupported sign. Please repeat or select manually.',
      };
    }

    if (top.confidence < config.confidenceThreshold) {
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

    // Duplicate sign prevention within cooldown window
    const now = Date.now();
    let acceptedGloss: string | null = top.gloss;
    let status: RecognitionStatus = 'recognized';
    if (
      this.lastAcceptedGloss === top.gloss &&
      now - this.lastAcceptedTime < config.duplicateCooldownMs
    ) {
      acceptedGloss = null;
    } else {
      this.lastAcceptedGloss = top.gloss;
      this.lastAcceptedTime = now;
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
    };
  }

  reset(): void {
    this.frameBuffer = [];
    this.prevFeatureVec = null;
    this.lastAcceptedGloss = null;
    this.lastAcceptedTime = 0;
  }
}

export const recognitionPipeline = new RecognitionPipeline();
