import type { SupportedLanguage } from '../types/sign';

const LANG_LOCALE_MAP: Record<SupportedLanguage, string[]> = {
  en: ['en-IN', 'en-US', 'en-GB', 'en'],
  te: ['te-IN', 'te'],
  hi: ['hi-IN', 'hi'],
};

export interface SpeechResult {
  ok: boolean;
  reason?: string;
  usedFallbackEnglish?: boolean;
}

export const speechService = {
  isTtsSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  },

  isSttSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  },

  getVoicesForLanguage(language: SupportedLanguage): SpeechSynthesisVoice[] {
    if (!this.isTtsSupported()) return [];
    const voices = window.speechSynthesis.getVoices();
    const prefixes = LANG_LOCALE_MAP[language];
    return voices.filter((v) =>
      prefixes.some((prefix) => v.lang.toLowerCase().startsWith(prefix.toLowerCase()))
    );
  },

  speak(
    text: string,
    language: SupportedLanguage,
    options?: {
      rate?: number;
      volume?: number;
      voiceURI?: string | null;
      fallbackEnglishText?: string;
    }
  ): SpeechResult {
    if (!text.trim()) {
      return { ok: false, reason: 'No text provided to speak.' };
    }
    if (!this.isTtsSupported()) {
      return {
        ok: false,
        reason: 'Text-to-Speech is not supported in this browser. Text caption is displayed instead.',
      };
    }

    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const matchingVoices = this.getVoicesForLanguage(language);

    let targetText = text;
    let targetLang = LANG_LOCALE_MAP[language][0];
    let chosenVoice: SpeechSynthesisVoice | undefined;
    let usedFallbackEnglish = false;

    if (options?.voiceURI) {
      chosenVoice = voices.find((v) => v.voiceURI === options.voiceURI);
    }

    if (!chosenVoice && matchingVoices.length > 0) {
      chosenVoice = matchingVoices[0];
    }

    // If non-English voice is unavailable on this OS/browser, fall back to English voice if fallback text is provided
    if (!chosenVoice && voices.length > 0 && language !== 'en') {
      const enVoices = this.getVoicesForLanguage('en');
      if (options?.fallbackEnglishText && enVoices.length > 0) {
        targetText = options.fallbackEnglishText;
        targetLang = 'en-IN';
        chosenVoice = enVoices[0];
        usedFallbackEnglish = true;
      } else {
        return {
          ok: false,
          reason: `No ${language === 'te' ? 'Telugu' : 'Hindi'} voice is installed in this browser/OS. Please read the translated caption above.`,
        };
      }
    }

    // Chrome/Windows fix: only cancel if actively speaking, and resume if paused
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }

    const utterance = new SpeechSynthesisUtterance(targetText);
    utterance.lang = targetLang;
    utterance.rate = options?.rate ?? 1;
    utterance.volume = options?.volume ?? 1;
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }

    // Slight defer avoids Chrome's cancel()-then-speak() race dropping the utterance
    setTimeout(() => {
      try {
        synth.speak(utterance);
      } catch {
        // Ignore browser autoplay block errors silently
      }
    }, 30);

    if (usedFallbackEnglish) {
      return {
        ok: true,
        usedFallbackEnglish: true,
        reason: `No ${language === 'te' ? 'Telugu' : 'Hindi'} TTS voice installed; spoke English fallback "${targetText}".`,
      };
    }

    return { ok: true };
  },

  stopSpeaking(): void {
    if (this.isTtsSupported()) {
      window.speechSynthesis.cancel();
    }
  },
};
