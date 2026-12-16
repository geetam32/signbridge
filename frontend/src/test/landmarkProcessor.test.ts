import { describe, expect, it } from 'vitest';
import {
  computeDtwDistance,
  cosineSimilarity,
  normalizeHandLandmarks,
} from '../services/ai/landmarkProcessor';

describe('landmarkProcessor', () => {
  it('normalizes 21 hand landmarks relative to wrist and palm scale', () => {
    const pts = Array.from({ length: 21 }, (_, i) => ({
      x: 0.5 + i * 0.01,
      y: 0.5 + i * 0.01,
      z: 0,
    }));
    const vec = normalizeHandLandmarks(pts);
    expect(vec).toHaveLength(63);
    // Wrist (index 0) should be (0, 0, 0)
    expect(vec[0]).toBeCloseTo(0);
    expect(vec[1]).toBeCloseTo(0);
    expect(vec[2]).toBeCloseTo(0);
  });

  it('computes high cosine similarity for identical vectors and low DTW distance', () => {
    const a = [1, 0, 1, 0];
    expect(cosineSimilarity(a, a)).toBeCloseTo(1);
    expect(computeDtwDistance([a, a], [a, a])).toBeCloseTo(0);
  });
});
