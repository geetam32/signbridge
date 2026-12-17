import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
  type HandLandmarkerResult,
} from '@mediapipe/tasks-vision';
import type { FaceExpressionSignals, FrameLandmarks, LandmarkPoint } from '../../types/sign';
import { estimateLightingScore, smoothLandmarks } from './landmarkProcessor';

class MediaPipeVisionService {
  private handLandmarker: HandLandmarker | null = null;
  private poseLandmarker: PoseLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;
  private initPromise: Promise<void> | null = null;
  private lastLeft: LandmarkPoint[] | undefined;
  private lastRight: LandmarkPoint[] | undefined;
  private lastPose: LandmarkPoint[] | undefined;
  private lastExpression: FaceExpressionSignals | undefined;
  private frameIndex = 0;
  private scratchCanvas: HTMLCanvasElement | null = null;
  public initError: string | null = null;

  async initialize(enablePoseAndFace = false): Promise<boolean> {
    if (this.handLandmarker && (!enablePoseAndFace || (this.poseLandmarker && this.faceLandmarker))) {
      return true;
    }

    if (this.handLandmarker && enablePoseAndFace && (!this.poseLandmarker || !this.faceLandmarker)) {
      this.initPromise = null;
    }

    if (!this.initPromise) {
      this.initPromise = (async () => {
        try {
          this.initError = null;
          const vision = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
          );

          if (!this.handLandmarker) {
            const createHand = async (delegate: 'GPU' | 'CPU') =>
              HandLandmarker.createFromOptions(vision, {
                baseOptions: {
                  modelAssetPath:
                    'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
                  delegate,
                },
                runningMode: 'VIDEO',
                numHands: 2,
                minHandDetectionConfidence: 0.45,
                minHandPresenceConfidence: 0.45,
                minTrackingConfidence: 0.45,
              });

            try {
              this.handLandmarker = await createHand('GPU');
            } catch {
              this.handLandmarker = await createHand('CPU');
            }
          }

          if (enablePoseAndFace) {
            if (!this.poseLandmarker) {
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
                try {
                  this.poseLandmarker = await createPose('CPU');
                } catch {
                  this.poseLandmarker = null;
                }
              }
            }

            if (!this.faceLandmarker) {
              const createFace = async (delegate: 'GPU' | 'CPU') =>
                FaceLandmarker.createFromOptions(vision, {
                  baseOptions: {
                    modelAssetPath:
                      'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
                    delegate,
                  },
                  runningMode: 'VIDEO',
                  numFaces: 1,
                  outputFaceBlendshapes: true,
                });
              try {
                this.faceLandmarker = await createFace('GPU');
              } catch {
                try {
                  this.faceLandmarker = await createFace('CPU');
                } catch {
                  this.faceLandmarker = null;
                }
              }
            }
          }
        } catch (err) {
          this.initError =
            err instanceof Error
              ? err.message
              : 'Failed to load MediaPipe vision models. Check network or WebGL support.';
          this.handLandmarker = null;
          this.poseLandmarker = null;
          this.faceLandmarker = null;
        }
      })();
    }

    await this.initPromise;
    return this.handLandmarker !== null;
  }

  private extractExpression(video: HTMLVideoElement, timestampMs: number): FaceExpressionSignals | undefined {
    if (!this.faceLandmarker) return undefined;
    try {
      const faceResult = this.faceLandmarker.detectForVideo(video, timestampMs);
      const cats = faceResult.faceBlendshapes?.[0]?.categories;
      if (!cats || cats.length === 0) return undefined;

      const score = (name: string) =>
        cats.find((c) => c.categoryName === name)?.score ?? 0;

      const browRaise = Math.max(
        score('browInnerUp'),
        (score('browOuterUpLeft') + score('browOuterUpRight')) / 2
      );
      const browFurrow = (score('browDownLeft') + score('browDownRight')) / 2;
      const smile = (score('mouthSmileLeft') + score('mouthSmileRight')) / 2;
      const jawOpen = score('jawOpen');

      let label: FaceExpressionSignals['label'] = 'neutral';
      if (browRaise > 0.38) {
        label = 'question';
      } else if (browFurrow > 0.34) {
        label = 'concern';
      } else if (smile > 0.36) {
        label = 'affirmative';
      }

      return { browRaise, browFurrow, smile, jawOpen, label };
    } catch {
      return undefined;
    }
  }

  detectFrame(video: HTMLVideoElement, timestampMs: number, enablePoseAndFace = false): FrameLandmarks | null {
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
        if (category === 'Left' && !leftHand) {
          leftHand = smoothLandmarks(this.lastLeft, pts, 0.68);
          handedness.push('Left');
        } else if (!rightHand) {
          rightHand = smoothLandmarks(this.lastRight, pts, 0.68);
          handedness.push('Right');
        } else if (!leftHand) {
          leftHand = smoothLandmarks(this.lastLeft, pts, 0.68);
          handedness.push('Left');
        }
      });
    }

    this.lastLeft = leftHand;
    this.lastRight = rightHand;
    this.frameIndex += 1;

    // Run Pose and Face every 3rd frame so HandLandmarker maintains smooth real-time FPS
    if (enablePoseAndFace && (this.frameIndex % 3 === 1 || !this.lastPose)) {
      if (this.poseLandmarker) {
        const poseResult = this.poseLandmarker.detectForVideo(video, timestampMs);
        if (poseResult.landmarks?.[0]) {
          this.lastPose = poseResult.landmarks[0].map((pt) => ({
            x: pt.x,
            y: pt.y,
            z: pt.z,
            visibility: pt.visibility,
          }));
        }
      }
      if (this.faceLandmarker) {
        this.lastExpression = this.extractExpression(video, timestampMs);
      }
    }

    const pose = enablePoseAndFace ? this.lastPose : undefined;
    const faceExpression = enablePoseAndFace ? this.lastExpression : undefined;

    const lightingScore = this.scratchCanvas
      ? estimateLightingScore(video, this.scratchCanvas)
      : 60;

    return {
      timestamp: timestampMs,
      leftHand,
      rightHand,
      pose,
      faceExpression,
      handedness,
      lightingScore,
    };
  }

  resetSmoothing(): void {
    this.lastLeft = undefined;
    this.lastRight = undefined;
    this.lastPose = undefined;
    this.lastExpression = undefined;
    this.frameIndex = 0;
  }

  dispose(): void {
    this.handLandmarker?.close();
    this.poseLandmarker?.close();
    this.faceLandmarker?.close();
    this.handLandmarker = null;
    this.poseLandmarker = null;
    this.faceLandmarker = null;
    this.initPromise = null;
  }
}

export const mediapipeService = new MediaPipeVisionService();
