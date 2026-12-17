import React from 'react';
import { Check, Scan } from 'lucide-react';
import type { RecognitionStatus } from '../../types/sign';

interface AiVisionGraphicProps {
  status?: RecognitionStatus;
  cameraActive?: boolean;
  compact?: boolean;
}

/**
 * Animated circular AI Vision radar graphic with multiple rotating rings,
 * orbiting light particles, glowing central indicator, active camera scan state,
 * and green recognition success state.
 */
export const AiVisionGraphic: React.FC<AiVisionGraphicProps> = ({
  status = 'idle',
  cameraActive = false,
  compact = false,
}) => {
  const isSuccess = status === 'recognized';
  const isScanning =
    cameraActive ||
    status === 'detecting' ||
    status === 'processing' ||
    status === 'waiting_for_hands';

  const ringColor = isSuccess ? '#4ade80' : '#D6A84F';
  const coreGradient = isSuccess
    ? 'radial-gradient(circle, #4ade80 0%, #16a34a 55%, #14532d 100%)'
    : 'radial-gradient(circle, #EAD9A6 0%, #D6A84F 52%, #383020 100%)';

  return (
    <div
      className={`relative flex items-center justify-center select-none ${
        compact ? 'w-20 h-20' : 'w-full max-w-[340px] aspect-square mx-auto'
      }`}
      aria-label={
        isSuccess
          ? 'AI Vision status: sign recognized'
          : isScanning
            ? 'AI Vision status: active scanning'
            : 'AI Vision status: ready'
      }
    >
      {/* Ambient Radial Core Glow */}
      <div
        className="absolute inset-4 rounded-full blur-2xl transition-colors duration-300 pointer-events-none"
        style={{
          background: isSuccess
            ? 'radial-gradient(circle, rgba(74, 222, 128, 0.35), transparent 70%)'
            : isScanning
              ? 'radial-gradient(circle, rgba(214, 168, 79, 0.36), transparent 70%)'
              : 'radial-gradient(circle, rgba(184, 137, 50, 0.24), transparent 70%)',
        }}
      />

      {/* Radar Conic Scanning Sweep */}
      <div
        className={`absolute inset-3 rounded-full pointer-events-none ${
          isScanning ? 'animate-radar-cw-fast opacity-85' : 'animate-radar-cw opacity-55'
        }`}
        style={{
          background: isSuccess
            ? 'conic-gradient(from 0deg, rgba(74,222,128,0.38) 0deg, rgba(74,222,128,0.08) 55deg, transparent 110deg)'
            : 'conic-gradient(from 0deg, rgba(214,168,79,0.4) 0deg, rgba(184,137,50,0.1) 60deg, transparent 120deg)',
          maskImage: 'radial-gradient(circle, transparent 24%, black 26%, black 98%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(circle, transparent 24%, black 26%, black 98%, transparent 100%)',
        }}
      />

      {/* Multi-Ring SVG + Orbiting Particles */}
      <svg
        viewBox="0 0 320 320"
        className="relative w-full h-full overflow-visible"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Outer rotating dashed ring */}
        <g className={isScanning ? 'animate-radar-cw-fast' : 'animate-radar-cw'}>
          <circle
            cx="160"
            cy="160"
            r="146"
            fill="none"
            stroke={ringColor}
            strokeOpacity={isScanning ? 0.55 : 0.32}
            strokeWidth="1.5"
            strokeDasharray="10 8 4 8"
          />
          <circle cx="160" cy="14" r="3.5" fill="#EAD9A6" />
          <circle cx="306" cy="160" r="2.8" fill={ringColor} />
        </g>

        {/* Middle counter-rotating segmented ring */}
        <g className="animate-radar-ccw">
          <circle
            cx="160"
            cy="160"
            r="118"
            fill="none"
            stroke="#EAD9A6"
            strokeOpacity="0.25"
            strokeWidth="1.5"
            strokeDasharray="36 16 14 16"
          />
          <circle cx="76" cy="76" r="3.2" fill={ringColor} />
          <circle cx="244" cy="244" r="2.6" fill="#EAD9A6" />
        </g>

        {/* Inner rotating ring */}
        <g className="animate-radar-cw">
          <circle
            cx="160"
            cy="160"
            r="86"
            fill="none"
            stroke={ringColor}
            strokeOpacity={isSuccess ? 0.7 : 0.45}
            strokeWidth="2"
            strokeDasharray="24 12"
          />
          <circle cx="160" cy="74" r="3" fill={ringColor} />
        </g>

        {/* Inner frame crosshairs */}
        <circle
          cx="160"
          cy="160"
          r="56"
          fill="rgba(24, 24, 24, 0.8)"
          stroke={isSuccess ? '#4ade80' : 'rgba(214, 168, 79, 0.3)'}
          strokeWidth="1.5"
        />
      </svg>

      {/* Glowing Central AI Indicator */}
      <div
        className={`absolute rounded-full flex items-center justify-center animate-core-pulse transition-all duration-300 ${
          compact ? 'w-9 h-9' : 'w-20 h-20'
        }`}
        style={{
          background: coreGradient,
          boxShadow: isSuccess
            ? '0 0 28px rgba(74, 222, 128, 0.75), inset 0 1px 0 rgba(255,255,255,0.4)'
            : '0 0 28px rgba(214, 168, 79, 0.55), inset 0 1px 0 rgba(255,255,255,0.35)',
        }}
      >
        {isSuccess ? (
          <Check className={`${compact ? 'w-4 h-4' : 'w-8 h-8'} text-[#101010]`} strokeWidth={3} />
        ) : (
          <Scan className={`${compact ? 'w-4 h-4' : 'w-7 h-7'} text-[#101010]`} />
        )}
      </div>
    </div>
  );
};
