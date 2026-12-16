import type { SupportedLanguage } from './sign';

export type ThemeMode = 'dark' | 'light' | 'high-contrast';
export type FontSizeScale = 'normal' | 'large' | 'xlarge';

export interface AccessibilitySettings {
  theme: ThemeMode;
  fontSize: FontSizeScale;
  reducedMotion: boolean;
  visualNotifications: boolean;
  highContrastBorders: boolean;
  audioCaptions: boolean;
}

export interface SpeechSettings {
  language: SupportedLanguage;
  speechRate: number; // 0.5 to 1.5
  volume: number; // 0 to 1
  selectedVoiceURI: string | null;
}

export interface RecognitionSettings {
  confidenceThreshold: number; // 0.4 to 0.95 (default 0.72)
  unknownThreshold: number; // 0.2 to 0.65 (default 0.45)
  duplicateCooldownMs: number; // 800 to 3000 (default 1400)
  enablePoseTracking: boolean;
  enableDemoMode: boolean; // Explicit developer/hackathon demo fallback
  useLlmRefinement: boolean; // Optional constrained backend Gemini refinement
}

export interface PrivacySettings {
  saveHistoryLocally: boolean; // False by default (session-only)
  allowConsentedFeedback: boolean; // False by default
  cameraConsentGranted: boolean;
  micConsentGranted: boolean;
}
