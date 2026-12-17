import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Layers, RotateCcw, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { buildCharacter, type Arm, type Expression } from './avatarModel';
import { getPoseTargets } from './poses';
import { MASCOT_STATES, type MascotAnimationState } from './mascotStates';
import { useSettingsStore } from '../../stores/useSettingsStore';

export interface SignBridgeMascot3DProps {
  /** Controlled animation state; if omitted, interactive state buttons control it. */
  state?: MascotAnimationState;
  /** Initial state when uncontrolled (defaults to 'idle'). */
  initialState?: MascotAnimationState;
  /** Render onto a transparent WebGL canvas (`alpha: true`) so parent glassmorphism shows through. */
  transparentBackground?: boolean;
  /** Show interactive 7-state switcher and background/camera controls. */
  showControls?: boolean;
  /** Compact height and lighter rendering for sidebar / Live Translator companion view. */
  compact?: boolean;
  /** Default camera framing ('upper' focuses signing torso & face, 'full' shows full body). */
  defaultFraming?: 'upper' | 'full';
  /** Optional click callback when a user picks a state button. */
  onStateChange?: (next: MascotAnimationState) => void;
  className?: string;
}

function createStudioBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 175, 28, 256, 260, 390);
    grad.addColorStop(0, '#383020');
    grad.addColorStop(0.5, '#202020');
    grad.addColorStop(1, '#101010');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CompanionPose {
  poseKey: string;
  expression: Expression;
  accentHex: number;
  override?: Partial<ReturnType<typeof getPoseTargets>>;
}

function getCompanionPose(state: MascotAnimationState, t: number): CompanionPose {
  switch (state) {
    case 'hello_wave':
      return { poseKey: 'wave_hello', expression: 'happy', accentHex: 0xd6a84f };
    case 'listening':
      return {
        poseKey: 'idle',
        expression: 'surprised',
        accentHex: 0xead9a6,
        override: { headY: Math.sin(t * 0.9) * 0.08, browLift: 0.01 },
      };
    case 'explaining':
      return { poseKey: 'what_palms', expression: 'happy', accentHex: 0xd6a84f };
    case 'sign_mode':
      return { poseKey: 'help_lift', expression: 'neutral', accentHex: 0xd6a84f };
    case 'ai_processing':
      return {
        poseKey: 'know_temple',
        expression: 'neutral',
        accentHex: 0xead9a6,
        override: { browLift: 0.005 },
      };
    case 'success':
      return { poseKey: 'good_thumb', expression: 'happy', accentHex: 0x4ade80 };
    case 'idle':
    default:
      return { poseKey: 'idle', expression: 'neutral', accentHex: 0xd6a84f };
  }
}

function applyArm(arm: Arm, targets: ReturnType<typeof getPoseTargets>, side: 'r' | 'l', ease: number) {
  const to = (from: number, target: number) => THREE.MathUtils.lerp(from, target, ease);
  const s = arm.shoulder.rotation;
  s.set(
    to(s.x, targets[`${side}ShoulderX`]),
    to(s.y, targets[`${side}ShoulderY`]),
    to(s.z, targets[`${side}ShoulderZ`])
  );
  arm.elbow.rotation.x = to(arm.elbow.rotation.x, targets[`${side}ElbowX`]);
  const w = arm.wrist.rotation;
  w.set(
    to(w.x, targets[`${side}WristX`]),
    to(w.y, targets[`${side}WristY`]),
    to(w.z, targets[`${side}WristZ`])
  );

  const inward = side === 'r' ? 1 : -1;
  arm.fingers.forEach((finger, i) => {
    const curl = targets[`${side}Fingers`][i];
    finger.proximal.rotation.x = to(finger.proximal.rotation.x, -curl * (finger.isThumb ? 0.35 : 1));
    finger.distal.rotation.x = to(finger.distal.rotation.x, -curl * (finger.isThumb ? 0.3 : 1.1));
    if (finger.isThumb) {
      const spread = -inward * (0.7 - curl * 0.55);
      finger.proximal.rotation.z = to(finger.proximal.rotation.z, spread);
    }
  });
}

