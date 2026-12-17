import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Camera, GraduationCap, MessageSquareText, Sparkles } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface HandPoint {
  id: number;
  x: number;
  y: number;
  isTip?: boolean;
}

const HAND_LANDMARKS: HandPoint[] = [
  { id: 0, x: 100, y: 166 },
  { id: 1, x: 74, y: 152 },
  { id: 2, x: 56, y: 134 },
  { id: 3, x: 43, y: 116 },
  { id: 4, x: 34, y: 98, isTip: true },
  { id: 5, x: 78, y: 108 },
  { id: 6, x: 72, y: 80 },
  { id: 7, x: 68, y: 58 },
  { id: 8, x: 65, y: 38, isTip: true },
  { id: 9, x: 98, y: 102 },
  { id: 10, x: 98, y: 70 },
  { id: 11, x: 98, y: 48 },
  { id: 12, x: 98, y: 28, isTip: true },
  { id: 13, x: 118, y: 108 },
  { id: 14, x: 124, y: 78 },
  { id: 15, x: 128, y: 56 },
  { id: 16, x: 132, y: 38, isTip: true },
  { id: 17, x: 136, y: 120 },
  { id: 18, x: 146, y: 96 },
  { id: 19, x: 154, y: 78 },
  { id: 20, x: 160, y: 62, isTip: true },
];

const BONE_CHAINS = [
  'M 100 166 L 74 152 L 56 134 L 43 116 L 34 98',
  'M 100 166 L 78 108 L 72 80 L 68 58 L 65 38',
  'M 100 166 L 98 102 L 98 70 L 98 48 L 98 28',
  'M 100 166 L 118 108 L 124 78 L 128 56 L 132 38',
  'M 100 166 L 136 120 L 146 96 L 154 78 L 160 62',
  'M 78 108 L 98 102 L 118 108 L 136 120',
];

/**
 * Minimal glowing 21-point MediaPipe hand skeleton wireframe SVG.
 */
export const HandLandmarkSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 200 200"
      className={`pointer-events-none select-none overflow-visible ${className}`}
      aria-hidden="true"
      animate={
        prefersReducedMotion
          ? undefined
          : {
              y: [0, -4, 0],
              opacity: [0.85, 1, 0.85],
            }
      }
      transition={
        prefersReducedMotion
          ? undefined
          : {
              duration: 4.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }
      }
    >
      <defs>
        <filter id="goldLandmarkGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#goldLandmarkGlow)">
        {BONE_CHAINS.map((d, idx) => (
          <motion.path
            key={d}
            d={d}
            pathLength={1}
            strokeDasharray={1}
            fill="none"
            stroke="#D6A84F"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity={0.9}
            initial={
              prefersReducedMotion
                ? { strokeDashoffset: 0, opacity: 0.9 }
                : { strokeDashoffset: 1, opacity: 0.2 }
            }
            animate={{ strokeDashoffset: 0, opacity: 0.9 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    strokeDashoffset: { duration: 1.1, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.5, delay: idx * 0.06 },
                  }
            }
          />
        ))}

        {HAND_LANDMARKS.map((pt, idx) => (
          <motion.circle
            key={pt.id}
            cx={pt.x}
            cy={pt.y}
            r={pt.isTip ? 3.2 : pt.id === 0 ? 3.6 : 2.3}
            fill={pt.isTip || pt.id === 0 ? '#EAD9A6' : '#D6A84F'}
            stroke="#D6A84F"
            strokeWidth={pt.isTip ? 1.4 : 0.8}
            initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.2 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    duration: 0.35,
                    delay: 0.35 + idx * 0.032,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
          />
        ))}
      </g>
    </motion.svg>
  );
};

/**
 * Right-side Radar Pulse Graphic:
 * 4 thin concentric Obsidian Gold rings expanding outward and pulsing
 * around a central camera crosshair icon ([ ]) and 21-point hand skeleton overlay.
 */
export const HeroCalibrationRadar: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const ringDelays = [0, 0.75, 1.5, 2.25];

  return (
    <div
      className="relative w-full max-w-[330px] aspect-square mx-auto flex items-center justify-center select-none"
      aria-label="MediaPipe 21-point hand landmark radar calibration visual"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(214, 168, 79, 0.25) 0%, rgba(56, 48, 32, 0.45) 64%, transparent 100%)',
        }}
      />

      {ringDelays.map((delay, idx) => (
        <motion.span
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full border border-[#D6A84F]/65 will-change-transform"
          initial={
            prefersReducedMotion
              ? { scale: 0.7 + idx * 0.1, opacity: 0.38 - idx * 0.07 }
              : { scale: 0.56, opacity: 0.75 }
          }
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [0.56, 1.12],
                  opacity: [0.75, 0],
                }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  duration: 3.0,
                  delay,
                  repeat: Infinity,
                  ease: [0.22, 1, 0.36, 1],
                }
          }
        />
      ))}

      <div
        aria-hidden="true"
        className="absolute inset-8 rounded-full border border-[#D6A84F]/35 bg-gradient-to-b from-[#202020] to-[#101010] shadow-[inset_0_0_36px_rgba(214,168,79,0.2)]"
      />

      <HandLandmarkSkeleton className="relative z-10 w-[72%] h-[72%]" />

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute z-20 flex items-center justify-center w-14 h-14 rounded-2xl bg-[#101010]/90 border border-[#D6A84F]/55 shadow-[0_0_24px_rgba(214,168,79,0.35)]"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: [1, 1.06, 1],
                opacity: [0.9, 1, 0.9],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 2.6,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      >
        <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none">
          <path d="M10 6H6V10" stroke="#D6A84F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 6H26V10" stroke="#D6A84F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 26H6V22" stroke="#D6A84F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 26H26V22" stroke="#D6A84F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="16" r="2.2" fill="#EAD9A6" />
        </svg>
      </motion.div>
    </div>
  );
};

