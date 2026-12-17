import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type {
  AccessibilitySettings,
  PrivacySettings,
  RecognitionSettings,
  SpeechSettings,
} from '../types/settings';
import type { SignLanguageMode, SupportedLanguage } from '../types/sign';

function createSafeStorage(): StateStorage {
  const mem = new Map<string, string>();
  const getWebStorage = () => {
    try {
      if (
        typeof window !== 'undefined' &&
        window.localStorage &&
        typeof window.localStorage.getItem === 'function' &&
        typeof window.localStorage.setItem === 'function'
      ) {
        return window.localStorage;
      }
    } catch {
      // Ignore storage access errors
    }
    return null;
  };
  return {
    getItem: (name) => {
      const web = getWebStorage();
      return web ? web.getItem(name) : (mem.get(name) ?? null);
    },
    setItem: (name, value) => {
      const web = getWebStorage();
      if (web) web.setItem(name, value);
      else mem.set(name, value);
    },
    removeItem: (name) => {
      const web = getWebStorage();
      if (web) web.removeItem(name);
      else mem.delete(name);
    },
  };
}

function detectInitialTheme(): AccessibilitySettings['theme'] {
  try {
    if (typeof window !== 'undefined') {
      const direct =
        window.localStorage && typeof window.localStorage.getItem === 'function'
          ? window.localStorage.getItem('signbridge-theme')
          : null;
      if (direct === 'light' || direct === 'dark' || direct === 'high-contrast') {
        return direct;
      }
      const saved =
        window.localStorage && typeof window.localStorage.getItem === 'function'
          ? window.localStorage.getItem('signbridge-settings')
          : null;
      if (!saved && typeof window.matchMedia === 'function') {
        if (window.matchMedia('(prefers-color-scheme: light)').matches) {
          return 'light';
        }
      }
    }
  } catch {
    // Fallback cleanly in SSR / restricted environments
  }
  return 'dark';
}

interface SettingsState {
  signLanguage: SignLanguageMode;
  accessibility: AccessibilitySettings;
  speech: SpeechSettings;
  recognition: RecognitionSettings;
  privacy: PrivacySettings;
  isOnline: boolean;
  setSignLanguage: (mode: SignLanguageMode) => void;
  setOnline: (online: boolean) => void;
  updateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
  updateSpeech: (patch: Partial<SpeechSettings>) => void;
  setLanguage: (language: SupportedLanguage) => void;
  updateRecognition: (patch: Partial<RecognitionSettings>) => void;
  updatePrivacy: (patch: Partial<PrivacySettings>) => void;
  resetDefaults: () => void;
}

const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  theme: detectInitialTheme(),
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
  enablePoseTracking: true,
  enableDemoMode: false,
  useLlmRefinement: true,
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
      signLanguage: 'isl',
      accessibility: DEFAULT_ACCESSIBILITY,
      speech: DEFAULT_SPEECH,
      recognition: DEFAULT_RECOGNITION,
      privacy: DEFAULT_PRIVACY,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,

      setSignLanguage: (signLanguage) => set({ signLanguage }),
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
          signLanguage: 'isl',
          accessibility: DEFAULT_ACCESSIBILITY,
          speech: DEFAULT_SPEECH,
          recognition: DEFAULT_RECOGNITION,
          privacy: DEFAULT_PRIVACY,
        }),
    }),
    {
      name: 'signbridge-settings',
      storage: createJSONStorage(() => createSafeStorage()),
      partialize: (state) => ({
        signLanguage: state.signLanguage,
        accessibility: state.accessibility,
        speech: state.speech,
        recognition: state.recognition,
        privacy: state.privacy,
      }),
    }
  )
);
