import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildCharacter, type Arm, type Expression } from './avatarModel';
import { getPoseTargets, hasPose, type PoseTargets } from './poses';

interface Experimental3DAvatarProps {
  poseKey?: string;
  playbackSpeed?: number;
  isPlaying?: boolean;
  avatarVariant?: 'stylized' | 'mascot';
}

type Framing = 'signing' | 'full';

const VIEWS: { label: string; yaw: number }[] = [
  { label: 'Front', yaw: 0 },
  { label: 'Front-Right', yaw: Math.PI / 4 },
  { label: 'Right', yaw: Math.PI / 2 },
  { label: 'Back', yaw: Math.PI },
  { label: 'Left', yaw: -Math.PI / 2 },
  { label: 'Front-Left', yaw: -Math.PI / 4 },
];

const EXPRESSIONS: Expression[] = ['neutral', 'happy', 'wink', 'surprised', 'sad'];

const FRAMES: Record<Framing, { height: number; distance: number }> = {
  signing: { height: 1.33, distance: 1.75 },
  full: { height: 0.86, distance: 3.55 },
};

function applyArm(arm: Arm, p: PoseTargets, side: 'r' | 'l', ease: number) {
  const to = (from: number, target: number) => THREE.MathUtils.lerp(from, target, ease);
  const s = arm.shoulder.rotation;
  s.set(to(s.x, p[`${side}ShoulderX`]), to(s.y, p[`${side}ShoulderY`]), to(s.z, p[`${side}ShoulderZ`]));
  arm.elbow.rotation.x = to(arm.elbow.rotation.x, p[`${side}ElbowX`]);
  const w = arm.wrist.rotation;
  w.set(to(w.x, p[`${side}WristX`]), to(w.y, p[`${side}WristY`]), to(w.z, p[`${side}WristZ`]));

  const inward = side === 'r' ? 1 : -1;
  arm.fingers.forEach((finger, i) => {
    const curl = p[`${side}Fingers`][i];
    finger.proximal.rotation.x = to(finger.proximal.rotation.x, -curl * (finger.isThumb ? 0.35 : 1));
    finger.distal.rotation.x = to(finger.distal.rotation.x, -curl * (finger.isThumb ? 0.3 : 1.1));
    if (finger.isThumb) {
      // An open thumb spreads outward; a curled thumb folds across the palm.
      const spread = -inward * (0.7 - curl * 0.55);
      finger.proximal.rotation.z = to(finger.proximal.rotation.z, spread);
    }
  });
}

/**
 * Stylized Three.js SignBridge signer avatar for sign demonstrations, with preset 360° viewing angles,
 * auto-spin, zoom, full-body view, fullscreen, and facial expressions. Drag to rotate.
 */
