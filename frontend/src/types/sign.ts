export type SupportedLanguage = 'en' | 'te' | 'hi';

export type RecognitionStatus =
  | 'idle'
  | 'waiting_for_hands'
  | 'detecting'
  | 'processing'
  | 'recognized'
  | 'low_confidence'
  | 'unknown_sign'
  | 'repeat_required'
  | 'camera_error';

export type SignCategory =
  | 'alphabets'
  | 'numbers'
  | 'greetings'
  | 'everyday'
  | 'food_water'
  | 'education'
  | 'transportation'
  | 'emergency';

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface FrameLandmarks {
  timestamp: number;
  leftHand?: LandmarkPoint[];
  rightHand?: LandmarkPoint[];
  pose?: LandmarkPoint[];
  handedness: ('Left' | 'Right')[];
  lightingScore: number; // 0-100 estimated frame luma quality
}

export interface SignPrediction {
  gloss: string;
  confidence: number;
  isUnknown: boolean;
  source: 'onnx' | 'calibrated' | 'geometric' | 'demo';
}

export type ModelMode =
  | 'onnx'
  | 'calibrated-knn'
  | 'geometric-landmarks'
  | 'demo-simulation'
  | 'unavailable';

export interface RecognitionResult {
  status: RecognitionStatus;
  topPredictions: SignPrediction[];
  acceptedGloss: string | null;
  detectedHands: number;
  handedness: ('Left' | 'Right')[];
  latencyMs: number;
  fps: number;
  modelAvailable: boolean;
  modelMode: ModelMode;
  message?: string;
}

export interface SignDictionaryEntry {
  id: string;
  gloss: string;
  islGrammarNote?: string;
  meanings: Record<SupportedLanguage, string>;
  category: SignCategory;
  twoHanded: boolean;
  isDynamic: boolean;
  motionInstructions: string;
  demonstrationSource: string;
  videoUrl?: string;
  license: string;
  reviewStatus: 'educator-reviewed' | 'community-draft' | 'unverified';
  modelCompatibility: 'supported' | 'calibrated-only' | 'dictionary-only';
  regionalVariations?: string[];
  avatarPoseKey?: string;
}

export interface SentenceConstructionResult {
  tokens: string[];
  suggestedSentence: string;
  alternatives: string[];
  translations: Record<SupportedLanguage, string>;
  ruleApplied: string;
  usedLlmRefinement: boolean;
}

export interface CalibratedSample {
  id: string;
  gloss: string;
  featureVector: number[];
  sequenceFrames: number[][];
  handedness: ('Left' | 'Right')[];
  createdAt: number;
}
