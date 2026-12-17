import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Maximize2,
  Minimize2,
  RefreshCw,
  SunDim,
  Video,
} from 'lucide-react';
import { mediapipeService } from '../../services/ai/mediapipeService';
import { HAND_CONNECTIONS } from '../../services/ai/landmarkProcessor';
import type { FrameLandmarks, LandmarkPoint } from '../../types/sign';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface WebcamSignCanvasProps {
  onFrameLandmarks?: (frame: FrameLandmarks | null, fps: number) => void;
  onCameraStateChange?: (active: boolean) => void;
  compact?: boolean;
}

export const WebcamSignCanvas: React.FC<WebcamSignCanvasProps> = ({
  onFrameLandmarks,
  onCameraStateChange,
  compact = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lightingScore, setLightingScore] = useState<number>(75);
  const [handsCount, setHandsCount] = useState<number>(0);

  const { recognition, updatePrivacy } = useSettingsStore();

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    mediapipeService.resetSmoothing();
    setIsActive(false);
    setHandsCount(0);
    onCameraStateChange?.(false);
  }, [onCameraStateChange]);

  const drawHand = (
    ctx: CanvasRenderingContext2D,
    landmarks: LandmarkPoint[],
    width: number,
    height: number,
    color: string,
    pulsePhase: number
  ) => {
    ctx.save();
    ctx.shadowColor = '#D6A84F';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const p1 = landmarks[startIdx];
      const p2 = landmarks[endIdx];
      if (!p1 || !p2) continue;
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.stroke();
    }

    const keyJoints = new Set([0, 4, 8, 12, 16, 20]);
    const pulse = (Math.sin(pulsePhase) + 1) * 0.5;
    landmarks.forEach((pt, idx) => {
      const x = pt.x * width;
      const y = pt.y * height;
      if (keyJoints.has(idx)) {
        ctx.beginPath();
        ctx.arc(x, y, 6.5 + pulse * 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(214, 168, 79, ${0.24 + pulse * 0.2})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, y, keyJoints.has(idx) ? 4.4 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#D6A84F';
      ctx.fill();
      ctx.strokeStyle = '#EAD9A6';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
    ctx.restore();
  };

  const startCamera = useCallback(
    async (deviceId?: string) => {
      setPermissionError(null);
      setIsLoadingModel(true);

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera API is not supported in this browser or insecure context.');
        }

        const constraints: MediaStreamConstraints = {
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;
        updatePrivacy({ cameraConsentGranted: true });

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        setDevices(allDevices.filter((d) => d.kind === 'videoinput'));

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        await mediapipeService.initialize(recognition.enablePoseTracking);
        if (mediapipeService.initError) {
          setPermissionError(
            `Camera active, but MediaPipe vision model failed to load: ${mediapipeService.initError}`
          );
        }

        setIsActive(true);
        onCameraStateChange?.(true);
      } catch (err) {
        const message =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Camera permission was denied. Please allow camera access in your browser settings or use manual/typed input.'
            : err instanceof Error
              ? err.message
              : 'Unable to access camera.';
        setPermissionError(message);
        stopCamera();
      } finally {
        setIsLoadingModel(false);
      }
    },
    [onCameraStateChange, recognition.enablePoseTracking, stopCamera, updatePrivacy]
  );

  useEffect(() => {
    if (!isActive) return;

    let frameCounter = 0;
    let fpsWindowStart = performance.now();
    let currentFps = 0;

    const loop = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState >= 2) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        const now = performance.now();
        frameCounter++;
        if (now - fpsWindowStart >= 1000) {
          currentFps = Math.round((frameCounter * 1000) / (now - fpsWindowStart));
          frameCounter = 0;
          fpsWindowStart = now;
        }

        const frame = mediapipeService.detectFrame(video, now, recognition.enablePoseTracking);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          if (frame) {
            const pulsePhase = now * 0.008;
            if (frame.leftHand) {
              drawHand(ctx, frame.leftHand, canvas.width, canvas.height, 'rgba(229, 72, 85, 0.9)', pulsePhase);
            }
            if (frame.rightHand) {
              drawHand(ctx, frame.rightHand, canvas.width, canvas.height, 'rgba(255, 245, 233, 0.88)', pulsePhase);
            }
            setLightingScore(frame.lightingScore);
            setHandsCount(frame.handedness.length);
          }
        }

        onFrameLandmarks?.(frame, currentFps);
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isActive, onFrameLandmarks, recognition.enablePoseTracking]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const switchCamera = async () => {
    if (devices.length < 2) return;
    const idx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
    const next = devices[(idx + 1) % devices.length];
    setSelectedDeviceId(next.deviceId);
    stopCamera();
    await startCamera(next.deviceId);
  };

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl overflow-hidden border border-slate-700/60 bg-slate-950 shadow-lg"
    >
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
            }`}
            aria-hidden="true"
          />
          <span className="font-semibold text-slate-200">
            {isActive ? 'Camera Live • Local Landmark Processing' : 'Camera Standby'}
          </span>
          {isActive && (
            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              Hands: {handsCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {devices.length > 1 && (
            <button
              type="button"
              onClick={switchCamera}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Switch camera"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Switch</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Video + Landmark Canvas */}
      <div className={`relative w-full ${compact ? 'aspect-[4/3]' : 'aspect-video'} bg-slate-950 flex items-center justify-center`}>
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover scale-x-[-1] ${isActive ? 'block' : 'hidden'}`}
        />
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] pointer-events-none ${
            isActive ? 'block' : 'hidden'
          }`}
        />

        {!isActive && (
          <div className="text-center p-6 max-w-md space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D6A84F]/15 border border-[#D6A84F]/35 flex items-center justify-center text-[#D6A84F]">
              <Video className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Camera Ready for ASL Recognition</h3>
              <p className="text-xs text-[#B8B3A9] mt-1">
                Video stays on your device. Only normalized hand landmarks are processed in the browser.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startCamera(selectedDeviceId || undefined)}
              disabled={isLoadingModel}
              className="btn-gold-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl disabled:opacity-60 font-semibold text-sm transition-all"
            >
              <Camera className="w-4 h-4" />
              <span>{isLoadingModel ? 'Initializing Vision Models...' : 'Start Camera'}</span>
            </button>
          </div>
        )}

        {/* Lighting & Positioning Guidance Overlays */}
        {isActive && lightingScore < 28 && (
          <div
            role="status"
            className="absolute top-3 left-3 right-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-950/90 border border-amber-500/50 text-amber-200 text-xs"
          >
            <SunDim className="w-4 h-4 shrink-0" />
            <span>Low lighting detected ({lightingScore}%). Move to a brighter area for reliable tracking.</span>
          </div>
        )}

        {isActive && handsCount === 0 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-900/85 border border-slate-700 text-slate-200 text-xs">
            Position your hands within chest-to-shoulder frame
          </div>
        )}
      </div>

      {/* Controls & Error Banner */}
      {permissionError && (
        <div role="alert" className="px-4 py-3 bg-rose-950/90 border-t border-rose-500/40 text-rose-200 text-xs">
          {permissionError}
        </div>
      )}

      {isActive && (
        <div className="px-4 py-2.5 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            Lighting quality: <strong className="text-slate-200">{lightingScore}%</strong>
          </span>
          <button
            type="button"
            onClick={stopCamera}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
          >
            <CameraOff className="w-3.5 h-3.5" />
            <span>Stop Camera</span>
          </button>
        </div>
      )}
    </div>
  );
};