export function SignBridgeMascot3D({
  state,
  initialState = 'idle',
  transparentBackground = false,
  showControls = true,
  compact = false,
  defaultFraming = 'upper',
  onStateChange,
  className = '',
}: SignBridgeMascot3DProps) {
  const reducedMotion = useSettingsStore((s) => s.accessibility.reducedMotion);
  const [internalState, setInternalState] = useState<MascotAnimationState>(initialState);
  const [transparentBg, setTransparentBg] = useState<boolean>(transparentBackground);
  const [framing, setFraming] = useState<'upper' | 'full'>(defaultFraming);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const activeState = state ?? internalState;
  const activeMeta = useMemo(
    () => MASCOT_STATES.find((item) => item.id === activeState) ?? MASCOT_STATES[0],
    [activeState]
  );

  useEffect(() => {
    setTransparentBg(transparentBackground);
  }, [transparentBackground]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeStateRef = useRef<MascotAnimationState>(activeState);
  const transparentRef = useRef<boolean>(transparentBg);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const framingRef = useRef<'upper' | 'full'>(framing);

  const orbitRef = useRef({
    yaw: 0,
    pitch: 0.04,
    zoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    activeStateRef.current = activeState;
  }, [activeState]);

  useEffect(() => {
    transparentRef.current = transparentBg;
  }, [transparentBg]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    framingRef.current = framing;
  }, [framing]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, compact ? 220 : 340);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const obsidianStudioBg = createStudioBackdropTexture();
    scene.background = transparentRef.current ? null : obsidianStudioBg;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x202020, 1.25));
    const keyLight = new THREE.DirectionalLight(0xfff7eb, 1.8);
    keyLight.position.set(1.4, 2.6, 2.6);
    const fillLight = new THREE.DirectionalLight(0xead9a6, 0.65);
    fillLight.position.set(-2.2, 1.5, 1.6);
    const rimLight = new THREE.DirectionalLight(0xd6a84f, 1.45);
    rimLight.position.set(0.5, 2.2, -2.6);
    scene.add(keyLight, fillLight, rimLight);

    const character = buildCharacter();
    scene.add(character.root);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xd6a84f });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.007, 12, 96), ringMat);
    ring.rotation.x = Math.PI / 2;
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 64),
      new THREE.MeshBasicMaterial({ color: 0x292929, transparent: true, opacity: 0.62 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    scene.add(ring, floor);

    const targetAccentColor = new THREE.Color(0xd6a84f);
    const clock = new THREE.Clock();
    let elapsed = 0;
    let rafId = 0;
    let camHeight = framingRef.current === 'full' ? 0.86 : 1.33;
    let camDist = framingRef.current === 'full' ? 3.55 : 1.75;
    const lookTarget = new THREE.Vector3(0, camHeight, 0);

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const motionScale = reducedMotionRef.current ? 0.15 : 1;
      elapsed += dt * 2.1 * motionScale;

      const targetBg = transparentRef.current ? null : obsidianStudioBg;
      if (scene.background !== targetBg) {
        scene.background = targetBg;
      }

      const companion = getCompanionPose(activeStateRef.current, elapsed);
      const basePose = getPoseTargets(companion.poseKey, elapsed);
      const pose = companion.override ? { ...basePose, ...companion.override } : basePose;
      const ease = reducedMotionRef.current ? 0.25 : 0.14;

      applyArm(character.rightArm, pose, 'r', ease);
      applyArm(character.leftArm, pose, 'l', ease);

      character.head.rotation.y = THREE.MathUtils.lerp(character.head.rotation.y, pose.headY, ease);
      character.head.rotation.x = THREE.MathUtils.lerp(character.head.rotation.x, pose.headX, ease);

      const blink = !reducedMotionRef.current && (elapsed * 0.45) % 4 > 3.9 ? 0.9 : 0;
      character.setFace(companion.expression, blink, pose.browLift);

      const turn = orbitRef.current.yaw - character.root.rotation.y;
      character.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.14;

      targetAccentColor.setHex(companion.accentHex);
      ringMat.color.lerp(targetAccentColor, 0.15);
      rimLight.color.lerp(targetAccentColor, 0.15);

      const isFull = framingRef.current === 'full';
      const targetHeight = isFull ? 0.86 : 1.33;
      const baseDistance = isFull ? 3.55 : compact ? 1.68 : 1.75;
      const fit = Math.max(1, 1.05 / camera.aspect);

      camHeight = THREE.MathUtils.lerp(camHeight, targetHeight, 0.14);
      camDist = THREE.MathUtils.lerp(camDist, (baseDistance * fit) / orbitRef.current.zoom, 0.14);

      const pitch = orbitRef.current.pitch;
      camera.position.set(
        0,
        camHeight + Math.sin(pitch) * camDist * 0.45 + 0.06,
        Math.cos(pitch) * camDist
      );
      lookTarget.set(0, camHeight, 0);
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
    };

    animate();

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(Math.floor(entry.contentRect.width), 200);
      const nextH = Math.max(Math.floor(entry.contentRect.height), 180);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      obsidianStudioBg.dispose();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const material = object.material as THREE.MeshStandardMaterial;
        material.map?.dispose();
        material.dispose();
      });
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore in headless/non-WebGL environments
      }
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact]);

  const handleStateSelect = (next: MascotAnimationState) => {
    if (state === undefined) {
      setInternalState(next);
    }
    onStateChange?.(next);
  };

  const resetView = () => {
    orbitRef.current.yaw = 0;
    orbitRef.current.pitch = 0.04;
    orbitRef.current.zoom = 1;
  };

  const adjustZoom = (delta: number) => {
    orbitRef.current.zoom = THREE.MathUtils.clamp(orbitRef.current.zoom + delta, 0.65, 1.85);
  };

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-[#D6A84F]/30 transition-colors duration-300 ${
          compact ? 'h-[260px]' : 'h-[400px] sm:h-[440px]'
        } ${
          transparentBg
            ? 'bg-transparent backdrop-blur-sm'
            : 'bg-gradient-to-b from-[#202020] via-[#181818] to-[#101010] shadow-xl shadow-black/45'
        }`}
        onPointerDown={(e) => {
          orbitRef.current.dragging = true;
          orbitRef.current.lastX = e.clientX;
          orbitRef.current.lastY = e.clientY;
        }}
        onPointerMove={(e) => {
          if (!orbitRef.current.dragging) return;
          const dx = e.clientX - orbitRef.current.lastX;
          const dy = e.clientY - orbitRef.current.lastY;
          orbitRef.current.lastX = e.clientX;
          orbitRef.current.lastY = e.clientY;
          orbitRef.current.yaw += dx * 0.0085;
          orbitRef.current.pitch = THREE.MathUtils.clamp(
            orbitRef.current.pitch + dy * 0.006,
            -0.32,
            0.46
          );
        }}
        onPointerUp={() => {
          orbitRef.current.dragging = false;
        }}
        onPointerLeave={() => {
          orbitRef.current.dragging = false;
        }}
        onWheel={(e) => {
          e.preventDefault();
          adjustZoom(e.deltaY > 0 ? -0.08 : 0.08);
        }}
      >
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded-full border border-[#D6A84F]/35 bg-[#101010]/85 px-3 py-1 backdrop-blur-md">
          <span
            className={`h-2 w-2 rounded-full ${
              activeState === 'success'
                ? 'bg-emerald-400 shadow-[0_0_8px_#4ade80]'
                : 'bg-[#D6A84F] shadow-[0_0_8px_#D6A84F]'
            }`}
          />
          <span className="text-[11px] font-semibold tracking-wide text-[#FFFFFF]">
            {activeMeta.label}
          </span>
        </div>

        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
          {showControls && (
            <button
              type="button"
              onClick={() => setTransparentBg((prev) => !prev)}
              aria-pressed={transparentBg}
              title="Toggle Transparent WebGL Background"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                transparentBg
                  ? 'border-[#D6A84F] bg-gradient-to-r from-[#B88932] to-[#EAD9A6] text-[#101010] font-semibold'
                  : 'border-[#34312B] bg-[#181818]/85 text-[#B8B3A9] hover:border-[#D6A84F]/50 hover:text-[#FFFFFF]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {transparentBg ? 'Transparent' : 'Studio BG'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setFraming((prev) => (prev === 'upper' ? 'full' : 'upper'))}
            title="Switch Upper Body / Full Body Framing"
            className="inline-flex items-center gap-1 rounded-lg border border-[#34312B] bg-[#181818]/85 px-2 py-1 text-[11px] font-medium text-[#B8B3A9] transition hover:border-[#D6A84F]/50 hover:text-[#FFFFFF]"
          >
            <Eye className="h-3.5 w-3.5" />
            {framing === 'upper' ? 'Full' : 'Upper'}
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.15)}
            aria-label="Zoom in mascot"
            className="rounded-lg border border-[#34312B] bg-[#181818]/85 p-1.5 text-[#B8B3A9] transition hover:border-[#D6A84F]/50 hover:text-[#FFFFFF]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(-0.15)}
            aria-label="Zoom out mascot"
            className="rounded-lg border border-[#34312B] bg-[#181818]/85 p-1.5 text-[#B8B3A9] transition hover:border-[#D6A84F]/50 hover:text-[#FFFFFF]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset mascot view"
            className="rounded-lg border border-[#34312B] bg-[#181818]/85 p-1.5 text-[#B8B3A9] transition hover:border-[#D6A84F]/50 hover:text-[#FFFFFF]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="pointer-events-none absolute bottom-2.5 left-3 z-10 rounded-md bg-[#101010]/75 px-2 py-0.5 text-[10px] text-[#B8B3A9]">
          Drag to orbit 360° • Scroll to zoom
        </div>

        {webglUnavailable ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-[#B8B3A9]">
            <Sparkles className="h-6 w-6 text-[#D6A84F]" />
            <p className="font-semibold text-[#FFFFFF]">SignBridge AI Avatar ({activeMeta.label})</p>
            <p className="max-w-xs text-xs">{activeMeta.description}</p>
          </div>
        ) : (
          <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        )}
      </div>

      {showControls && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Mascot animation states">
            {MASCOT_STATES.map((item) => {
              const selected = item.id === activeState;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleStateSelect(item.id)}
                  aria-pressed={selected}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    selected
                      ? 'border-[#D6A84F] bg-gradient-to-r from-[#B88932] to-[#EAD9A6] text-[#101010] shadow-[0_0_16px_rgba(214,168,79,0.3)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[#D6A84F]/50 hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{activeMeta.description}</p>
        </div>
      )}
    </div>
  );
}
