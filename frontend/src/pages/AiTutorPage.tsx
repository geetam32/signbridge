import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, RotateCcw } from 'lucide-react';
import { CATEGORY_LABELS, ISL_DICTIONARY } from '../data/islDictionary';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { computeDtwDistance, extractFrameFeatureVector } from '../services/ai/landmarkProcessor';
import { indexedDbService } from '../services/indexedDbService';
import type { FrameLandmarks, SignCategory } from '../types/sign';
import { useSettingsStore } from '../stores/useSettingsStore';

export const AiTutorPage: React.FC = () => {
  const [category, setCategory] = useState<'all' | SignCategory>('greetings');
  const [selectedId, setSelectedId] = useState<string>('isl-hello');
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [practiceScore, setPracticeScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>('Start camera to practice hand positioning.');
  const bufferRef = useRef<number[][]>([]);
  const { speech } = useSettingsStore();

  useEffect(() => {
    indexedDbService.getPreference<string[]>('tutor_completed', []).then(setCompletedIds);
  }, []);

  const filtered = ISL_DICTIONARY.filter(
    (s) => category === 'all' || s.category === category
  );
  const currentSign = ISL_DICTIONARY.find((s) => s.id === selectedId) || filtered[0] || ISL_DICTIONARY[0];

  const handlePracticeFrame = useCallback(
    async (frame: FrameLandmarks | null) => {
      if (!frame || frame.handedness.length === 0) {
        setFeedback('Position your hand(s) clearly in frame to begin.');
        return;
      }

      if (currentSign.twoHanded && frame.handedness.length < 2) {
        setFeedback(`This is a two-handed sign (${currentSign.gloss}). Show both hands.`);
        return;
      }

      const vec = extractFrameFeatureVector(frame);
      bufferRef.current.push(vec);
      if (bufferRef.current.length > 20) bufferRef.current.shift();

      if (bufferRef.current.length >= 10) {
        // Compare against calibrated samples if available, otherwise give honest hand-presence/stability feedback
        const samples = await indexedDbService.getAllCalibrationSamples();
        const matching = samples.filter((s) => s.gloss === currentSign.gloss);

        if (matching.length > 0) {
          const dist = computeDtwDistance(bufferRef.current, matching[0].sequenceFrames);
          const sim = Math.max(0, Math.min(100, Math.round(Math.exp(-dist * 2.2) * 100)));
          setPracticeScore(sim);
          setFeedback(
            sim >= 70
              ? `Motion similarity: ${sim}% (compared against your calibrated reference).`
              : `Motion similarity: ${sim}%. Adjust timing and hand shape, then retry.`
          );
          if (sim >= 70 && !completedIds.includes(currentSign.id)) {
            const next = [...completedIds, currentSign.id];
            setCompletedIds(next);
            await indexedDbService.setPreference('tutor_completed', next);
          }
        } else {
          setFeedback(
            `Hand tracking active (${frame.handedness.join(' + ')}). Calibrate "${currentSign.gloss}" in Calibration to enable DTW motion comparison.`
          );
        }
      }
    },
    [completedIds, currentSign]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">AI Sign Language Learning Coach</h1>
          <p className="text-sm text-slate-400 mt-1">
            Practice ISL signs with step-by-step instructions and live landmark feedback.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 text-xs font-semibold">
          <Award className="w-4 h-4" />
          <span>Progress: {completedIds.length} / {ISL_DICTIONARY.length} signs practiced</span>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setCategory(key as 'all' | SignCategory)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              category === key
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Lesson Selector */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-700/60 bg-slate-900/70 p-4 space-y-2 max-h-[540px] overflow-y-auto">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
            Lessons ({filtered.length})
          </h2>
          {filtered.map((item) => {
            const done = completedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  setPracticeScore(null);
                  bufferRef.current = [];
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs transition-colors ${
                  currentSign.id === item.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-950/60 hover:bg-slate-800 text-slate-200'
                }`}
              >
                <div>
                  <div className="font-semibold">{item.gloss}</div>
                  <div className="opacity-75">{item.meanings[speech.language]}</div>
                </div>
                {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Demonstration + Live Camera Practice */}
        <div className="lg:col-span-8 space-y-6">
          <SignDemonstrationPlayer signs={[currentSign]} language={speech.language} />

          <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base text-white">Live Practice Camera</h2>
              <button
                type="button"
                onClick={() => {
                  bufferRef.current = [];
                  setPracticeScore(null);
                  setFeedback('Buffer cleared. Perform the sign again.');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>

            <WebcamSignCanvas onFrameLandmarks={handlePracticeFrame} compact />

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Practice Feedback</span>
                {practiceScore !== null && (
                  <span className="font-semibold text-indigo-300">
                    DTW Similarity: {practiceScore}%
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-200">{feedback}</p>
              <p className="text-[11px] text-slate-500">
                Note: Motion similarity is measured from hand landmarks only and does not represent complete ISL proficiency.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
