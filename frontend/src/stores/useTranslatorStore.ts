import { create } from 'zustand';
import type { RecognitionResult, SentenceConstructionResult } from '../types/sign';
import { buildSentenceFromTokens } from '../services/sentenceBuilder';

interface TranslatorState {
  tokens: string[];
  editedSentence: string;
  confirmedSentence: string | null;
  sentenceResult: SentenceConstructionResult;
  recognition: RecognitionResult;
  lightingScore: number;
  isCameraActive: boolean;

  setCameraActive: (active: boolean) => void;
  setLightingScore: (score: number) => void;
  setRecognition: (result: RecognitionResult) => void;
  addToken: (gloss: string) => void;
  removeTokenAt: (index: number) => void;
  undoLastToken: () => void;
  clearSentence: () => void;
  setEditedSentence: (text: string) => void;
  confirmSentence: () => string;
}

const INITIAL_RECOGNITION: RecognitionResult = {
  status: 'idle',
  topPredictions: [],
  acceptedGloss: null,
  detectedHands: 0,
  handedness: [],
  latencyMs: 0,
  fps: 0,
  modelAvailable: false,
  modelMode: 'unavailable',
  message: 'Start the camera to begin sign recognition.',
};

export const useTranslatorStore = create<TranslatorState>((set, get) => ({
  tokens: [],
  editedSentence: '',
  confirmedSentence: null,
  sentenceResult: buildSentenceFromTokens([]),
  recognition: INITIAL_RECOGNITION,
  lightingScore: 70,
  isCameraActive: false,

  setCameraActive: (isCameraActive) => set({ isCameraActive }),
  setLightingScore: (lightingScore) => set({ lightingScore }),
  setRecognition: (recognition) => set({ recognition }),

  addToken: (gloss) => {
    const nextTokens = [...get().tokens, gloss.toUpperCase()];
    const sentenceResult = buildSentenceFromTokens(nextTokens);
    set({
      tokens: nextTokens,
      sentenceResult,
      editedSentence: sentenceResult.suggestedSentence,
      confirmedSentence: null,
    });
  },

  removeTokenAt: (index) => {
    const nextTokens = get().tokens.filter((_, i) => i !== index);
    const sentenceResult = buildSentenceFromTokens(nextTokens);
    set({
      tokens: nextTokens,
      sentenceResult,
      editedSentence: sentenceResult.suggestedSentence,
      confirmedSentence: null,
    });
  },

  undoLastToken: () => {
    const nextTokens = get().tokens.slice(0, -1);
    const sentenceResult = buildSentenceFromTokens(nextTokens);
    set({
      tokens: nextTokens,
      sentenceResult,
      editedSentence: sentenceResult.suggestedSentence,
      confirmedSentence: null,
    });
  },

  clearSentence: () => {
    set({
      tokens: [],
      editedSentence: '',
      confirmedSentence: null,
      sentenceResult: buildSentenceFromTokens([]),
    });
  },

  setEditedSentence: (editedSentence) => set({ editedSentence, confirmedSentence: null }),

  confirmSentence: () => {
    const text = get().editedSentence.trim() || get().sentenceResult.suggestedSentence;
    set({ confirmedSentence: text });
    return text;
  },
}));
