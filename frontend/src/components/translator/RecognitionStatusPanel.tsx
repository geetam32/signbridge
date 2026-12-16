import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Cpu, HelpCircle, Plus, RotateCcw } from 'lucide-react';
import type { RecognitionResult, RecognitionStatus } from '../../types/sign';
import { ISL_DICTIONARY } from '../../data/islDictionary';

interface RecognitionStatusPanelProps {
  recognition: RecognitionResult;
  onAcceptToken: (gloss: string) => void;
  onRepeatRequested?: () => void;
}

const STATUS_META: Record<
  RecognitionStatus,
  { label: string; badgeClass: string }
> = {
  idle: { label: 'Idle', badgeClass: 'bg-slate-700/60 text-slate-300' },
  waiting_for_hands: { label: 'Waiting for hands', badgeClass: 'bg-slate-700/60 text-slate-200' },
  detecting: { label: 'Detecting', badgeClass: 'bg-sky-500/20 text-sky-300 border border-sky-500/30' },
  processing: { label: 'Processing', badgeClass: 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' },
  recognized: { label: 'Recognized', badgeClass: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' },
  low_confidence: { label: 'Low confidence', badgeClass: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' },
  unknown_sign: { label: 'Unknown sign', badgeClass: 'bg-rose-500/20 text-rose-300 border border-rose-500/30' },
  repeat_required: { label: 'Repeat required', badgeClass: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' },
  camera_error: { label: 'Camera error', badgeClass: 'bg-rose-500/20 text-rose-300 border border-rose-500/30' },
};

export const RecognitionStatusPanel: React.FC<RecognitionStatusPanelProps> = ({
  recognition,
  onAcceptToken,
  onRepeatRequested,
}) => {
  const [manualGloss, setManualGloss] = useState('WATER');
  const meta = STATUS_META[recognition.status];
  const top = recognition.topPredictions[0];

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualGloss.trim()) {
      onAcceptToken(manualGloss.trim().toUpperCase());
    }
  };

  return (
    <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-indigo-400" aria-hidden="true" />
          <h2 className="font-semibold text-base text-white">AI Recognition Panel</h2>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${meta.badgeClass}`}>
          {meta.label}
        </span>
      </div>

      {/* Primary Recognized Sign + Confidence */}
      <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs uppercase tracking-wider text-slate-400">Current Sign</span>
          <span className="text-xs text-slate-400">
            Model:{' '}
            <strong className="text-slate-200">
              {recognition.modelAvailable ? recognition.modelMode : 'No ONNX/calibrated model loaded'}
            </strong>
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-2xl font-bold tracking-tight text-white">
            {top ? top.gloss : '—'}
          </span>
          {top && (
            <span className="text-sm font-semibold text-indigo-300">
              {Math.round(top.confidence * 100)}% confidence
            </span>
          )}
        </div>

        {recognition.message && (
          <p className="text-xs text-slate-400 pt-1">{recognition.message}</p>
        )}
      </div>

      {/* Confidence-Aware Error Recovery: Top 3 Predictions */}
      {(recognition.status === 'low_confidence' ||
        recognition.status === 'unknown_sign' ||
        recognition.topPredictions.length > 0) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Top Predictions (Click to accept manually)
            </span>
            {(recognition.status === 'low_confidence' || recognition.status === 'unknown_sign') && (
              <button
                type="button"
                onClick={onRepeatRequested}
                className="inline-flex items-center gap-1 text-xs text-amber-300 hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Repeat sign</span>
              </button>
            )}
          </div>

          {recognition.topPredictions.length === 0 ? (
            <p className="text-xs text-slate-500">No predictions yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {recognition.topPredictions.map((pred, i) => (
                <button
                  key={`${pred.gloss}-${i}`}
                  type="button"
                  onClick={() => !pred.isUnknown && onAcceptToken(pred.gloss)}
                  disabled={pred.isUnknown}
                  className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-700 bg-slate-800/70 hover:border-indigo-500 text-left text-xs disabled:opacity-50"
                >
                  <span className="font-semibold text-slate-100">{pred.gloss}</span>
                  <span className="text-slate-400">{Math.round(pred.confidence * 100)}%</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Measured Telemetry */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">Detected Hands</div>
          <div className="font-semibold text-slate-100 mt-0.5">
            {recognition.detectedHands > 0
              ? `${recognition.detectedHands} (${recognition.handedness.join(', ')})`
              : '0'}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">Inference Latency</div>
          <div className="font-semibold text-slate-100 mt-0.5">{recognition.latencyMs} ms</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">Processing FPS</div>
          <div className="font-semibold text-slate-100 mt-0.5">{recognition.fps} fps</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">Model Status</div>
          <div className="font-semibold text-slate-100 mt-0.5 flex items-center gap-1">
            {recognition.modelAvailable ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ready</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                <span>Landmarks only</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Manual Correction / Typed Sign Fallback */}
      <form onSubmit={handleManualAdd} className="pt-2 border-t border-slate-800 space-y-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Manual Sign Correction / Fallback Input</span>
        </div>
        <div className="flex gap-2">
          <select
            value={manualGloss}
            onChange={(e) => setManualGloss(e.target.value)}
            aria-label="Select ISL sign gloss manually"
            className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100"
          >
            {ISL_DICTIONARY.map((entry) => (
              <option key={entry.id} value={entry.gloss}>
                {entry.gloss} — {entry.meanings.en}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </form>
    </div>
  );
};
