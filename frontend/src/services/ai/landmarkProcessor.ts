import type { FrameLandmarks, LandmarkPoint } from '../../types/sign';

export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [0, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [0, 13], [13, 14], [14, 15], [15, 16],// Ring
  [0, 17], [17, 18], [18, 19], [19, 20],// Pinky
  [5, 9], [9, 13], [13, 17],            // Palm
];

/**
 * Normalize 21 hand landmarks relative to wrist (index 0) and palm scale (wrist -> middle MCP 9).
 */
export function normalizeHandLandmarks(landmarks: LandmarkPoint[]): number[] {
  if (landmarks.length !== 21) return new Array(63).fill(0);

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const dx = middleMcp.x - wrist.x;
  const dy = middleMcp.y - wrist.y;
  const dz = middleMcp.z - wrist.z;
  const palmScale = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;

  const features: number[] = [];
  for (const pt of landmarks) {
    features.push(
      (pt.x - wrist.x) / palmScale,
      (pt.y - wrist.y) / palmScale,
      (pt.z - wrist.z) / palmScale
    );
  }
  return features;
}

/**
 * Combine left and right normalized hand landmarks into a fixed 126-D feature vector.
 */
export function extractFrameFeatureVector(frame: FrameLandmarks): number[] {
  const leftVec = frame.leftHand
    ? normalizeHandLandmarks(frame.leftHand)
    : new Array(63).fill(0);
  const rightVec = frame.rightHand
    ? normalizeHandLandmarks(frame.rightHand)
    : new Array(63).fill(0);
  return [...leftVec, ...rightVec];
}

/**
 * Exponential moving average smoothing for landmarks to reduce frame-to-frame jitter.
 */
export function smoothLandmarks(
  prev: LandmarkPoint[] | undefined,
  curr: LandmarkPoint[] | undefined,
  alpha = 0.55
): LandmarkPoint[] | undefined {
  if (!curr) return undefined;
  if (!prev || prev.length !== curr.length) return curr;

  return curr.map((pt, i) => ({
    x: alpha * pt.x + (1 - alpha) * prev[i].x,
    y: alpha * pt.y + (1 - alpha) * prev[i].y,
    z: alpha * pt.z + (1 - alpha) * prev[i].z,
    visibility: pt.visibility,
  }));
}

/**
 * Compute average Euclidean displacement between two consecutive feature vectors.
 */
export function computeMotionEnergy(prevVec: number[] | null, currVec: number[]): number {
  if (!prevVec || prevVec.length !== currVec.length) return 0;
  let sumSq = 0;
  for (let i = 0; i < currVec.length; i++) {
    const diff = currVec[i] - prevVec[i];
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq / currVec.length);
}

/**
 * Cosine similarity between two equal-length feature vectors.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 1e-8 ? dot / denom : 0;
}

/**
 * Dynamic Time Warping (DTW) distance between two landmark sequences.
 * Used for dynamic gesture comparison in calibration & learning coach.
 */
export function computeDtwDistance(seqA: number[][], seqB: number[][]): number {
  const n = seqA.length;
  const m = seqB.length;
  if (n === 0 || m === 0) return Infinity;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array(m + 1).fill(Infinity)
  );
  dp[0][0] = 0;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      let dist = 0;
      const a = seqA[i - 1];
      const b = seqB[j - 1];
      for (let k = 0; k < a.length; k++) {
        const d = a[k] - (b[k] ?? 0);
        dist += d * d;
      }
      const cost = Math.sqrt(dist / Math.max(1, a.length));
      dp[i][j] = cost + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }

  return dp[n][m] / (n + m);
}

/**
 * Estimate frame brightness (0-100) from a canvas 2D context by sampling pixels.
 */
export function estimateLightingScore(
  video: HTMLVideoElement,
  scratchCanvas: HTMLCanvasElement
): number {
  if (video.videoWidth === 0 || video.videoHeight === 0) return 50;
  const w = 64;
  const h = 48;
  scratchCanvas.width = w;
  scratchCanvas.height = h;
  const ctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 50;

  ctx.drawImage(video, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  let totalLuma = 0;
  const pixelCount = w * h;
  for (let i = 0; i < data.length; i += 4) {
    totalLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  const avgLuma = totalLuma / pixelCount;
  return Math.round((avgLuma / 255) * 100);
}
