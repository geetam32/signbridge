import {
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
  type HandLandmarkerResult,
} from '@mediapipe/tasks-vision';
import type { FrameLandmarks, LandmarkPoint } from '../../types/sign';
import { estimateLightingScore, smoothLandmarks } from './landmarkProcessor';

class MediaPipeVisionService {
  private handLandmarker: HandLandmarker | null = null;
  private poseLandmarker: PoseLandmarker | null = null;
  private initPromise: Promise<void> | null = null;
  private lastLeft: LandmarkPoint[] | undefined;
  private lastRight: LandmarkPoint[] | undefined;
  private scratchCanvas: HTMLCanvasElement | null = null;
  public initError: string | null = null;

  async initialize(enablePose = false): Promise<boolean> {
    if (this.handLandmarker && (!enablePose || this.poseLandmarker)) {
      return true;
    }

    if (!this.initPromise) {
      this.initPromise = (async () => {
        try {
          this.initError = null;
          const vision = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
          );

          const createHand = async (delegate: 'GPU' | 'CPU') =>
            HandLandmarker.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath:
                  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
                delegate,
              },
              runningMode: 'VIDEO',
              numHands: 2,
              minHandDetectionConfidence: 0.5,
              minHandPresenceConfidence: 0.5,
              minTrackingConfidence: 0.5,
            });

          try {
            this.handLandmarker = await createHand('GPU');
          } catch {
            this.handLandmarker = await createHand('CPU');
          }

          if (enablePose) {
            const createPose = async (delegate: 'GPU' | 'CPU') =>
              PoseLandmarker.createFromOptions(vision, {
                baseOptions: {
                  modelAssetPath:
                    'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
                  delegate,
                },
                runningMode: 'VIDEO',
                numPoses: 1,
              });
            try {
              this.poseLandmarker = await createPose('GPU');
            } catch {
              this.poseLandmarker = await createPose('CPU');
            }
          }
        } catch (err) {
          this.initError =
            err instanceof Error
              ? err.message
              : 'Failed to load MediaPipe vision models. Check network or WebGL support.';
          this.handLandmarker = null;
          this.poseLandmarker = null;
        }
      })();
    }

    await this.initPromise;
    return this.handLandmarker !== null;
  }

  detectFrame(video: HTMLVideoElement, timestampMs: number, enablePose = false): FrameLandmarks | null {
    if (!this.handLandmarker || video.readyState < 2) {
      return null;
    }

    if (!this.scratchCanvas && typeof document !== 'undefined') {
      this.scratchCanvas = document.createElement('canvas');
    }

    const handResult: HandLandmarkerResult = this.handLandmarker.detectForVideo(video, timestampMs);

    let leftHand: LandmarkPoint[] | undefined;
    let rightHand: LandmarkPoint[] | undefined;
    const handedness: ('Left' | 'Right')[] = [];

    if (handResult.landmarks && handResult.handednesses) {
      handResult.landmarks.forEach((lmList, idx) => {
        const category = handResult.handednesses[idx]?.[0]?.categoryName;
        const pts: LandmarkPoint[] = lmList.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z }));
        if (category === 'Left') {
          leftHand = smoothLandmarks(this.lastLeft, pts);
          handedness.push('Left');
        } else {
          rightHand = smoothLandmarks(this.lastRight, pts);
          handedness.push('Right');
        }
      });
    }

    this.lastLeft = leftHand;
    this.lastRight = rightHand;

    let pose: LandmarkPoint[] | undefined;
    if (enablePose && this.poseLandmarker) {
      const poseResult = this.poseLandmarker.detectForVideo(video, timestampMs);
      if (poseResult.landmarks?.[0]) {
        pose = poseResult.landmarks[0].map((pt) => ({
          x: pt.x,
          y: pt.y,
          z: pt.z,
          visibility: pt.visibility,
        }));
      }
    }

    const lightingScore = this.scratchCanvas
      ? estimateLightingScore(video, this.scratchCanvas)
      : 60;

    return {
      timestamp: timestampMs,
      leftHand,
      rightHand,
      pose,
      handedness,
      lightingScore,
    };
  }

  resetSmoothing(): void {
    this.lastLeft = undefined;
    this.lastRight = undefined;
  }

  dispose(): void {
    this.handLandmarker?.close();
    this.poseLandmarker?.close();
    this.handLandmarker = null;
    this.poseLandmarker = null;
    this.initPromise = null;
  }
}

export const mediapipeService = new MediaPipeVisionService();
