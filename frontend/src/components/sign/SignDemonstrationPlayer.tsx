import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import type { SignDictionaryEntry, SupportedLanguage } from '../../types/sign';
import { Experimental3DAvatar } from '../avatar/Experimental3DAvatar';

interface SignDemonstrationPlayerProps {
  signs: SignDictionaryEntry[];
  unsupportedTokens?: string[];
  language?: SupportedLanguage;
}

export const SignDemonstrationPlayer: React.FC<SignDemonstrationPlayerProps> = ({
  signs,
  unsupportedTokens = [],
  language = 'en',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showExperimentalAvatar, setShowExperimentalAvatar] = useState(true);

  useEffect(() => {
    setActiveIndex(0);
  }, [signs]);

  useEffect(() => {
    if (!isPlaying || signs.length <= 1) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % signs.length);
    }, Math.round(2400 / speed));
    return () => clearInterval(interval);
  }, [isPlaying, signs.length, speed]);

  const safeIndex = Math.min(activeIndex, Math.max(0, signs.length - 1));
  const current = signs[safeIndex];

  if (signs.length === 0) {
    return (
      <div className="rounded-xl border border-slate-700/60 bg-slate-950/70 p-4 text-xs text-slate-400 space-y-2">
        <p>No matching ISL signs found for the entered phrase yet.</p>
        {unsupportedTokens.length > 0 && (
          <p className="text-amber-300">
            Unsupported words (shown as caption instead): {unsupportedTokens.join(', ')}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-700/60 bg-slate-900/80 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-indigo-400" />
          <span className="text-sm font-semibold text-white">
            ISL Sign Sequence ({safeIndex + 1} / {signs.length})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowExperimentalAvatar((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
              showExperimentalAvatar
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {showExperimentalAvatar ? 'Hide 3D Prototype' : 'Experimental 3D Avatar'}
          </button>
        </div>
      </div>

      {/* Video or Animated 3D Sign Avatar + Motion Guide */}
      {current.videoUrl ? (
        <video
          src={current.videoUrl}
          controls
          autoPlay={isPlaying}
          loop
          className="w-full rounded-xl bg-black aspect-video"
        />
      ) : (
        <div className="space-y-3">
          {showExperimentalAvatar && (
            <Experimental3DAvatar
              poseKey={current.avatarPoseKey || 'idle'}
              playbackSpeed={speed}
              isPlaying={isPlaying}
            />
          )}
          <div className="rounded-xl border border-slate-700 bg-slate-950 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xl font-bold text-indigo-300">{current.gloss}</span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 border border-amber-500/30 text-amber-200">
                {current.reviewStatus} • {current.twoHanded ? 'Two-Handed' : 'One-Handed'}
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{current.motionInstructions}</p>
            <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
              <span>
                Meaning ({language.toUpperCase()}):{' '}
                <strong className="text-slate-200">{current.meanings[language]}</strong>
              </span>
              <span>• Source: {current.demonstrationSource}</span>
              <span>• License: {current.license}</span>
            </div>
          </div>
        </div>
      )}

      {/* Playback & Phrase Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            disabled={safeIndex === 0}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
            aria-label="Previous sign"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex(0)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Replay sequence from start"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex((i) => Math.min(signs.length - 1, i + 1))}
            disabled={safeIndex >= signs.length - 1}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
            aria-label="Next sign"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">Speed:</span>
          {[0.5, 0.75, 1, 1.25].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`px-2 py-1 rounded ${
                speed === s ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {s}x
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const el = document.documentElement;
              if (!document.fullscreenElement) el.requestFullscreen?.();
              else document.exitFullscreen?.();
            }}
            className="p-1.5 rounded bg-slate-800 text-slate-300 ml-1"
            aria-label="Toggle fullscreen"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Unsupported words indicator */}
      {unsupportedTokens.length > 0 && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-950/60 border border-amber-500/30 text-amber-200 text-xs">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Unsupported words displayed as caption:</strong> {unsupportedTokens.join(', ')}.
            SignBridge AI does not invent unverified gestures.
          </span>
        </div>
      )}
    </div>
  );
};
