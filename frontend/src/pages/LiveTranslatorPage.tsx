import React, { useCallback, useEffect, useState } from 'react';
import { Play, Sparkles, Volume2 } from 'lucide-react';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { RecognitionStatusPanel } from '../components/translator/RecognitionStatusPanel';
import { SentenceBuilderPanel } from '../components/translator/SentenceBuilderPanel';
import { useTranslatorStore } from '../stores/useTranslatorStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { recognitionPipeline } from '../services/ai/signClassifier';
import { indexedDbService } from '../services/indexedDbService';
import { speechService } from '../services/speechService';
import { ISL_DICTIONARY } from '../data/islDictionary';
import type { FrameLandmarks } from '../types/sign';

export const LiveTranslatorPage: React.FC = () => {
  const {
    recognition: recState,
    setRecognition,
    addToken,
    setCameraActive,
    setLightingScore,
  } = useTranslatorStore();

  const { recognition: recSettings, speech, updateRecognition } = useSettingsStore();
  const [autoSpeakSigns, setAutoSpeakSigns] = useState(true);
  const [voiceBanner, setVoiceBanner] = useState<string | null>(null);

  useEffect(() => {
    recognitionPipeline.init();
    indexedDbService.getAllCalibrationSamples().then((samples) => {
      recognitionPipeline.updateCalibratedSamples(samples);
    });
  }, []);

  const handleFrameLandmarks = useCallback(
    async (frame: FrameLandmarks | null, fps: number) => {
      if (frame) {
        setLightingScore(frame.lightingScore);
      }
      const result = await recognitionPipeline.processFrame(frame, fps, {
        confidenceThreshold: recSettings.confidenceThreshold,
        unknownThreshold: recSettings.unknownThreshold,
        duplicateCooldownMs: recSettings.duplicateCooldownMs,
      });
      setRecognition(result);
      if (result.acceptedGloss) {
        addToken(result.acceptedGloss);
        if (autoSpeakSigns) {
          const entry = ISL_DICTIONARY.find((s) => s.gloss === result.acceptedGloss);
          const englishFallback = entry
            ? entry.meanings.en
            : result.acceptedGloss.toLowerCase().replace(/_/g, ' ');
          const wordToSpeak = entry
            ? entry.meanings[speech.language] || englishFallback
            : englishFallback;
          const res = speechService.speak(wordToSpeak, speech.language, {
            rate: speech.speechRate,
            volume: speech.volume,
            voiceURI: speech.selectedVoiceURI,
            fallbackEnglishText: englishFallback,
          });
          setVoiceBanner(
            res.ok
              ? res.reason || `Spoke: "${wordToSpeak}"`
              : res.reason || 'Voice playback unavailable.'
          );
        }
      }
    },
    [
      addToken,
      autoSpeakSigns,
      recSettings.confidenceThreshold,
      recSettings.duplicateCooldownMs,
      recSettings.unknownThreshold,
      setLightingScore,
      setRecognition,
      speech.language,
      speech.selectedVoiceURI,
      speech.speechRate,
      speech.volume,
    ]
  );

  // Explicit developer/hackathon demonstration fallback
  const simulateDemoStep = (step: 'water_phrase' | 'unknown_sign') => {
    if (step === 'water_phrase') {
      ['I', 'WATER', 'WANT'].forEach((t) => addToken(t));
      setRecognition({
        status: 'recognized',
        topPredictions: [
          { gloss: 'WANT', confidence: 0.91, isUnknown: false, source: 'demo' },
          { gloss: 'NEED', confidence: 0.06, isUnknown: false, source: 'demo' },
          { gloss: 'HELP', confidence: 0.03, isUnknown: false, source: 'demo' },
        ],
        acceptedGloss: 'WANT',
        detectedHands: 2,
        handedness: ['Left', 'Right'],
        latencyMs: 14,
        fps: 30,
        modelAvailable: false,
        modelMode: 'demo-simulation',
        message: 'DEMO SIMULATION: Simulated ISL sequence I + WATER + WANT.',
      });
    } else {
      setRecognition({
        status: 'unknown_sign',
        topPredictions: [
          { gloss: 'WATER', confidence: 0.34, isUnknown: false, source: 'demo' },
          { gloss: 'PLEASE', confidence: 0.28, isUnknown: false, source: 'demo' },
          { gloss: 'HELLO', confidence: 0.19, isUnknown: false, source: 'demo' },
        ],
        acceptedGloss: null,
        detectedHands: 1,
        handedness: ['Right'],
        latencyMs: 16,
        fps: 30,
        modelAvailable: false,
        modelMode: 'demo-simulation',
        message:
          'DEMO SIMULATION: Confidence below threshold (34%). Clarification requested—nothing spoken.',
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Live AI Sign Language Translator</h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time MediaPipe landmark extraction, confidence-gated sign recognition, and ISL sentence construction.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const res = speechService.speak(
                speech.language === 'te'
                  ? 'నమస్కారం'
                  : speech.language === 'hi'
                    ? 'नमस्ते'
                    : 'Voice output ready',
                speech.language,
                {
                  rate: speech.speechRate,
                  volume: speech.volume,
                  voiceURI: speech.selectedVoiceURI,
                  fallbackEnglishText: 'Voice output ready',
                }
              );
              setVoiceBanner(res.reason || 'Voice test triggered.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 text-xs font-semibold"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Test Voice</span>
          </button>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={autoSpeakSigns}
              onChange={(e) => setAutoSpeakSigns(e.target.checked)}
              className="rounded border-slate-600"
            />
            <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Auto-Speak Detected Signs</span>
          </label>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={recSettings.enableDemoMode}
              onChange={(e) => updateRecognition({ enableDemoMode: e.target.checked })}
              className="rounded border-slate-600"
            />
            <span>Show Hackathon Demo Controls</span>
          </label>
        </div>
      </div>

      {recSettings.enableDemoMode && (
        <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-950/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-amber-200">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              <strong>Explicit Demo Simulation Mode:</strong> For hackathon walkthroughs when no trained ONNX model is loaded.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => simulateDemoStep('water_phrase')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-100 text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Simulate: I + WATER + WANT</span>
            </button>
            <button
              type="button"
              onClick={() => simulateDemoStep('unknown_sign')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-100 text-xs font-semibold"
            >
              <span>Simulate: Unknown Sign Rejection</span>
            </button>
          </div>
        </div>
      )}

      {voiceBanner && (
        <div role="status" className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200">
          {voiceBanner}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <WebcamSignCanvas
            onFrameLandmarks={handleFrameLandmarks}
            onCameraStateChange={setCameraActive}
          />
          <SentenceBuilderPanel />
        </div>

        <div className="lg:col-span-5">
          <RecognitionStatusPanel
            recognition={recState}
            onAcceptToken={(gloss) => addToken(gloss)}
            onRepeatRequested={() => recognitionPipeline.reset()}
          />
        </div>
      </div>
    </div>
  );
};