export const Experimental3DAvatar: React.FC<Experimental3DAvatarProps> = ({
  poseKey = 'idle',
  playbackSpeed = 1,
  isPlaying = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [framing, setFraming] = useState<Framing>('signing');
  const [zoom, setZoom] = useState(1);
  const [expression, setExpression] = useState<Expression>('neutral');
  const [autoRotate, setAutoRotate] = useState(false);
  const [renderError, setRenderError] = useState(false);
  const yawRef = useRef(0);

  // The render loop reads the latest values without rebuilding the scene.
  const live = useRef({ poseKey, playbackSpeed, isPlaying, framing, zoom, expression, autoRotate });
  live.current = { poseKey, playbackSpeed, isPlaying, framing, zoom, expression, autoRotate };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setRenderError(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.replaceChildren(renderer.domElement);
    const dom = renderer.domElement;
    dom.style.touchAction = 'pan-y';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#101010');
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x202020, 1.25));
    const key = new THREE.DirectionalLight(0xfff7eb, 1.8);
    key.position.set(1.4, 2.6, 2.6);
    const fill = new THREE.DirectionalLight(0xead9a6, 0.65);
    fill.position.set(-2.2, 1.5, 1.6);
    const rim = new THREE.DirectionalLight(0xd6a84f, 1.35);
    rim.position.set(0.5, 2.2, -2.6);
    scene.add(key, fill, rim);

    const character = buildCharacter();
    scene.add(character.root);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.007, 12, 96),
      new THREE.MeshBasicMaterial({ color: 0xd6a84f })
    );
    ring.rotation.x = Math.PI / 2;
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 64),
      new THREE.MeshBasicMaterial({ color: 0x292929, transparent: true, opacity: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    scene.add(ring, floor);

    const resize = () => {
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 320;
      renderer.setSize(w, h, false);
      dom.style.width = '100%';
      dom.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(container);
    resize();

    let dragX: number | null = null;
    const down = (e: PointerEvent) => {
      dragX = e.clientX;
      setAutoRotate(false);
    };
    const move = (e: PointerEvent) => {
      if (dragX === null) return;
      yawRef.current += (e.clientX - dragX) * 0.01;
      dragX = e.clientX;
    };
    const up = () => {
      dragX = null;
    };
    dom.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    let t = 0;
    let frameId = 0;
    let last = performance.now();
    let height = FRAMES[live.current.framing].height;
    let distance = FRAMES[live.current.framing].distance;

    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate);
      const delta = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const state = live.current;
      if (state.isPlaying) t += delta * 2.4 * state.playbackSpeed;
      if (state.autoRotate && dragX === null) {
        yawRef.current += delta * 0.75;
      }

      // Frame-rate independent easing gives smooth transitions between signs.
      const ease = 1 - Math.pow(0.0001, delta);
      const targets = getPoseTargets(state.poseKey, t);
      applyArm(character.rightArm, targets, 'r', ease);
      applyArm(character.leftArm, targets, 'l', ease);

      const head = character.head.rotation;
      head.y = THREE.MathUtils.lerp(head.y, targets.headY, ease);
      head.x = THREE.MathUtils.lerp(head.x, targets.headX, ease);

      const blink = (t * 0.45) % 4 > 3.9 ? 0.9 : 0;
      character.setFace(state.expression, blink, targets.browLift);

      // Turn the shortest way towards the chosen angle.
      const turn = yawRef.current - character.root.rotation.y;
      character.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease;

      const frame = FRAMES[state.framing];
      height = THREE.MathUtils.lerp(height, frame.height, ease);
      // Step back on narrow screens so both hands stay in view.
      const fit = Math.max(1, 1.1 / camera.aspect);
      distance = THREE.MathUtils.lerp(distance, (frame.distance * fit) / state.zoom, ease);
      camera.position.set(0, height + 0.06, distance);
      camera.lookAt(0, height, 0);

      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      observer?.disconnect();
      dom.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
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
    };
  }, []);

  const button =
    'px-2.5 py-1 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] text-[11px] font-medium transition-colors';

  const reset = () => {
    yawRef.current = 0;
    setAutoRotate(false);
    setZoom(1);
    setFraming('signing');
    setExpression('neutral');
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void containerRef.current?.requestFullscreen?.();
  };

  return (
    <div ref={containerRef} className="flex flex-col rounded-2xl overflow-hidden border border-[var(--border-color)] bg-[#101010]">
      <div className="px-3 py-2 bg-[var(--bg-card)] border-b border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-primary)] flex items-center justify-between gap-2">
        <span className="text-[var(--accent-primary)]">3D SIGNBRIDGE AVATAR • 360° VIEW (Drag to rotate)</span>
        <span className="text-[var(--text-secondary)]">{hasPose(poseKey) ? `Pose: ${poseKey}` : 'No animation for this sign yet'}</span>
      </div>
      {renderError ? (
        <p role="alert" className="p-6 text-xs text-[var(--text-secondary)]">
          3D view is unavailable on this device. Please follow the written instructions.
        </p>
      ) : (
        <div
          ref={mountRef}
          role="img"
          className="w-full h-96 grow shrink-0 cursor-grab active:cursor-grabbing"
          aria-label={`Experimental 3D avatar demonstrating ${poseKey}`}
        />
      )}
      <div className="p-2.5 space-y-2 bg-[var(--bg-card)] border-t border-[var(--border-color)]">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Viewing angle">
          {VIEWS.map((view) => (
            <button
              key={view.label}
              type="button"
              className={button}
              onClick={() => {
                setAutoRotate(false);
                yawRef.current = view.yaw;
              }}
            >
              {view.label}
            </button>
          ))}
          <button
            type="button"
            title="Toggle 360° auto-rotation"
            onClick={() => setAutoRotate((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
              autoRotate
                ? 'btn-gold-primary'
                : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]'
            }`}
          >
            360° Spin
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={button} aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))}>
            Zoom +
          </button>
          <button type="button" className={button} aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}>
            Zoom −
          </button>
          <button type="button" className={button} onClick={() => setFraming((f) => (f === 'full' ? 'signing' : 'full'))}>
            {framing === 'full' ? 'Signing view' : 'Full body'}
          </button>
          <button type="button" className={button} onClick={reset}>
            Reset
          </button>
          <button type="button" className={button} onClick={toggleFullscreen}>
            Fullscreen
          </button>
          <label className="ml-auto text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
            Face
            <select
              value={expression}
              onChange={(e) => setExpression(e.target.value as Expression)}
              className="rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] px-1.5 py-1"
            >
              {EXPRESSIONS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
};
