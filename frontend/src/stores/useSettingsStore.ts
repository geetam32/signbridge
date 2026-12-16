import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AccessibilitySettings,
  PrivacySettings,
  RecognitionSettings,
  SpeechSettings,
} from '../types/settings';
import type { SupportedLanguage } from '../types/sign';

interface SettingsState {
  accessibility: AccessibilitySettings;
  speech: SpeechSettings;
  recognition: RecognitionSettings;
  privacy: PrivacySettings;
  isOnline: boolean;
  setOnline: (online: boolean) => void;
  updateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
  updateSpeech: (patch: Partial<SpeechSettings>) => void;
  setLanguage: (language: SupportedLanguage) => void;
  updateRecognition: (patch: Partial<RecognitionSettings>) => void;
  updatePrivacy: (patch: Partial<PrivacySettings>) => void;
  resetDefaults: () => void;
}

const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  theme: 'dark',
  fontSize: 'normal',
  reducedMotion: false,
  visualNotifications: true,
  highContrastBorders: false,
  audioCaptions: true,
};

const DEFAULT_SPEECH: SpeechSettings = {
  language: 'en',
  speechRate: 1,
  volume: 1,
  selectedVoiceURI: null,
};

const DEFAULT_RECOGNITION: RecognitionSettings = {
  confidenceThreshold: 0.72,
  unknownThreshold: 0.45,
  duplicateCooldownMs: 1400,
  enablePoseTracking: false,
  enableDemoMode: false,
  useLlmRefinement: false,
};

const DEFAULT_PRIVACY: PrivacySettings = {
  saveHistoryLocally: false,
  allowConsentedFeedback: false,
  cameraConsentGranted: false,
  micConsentGranted: false,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      accessibility: DEFAULT_ACCESSIBILITY,
      speech: DEFAULT_SPEECH,
      recognition: DEFAULT_RECOGNITION,
      privacy: DEFAULT_PRIVACY,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,

      setOnline: (isOnline) => set({ isOnline }),
      updateAccessibility: (patch) =>
        set((s) => ({ accessibility: { ...s.accessibility, ...patch } })),
      updateSpeech: (patch) =>
        set((s) => ({ speech: { ...s.speech, ...patch } })),
      setLanguage: (language) =>
        set((s) => ({ speech: { ...s.speech, language } })),
      updateRecognition: (patch) =>
        set((s) => ({ recognition: { ...s.recognition, ...patch } })),
      updatePrivacy: (patch) =>
        set((s) => ({ privacy: { ...s.privacy, ...patch } })),
      resetDefaults: () =>
        set({
          accessibility: DEFAULT_ACCESSIBILITY,
          speech: DEFAULT_SPEECH,
          recognition: DEFAULT_RECOGNITION,
          privacy: DEFAULT_PRIVACY,
        }),
    }),
    {
      name: 'signbridge-settings',
      partialize: (state) => ({
        accessibility: state.accessibility,
        speech: state.speech,
        recognition: state.recognition,
        privacy: state.privacy,
      }),
    }
  )
);
