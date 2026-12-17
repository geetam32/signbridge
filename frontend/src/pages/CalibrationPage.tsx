import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Database, Play, Save, Trash2 } from 'lucide-react';
import { ASL_DICTIONARY } from '../data/aslDictionary';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { extractFrameFeatureVector } from '../services/ai/landmarkProcessor';
import { indexedDbService } from '../services/indexedDbService';
import { recognitionPipeline } from '../services/ai/signClassifier';
import type { CalibratedSample, FrameLandmarks } from '../types/sign';

export const CalibrationPage: React.FC = () => {
  const [selectedGloss, setSelectedGloss] = useState('KNOW');
  const [customGloss, setCustomGloss] = useState('');
  const [samples, setSamples] = useState<CalibratedSample[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [testMatch, setTestMatch] = useState<string | null>(null);

  const recordingFramesRef = useRef<number[][]>([]);
  const lastHandednessRef = useRef<('Left' | 'Right')[]>([]);

  const loadSamples = useCallback(async () => {
    const all = await indexedDbService.getAllCalibrationSamples();
    setSamples(all);
    recognitionPipeline.updateCalibratedSamples(all);
  }, []);

  useEffect(() => {
    loadSamples();
  }, [loadSamples]);

  const handleFrame = useCallback(
    async (frame: FrameLandmarks | null) => {
      if (!frame || frame.handedness.length === 0) return;

      if (isRecording) {
        const vec = extractFrameFeatureVector(frame);
        recordingFramesRef.current.push(vec);
        lastHandednessRef.current = frame.handedness;

        if (recordingFramesRef.current.length >= 15) {
          setIsRecording(false);
          const frames = [...recordingFramesRef.current];
          const avgVec = new Array(126).fill(0);
          for (const f of frames) {
            for (let i = 0; i < 126; i++) avgVec[i] += f[i] / frames.length;
          }

          const activeGloss =
            (customGloss.trim() ? customGloss.trim().toUpperCase().replace(/\s+/g, '_') : selectedGloss);

          const newSample: CalibratedSample = {
            id: `cal-${Date.now()}`,
            gloss: activeGloss,
            featureVector: avgVec,
            sequenceFrames: frames,
            handedness: lastHandednessRef.current,
            createdAt: Date.now(),
          };
          await indexedDbService.saveCalibrationSample(newSample);
          await loadSamples();
          setStatusMsg(`Saved 15-frame calibration sample for "${activeGloss}" locally.`);
        }
      } else if (samples.length > 0) {
        const res = await recognitionPipeline.processFrame(frame, 30, {
          confidenceThreshold: 0.65,
          unknownThreshold: 0.4,
          duplicateCooldownMs: 1200,
        });
        if (res.topPredictions[0]) {
          setTestMatch(
            `${res.topPredictions[0].gloss} (${Math.round(res.topPredictions[0].confidence * 100)}%)`
          );
        }
      }
    },
    [customGloss, isRecording, loadSamples, samples.length, selectedGloss]
  );

  const startRecording = () => {
    const activeGloss =
      customGloss.trim() ? customGloss.trim().toUpperCase().replace(/\s+/g, '_') : selectedGloss;
    recordingFramesRef.current = [];
    setStatusMsg(`Recording 15 landmark frames for "${activeGloss}"... Hold or perform the sign.`);
    setIsRecording(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Personal AI Calibration</h1>
        <p className="text-sm text-slate-400 mt-1">
          Adapt recognition to your own signing style using local landmark samples stored only in your browser&apos;s IndexedDB.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <WebcamSignCanvas onFrameLandmarks={handleFrame} />

          <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="cal-gloss" className="text-xs font-semibold text-slate-300">
                Target ASL Sign:
              </label>
              <select
                id="cal-gloss"
                value={selectedGloss}
                onChange={(e) => setSelectedGloss(e.target.value)}
                className="flex-1 min-w-[180px] rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              >
                {ASL_DICTIONARY.map((entry) => (
                  <option key={entry.id} value={entry.gloss}>
                    {entry.gloss} — {entry.meanings.en}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={customGloss}
                onChange={(e) => setCustomGloss(e.target.value)}
                placeholder="Or custom gloss (e.g. I_KNOW)"
                aria-label="Custom sign gloss"
                className="w-48 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />

              <button
                type="button"
                onClick={startRecording}
                disabled={isRecording}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold"
              >
                {isRecording ? <Save className="w-4 h-4 animate-pulse" /> : <Play className="w-4 h-4" />}
                <span>{isRecording ? 'Capturing 15 frames...' : 'Record Sample'}</span>
              </button>
            </div>

            {statusMsg && (
              <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-xl px-3 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {testMatch && (
              <div className="text-xs text-indigo-200 bg-indigo-950/40 border border-indigo-500/30 rounded-xl px-3 py-2">
                Live Personalized Test Match: <strong>{testMatch}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Saved Calibration Samples */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-400" />
              <h2 className="font-semibold text-base text-white">
                Saved Local Samples ({samples.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={async () => {
                await indexedDbService.clearCalibrationSamples();
                await loadSamples();
                setTestMatch(null);
              }}
              disabled={samples.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-xs text-rose-300 disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          </div>

          {samples.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No personal samples recorded yet. Start the camera and record 2–3 examples per sign.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {samples.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{s.gloss}</div>
                    <div className="text-slate-400">
                      {s.sequenceFrames.length} frames • {s.handedness.join(' + ')} •{' '}
                      {new Date(s.createdAt).toLocaleTimeString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await indexedDbService.deleteCalibrationSample(s.id);
                      await loadSamples();
                    }}
                    aria-label={`Delete sample for ${s.gloss}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
