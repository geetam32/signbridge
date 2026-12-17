import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Sparkles, Volume2 } from 'lucide-react';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { RecognitionStatusPanel } from '../components/translator/RecognitionStatusPanel';
import { SignBridgeMascot3D } from '../components/avatar/SignBridgeMascot3D';
import type { MascotAnimationState } from '../components/avatar/mascotStates';
import { SentenceBuilderPanel } from '../components/translator/SentenceBuilderPanel';
import { VoiceWaveform } from '../components/common/VoiceWaveform';
import { SectionStaggerItem } from '../components/animations/SectionTransition';
import { useTranslatorStore } from '../stores/useTranslatorStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { recognitionPipeline } from '../services/ai/signClassifier';
import { indexedDbService } from '../services/indexedDbService';
import { speechService } from '../services/speechService';
import {
  refineSentenceWithBackend,
  translateWithBackend,
} from '../services/sentenceBuilder';
import { ASL_DICTIONARY } from '../data/aslDictionary';
import type { FrameLandmarks } from '../types/sign';

export const LiveTranslatorPage: React.FC = () => {
  const {
    tokens,
    editedSentence,
    sentenceResult,
    recognition: recState,
    setRecognition,
    addToken,
    clearSentence,
    setEditedSentence,
    confirmSentence,
    setCameraActive,
    setLightingScore,
  } = useTranslatorStore();

  const mascotState: MascotAnimationState =
    recState.status === 'recognized'
      ? 'success'
      : recState.status === 'processing' || recState.status === 'detecting'
      ? 'ai_processing'
      : recState.status === 'waiting_for_hands'
      ? 'sign_mode'
      : recState.status === 'low_confidence'
      ? 'listening'
      : 'idle';

  const { signLanguage, recognition: recSettings, speech, isOnline, updateRecognition } = useSettingsStore();
  const [recognitionMode, setRecognitionMode] = useState<'words' | 'asl-alphabets' | 'asl-numbers'>('words');
  const [autoSpeakSigns, setAutoSpeakSigns] = useState(false);
  const [autoSentenceOnPause, setAutoSentenceOnPause] = useState(true);
  const [voiceBanner, setVoiceBanner] = useState<string | null>(null);

  const handsAbsentSinceRef = useRef<number | null>(null);
  const lastCameraGlossRef = useRef<string | null>(null);
  const finalizedForTokenLenRef = useRef<number>(0);
  const needsFreshSentenceRef = useRef<boolean>(false);
  const isFinalizingRef = useRef(false);

  useEffect(() => {
    recognitionPipeline.init();
    indexedDbService.getAllCalibrationSamples().then((samples) => {
      recognitionPipeline.updateCalibratedSamples(samples);
    });
  }, []);

  useEffect(() => {
    if (tokens.length === 0) {
      finalizedForTokenLenRef.current = 0;
    }
  }, [tokens.length]);

  const finalizeSentenceFromBuffer = useCallback(async () => {
    const state = useTranslatorStore.getState();
    if (
      isFinalizingRef.current ||
      state.tokens.length < 1 ||
      state.tokens.length === finalizedForTokenLenRef.current
    ) {
      return;
    }
    isFinalizingRef.current = true;
    finalizedForTokenLenRef.current = state.tokens.length;

    try {
      let finalSentence =
        state.editedSentence.trim() || state.sentenceResult.suggestedSentence;
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

      if (recSettings.useLlmRefinement && isOnline && state.tokens.length >= 2) {
        const refined = await refineSentenceWithBackend(
          state.tokens,
          finalSentence,
          apiBase
        );
        if (refined.refinedSentence) {
          finalSentence = refined.refinedSentence;
          setEditedSentence(finalSentence);
        }
      }

      if (finalSentence) {
        confirmSentence();
        needsFreshSentenceRef.current = true;
        let textToSpeak =
          speech.language === 'en'
            ? finalSentence
            : state.sentenceResult.translations[speech.language] || finalSentence;

        if (speech.language !== 'en' && isOnline) {
          const tr = await translateWithBackend(finalSentence, speech.language, apiBase);
          if (tr.usedLlm && tr.translatedText) {
            textToSpeak = tr.translatedText;
          }
        }

        const res = speechService.speak(textToSpeak, speech.language, {
          rate: speech.speechRate,
          volume: speech.volume,
          voiceURI: speech.selectedVoiceURI,
          fallbackEnglishText: finalSentence,
        });
        setVoiceBanner(
          res.ok
            ? `Sentence identified: "${textToSpeak}"`
            : `Sentence identified: "${finalSentence}"`
        );
      }
    } finally {
      isFinalizingRef.current = false;
    }
  }, [
    confirmSentence,
    isOnline,
    recSettings.useLlmRefinement,
    setEditedSentence,
    speech.language,
    speech.selectedVoiceURI,
    speech.speechRate,
    speech.volume,
  ]);

  const handleFrameLandmarks = useCallback(
    async (frame: FrameLandmarks | null, fps: number) => {
      if (frame) {
        setLightingScore(frame.lightingScore);
      }
      const result = await recognitionPipeline.processFrame(frame, fps, {
        confidenceThreshold: recSettings.confidenceThreshold,
        unknownThreshold: recSettings.unknownThreshold,
        duplicateCooldownMs: recSettings.duplicateCooldownMs,
        mode: recognitionMode,
      });
      setRecognition(result);

      if (result.status === 'waiting_for_hands') {
        if (handsAbsentSinceRef.current === null) {
          handsAbsentSinceRef.current = Date.now();
        } else {
          const absentMs = Date.now() - handsAbsentSinceRef.current;
          if (absentMs >= 600) {
            lastCameraGlossRef.current = null;
          }
          if (autoSentenceOnPause && absentMs >= 1400) {
            void finalizeSentenceFromBuffer();
          }
        }
        return;
      }

      handsAbsentSinceRef.current = null;

      if (result.acceptedGloss) {
        // Avoid repeating the exact same held sign until hands pause/change
        if (lastCameraGlossRef.current === result.acceptedGloss && !needsFreshSentenceRef.current) {
          return;
        }
        if (needsFreshSentenceRef.current) {
          clearSentence();
          needsFreshSentenceRef.current = false;
        }
        lastCameraGlossRef.current = result.acceptedGloss;
        addToken(result.acceptedGloss);

        if (autoSpeakSigns) {
          const entry = ASL_DICTIONARY.find((s) => s.gloss === result.acceptedGloss);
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
              ? res.reason || `Spoke word: "${wordToSpeak}"`
              : res.reason || 'Voice playback unavailable.'
          );
        }
      }
    },
    [
      addToken,
      autoSentenceOnPause,
      autoSpeakSigns,
      clearSentence,
      finalizeSentenceFromBuffer,
      recSettings.confidenceThreshold,
      recSettings.duplicateCooldownMs,
      recSettings.unknownThreshold,
      recognitionMode,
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
        message: 'DEMO SIMULATION: Simulated ASL sequence I + WATER + WANT.',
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
            {signLanguage === 'isl'
              ? 'ISL Focus Active (use Calibration to record custom ISL gestures and Dictionary for A–Z ISL Drive videos). Primary real-time camera classifier runs ASL words, numbers, and one-handed A–Z.'
              : 'ASL Mode Active – Primary American Sign Language classifier. Sign words or one-handed A–Z letters, then lower your hands briefly to finalize and speak.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setRecognitionMode('words');
                recognitionPipeline.reset();
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                recognitionMode === 'words'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Words &amp; Sentences
            </button>
            <button
              type="button"
              onClick={() => {
                setRecognitionMode('asl-alphabets');
                recognitionPipeline.reset();
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                recognitionMode === 'asl-alphabets'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              ASL A–Z
            </button>
            <button
              type="button"
              onClick={() => {
                setRecognitionMode('asl-numbers');
                recognitionPipeline.reset();
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                recognitionMode === 'asl-numbers'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Numbers (1–10)
            </button>
          </div>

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
              checked={autoSentenceOnPause}
              onChange={(e) => setAutoSentenceOnPause(e.target.checked)}
              className="rounded border-slate-600"
            />
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Auto-Sentence on Pause</span>
          </label>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={autoSpeakSigns}
              onChange={(e) => setAutoSpeakSigns(e.target.checked)}
              className="rounded border-slate-600"
            />
            <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Speak Each Word</span>
          </label>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={recSettings.enableDemoMode}
              onChange={(e) => updateRecognition({ enableDemoMode: e.target.checked })}
              className="rounded border-slate-600"
            />
            <span>Demo Controls</span>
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
        <div
          role="status"
          className="glass-card px-4 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs text-[var(--text-primary)]"
        >
          <span>{voiceBanner}</span>
          <VoiceWaveform active label="Voice Active" />
        </div>
      )}

      {recognitionMode === 'asl-alphabets' && (
        <div className="px-4 py-2.5 rounded-xl bg-sky-950/35 border border-sky-500/35 text-xs text-sky-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>ASL Alphabets Mode Active:</strong> Official one-handed American Sign Language (ASL A–Z fingerspelling, including dynamic J &amp; Z).
          </span>
        </div>
      )}

      {recognitionMode === 'asl-numbers' && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/35 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>ASL Numbers Mode Active:</strong> Recognizes numbers 1–10 (and 0) aligned with the ASL Alphabet &amp; Numbers reference chart.
          </span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <SectionStaggerItem>
            <WebcamSignCanvas
              onFrameLandmarks={handleFrameLandmarks}
              onCameraStateChange={setCameraActive}
            />
          </SectionStaggerItem>

          {/* Live Detected Sentence Banner (Word-by-word animated text) */}
          <SectionStaggerItem>
            <div className="glass-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs space-y-1">
                <div className="text-emerald-500 font-semibold">
                  Detected Sentence ({tokens.length} {tokens.length === 1 ? 'word' : 'words'})
                </div>
                <div className="text-sm font-medium text-[var(--text-primary)] flex flex-wrap gap-x-1.5 gap-y-0.5">
                  {editedSentence || sentenceResult.suggestedSentence ? (
                    (editedSentence || sentenceResult.suggestedSentence)
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((word, idx) => (
                        <motion.span
                          key={`${word}-${idx}`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: Math.min(idx * 0.045, 0.35) }}
                          className="inline-block"
                        >
                          {word}
                        </motion.span>
                      ))
                  ) : (
                    <span className="text-[var(--text-secondary)]">Sign multiple words to form a sentence...</span>
                  )}
                </div>
              </div>
              {tokens.length >= 2 && (
                <button
                  type="button"
                  onClick={() => void finalizeSentenceFromBuffer()}
                  className="btn-gold-primary px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                >
                  Refine &amp; Speak Sentence
                </button>
              )}
            </div>
          </SectionStaggerItem>

          <SectionStaggerItem>
            <SentenceBuilderPanel />
          </SectionStaggerItem>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <SectionStaggerItem>
            <RecognitionStatusPanel
              recognition={recState}
              onAcceptToken={(gloss) => addToken(gloss)}
              onRepeatRequested={() => recognitionPipeline.reset()}
            />
          </SectionStaggerItem>
          <SectionStaggerItem>
            <div className="glass-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  AI Assistant Mascot
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Visual companion • MediaPipe tracks ASL
                </span>
              </div>
              <SignBridgeMascot3D
                state={mascotState}
                compact
                showControls={false}
                transparentBackground
              />
            </div>
          </SectionStaggerItem>
        </div>
      </div>
    </div>
  );
};
