import React from 'react';

interface VoiceWaveformProps {
  active: boolean;
  label?: string;
}

/**
 * GPU-friendly 6-bar animated voice/audio waveform indicator.
 */
export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({ active, label }) => {
  const delays = ['0ms', '120ms', '240ms', '90ms', '180ms', '60ms'];
  return (
    <div className="inline-flex items-center gap-2" aria-label={label || 'Voice waveform'}>
      <div className="flex items-center gap-[3px] h-4" aria-hidden="true">
        {delays.map((delay, idx) => (
          <span
            key={idx}
            className={`w-[3px] h-full rounded-full transition-colors ${
              active ? 'bg-[#D6A84F] animate-voice-bar' : 'bg-[var(--text-secondary)]/40 scale-y-[0.35]'
            }`}
            style={active ? { animationDelay: delay } : undefined}
          />
        ))}
      </div>
      {label && <span className="text-[11px] text-[var(--text-secondary)]">{label}</span>}
    </div>
  );
};