export interface HeroCalibrationProps {
  signCount: number;
}

const CALIBRATION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const HeroCalibration: React.FC<HeroCalibrationProps> = ({ signCount }) => {
  const prefersReducedMotion = useReducedMotion();
  const { signLanguage, setSignLanguage } = useSettingsStore();

  const textReveal = (delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1, y: 0 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0 } }
      : {
          initial: { opacity: 0, y: 18, filter: 'blur(6px)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
          transition: { duration: 0.6, delay, ease: CALIBRATION_EASE },
        };

  const buttonReveal = (delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1, y: 0 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0 } }
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.48, delay, ease: CALIBRATION_EASE },
        };

  return (
    <div
      className="relative glass-card rounded-3xl p-7 sm:p-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-30"
        style={{ background: 'radial-gradient(circle, rgba(214, 168, 79, 0.36), transparent 70%)' }}
      />

      <div className="relative z-10 lg:col-span-7 space-y-6">
        <motion.div
          {...textReveal(0)}
          className="flex flex-wrap items-center gap-2.5"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] text-xs font-semibold uppercase shadow-[0_0_20px_rgba(214,168,79,0.16)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>
              {signLanguage === 'isl'
                ? 'ISL Focus Active • ASL Primary Recognition Ready'
                : 'ASL MODE ACTIVE – Primary Recognition & ISL Video Hub'}
            </span>
          </div>

          <div
            role="group"
            aria-label="Hero sign language switcher"
            className="inline-flex rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] p-0.5 text-[11px] font-semibold"
          >
            {(['isl', 'asl'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSignLanguage(mode)}
                className={`px-3 py-1 rounded-full uppercase transition-all ${
                  signLanguage === mode
                    ? 'bg-gradient-to-r from-[#B88932] to-[#EAD9A6] text-[#101010] font-bold shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {mode === 'isl' ? 'ISL Focus' : 'ASL Primary'}
              </button>
            ))}
          </div>
        </motion.div>

        <div className="relative space-y-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-6 -top-4 h-24 rounded-full blur-2xl opacity-45"
            style={{
              background: 'radial-gradient(ellipse at 30% 50%, rgba(214, 168, 79, 0.28), transparent 70%)',
            }}
          />
          <motion.h1
            {...textReveal(0.08)}
            className="relative text-[42px] sm:text-[56px] lg:text-[68px] font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.02]"
            style={{ textShadow: '0 0 32px rgba(214, 168, 79, 0.2)' }}
          >
            SignBridge AI
          </motion.h1>

          <motion.p
            {...textReveal(0.16)}
            className="hero-display-tagline text-xl sm:text-2xl font-semibold text-[var(--accent-primary)]"
          >
            Every Sign Matters. Every Voice Deserves to Be Heard.
          </motion.p>
        </div>

        <motion.p
          {...textReveal(0.24)}
          className="text-[var(--text-secondary)] text-base sm:text-lg max-w-2xl leading-relaxed"
        >
          Focused on <strong className="text-[var(--text-primary)]">Indian Sign Language (ISL)</strong> with a
          searchable A–Z Google Drive video dictionary, paired with{' '}
          <strong className="text-[var(--text-primary)]">American Sign Language (ASL)</strong> as the primary
          real-time MediaPipe recognition engine ({signCount} signs, A–Z &amp; 0–10) and two-way live chat.
        </motion.p>

        <div className="flex flex-wrap gap-3 pt-1">
          <motion.div
            {...buttonReveal(0.32)}
            whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            className="relative"
          >
            {!prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-2xl bg-[#D6A84F]/35 blur-md will-change-transform"
                animate={{
                  opacity: [0.28, 0.62, 0.28],
                  scale: [0.98, 1.03, 0.98],
                }}
                transition={{
                  duration: 2.6,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            )}
            <Link
              to="/translate"
              className="btn-gold-primary relative inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold transition-all duration-300"
            >
              <Camera className="w-4 h-4" />
              Start ASL Translation
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <motion.div
            {...buttonReveal(0.42)}
            whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
          >
            <Link
              to="/conversation"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold shadow-sm transition-all duration-300"
            >
              <MessageSquareText className="w-4 h-4 text-[var(--accent-primary)]" />
              Two-Way Live Chat
            </Link>
          </motion.div>

          <motion.div
            {...buttonReveal(0.52)}
            whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
          >
            <Link
              to="/tutor"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[var(--accent-primary)]/45 bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold transition-all duration-300"
            >
              <GraduationCap className="w-4 h-4 text-[var(--accent-primary)]" />
              ASL Academy
            </Link>
          </motion.div>
        </div>
      </div>

      <div className="relative z-10 lg:col-span-5 flex flex-col items-center gap-5">
        <HeroCalibrationRadar />

        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.5, delay: 0.62, ease: CALIBRATION_EASE }
          }
          className="w-full grid grid-cols-2 gap-3"
        >
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/90 p-3.5 space-y-0.5">
            <p className="text-[11px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
              Sign Standards
            </p>
            <p className="text-lg font-bold text-[var(--text-primary)]">ISL + ASL</p>
            <p className="text-[11px] text-[var(--text-secondary)]">ISL focus &amp; ASL primary AI</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/90 p-3.5 space-y-0.5">
            <p className="text-[11px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
              Libraries
            </p>
            <p className="text-lg font-bold text-[var(--text-primary)]">27 ISL + {signCount} ASL</p>
            <p className="text-[11px] text-[var(--text-secondary)]">Drive A–Z videos &amp; 3D signs</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default HeroCalibration;
