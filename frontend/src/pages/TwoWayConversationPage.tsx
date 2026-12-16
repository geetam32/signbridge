import React, { useCallback, useEffect, useState } from 'react';
import { Mic, MicOff, Send, Trash2, Volume2 } from 'lucide-react';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { RecognitionStatusPanel } from '../components/translator/RecognitionStatusPanel';
import { SentenceBuilderPanel } from '../components/translator/SentenceBuilderPanel';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { useTranslatorStore } from '../stores/useTranslatorStore';
import { useConversationStore } from '../stores/useConversationStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { recognitionPipeline } from '../services/ai/signClassifier';
import { translateTextToIsl } from '../services/reverseTranslator';
import { speechService } from '../services/speechService';
import { ISL_DICTIONARY } from '../data/islDictionary';
import type { FrameLandmarks, SignDictionaryEntry } from '../types/sign';

export const TwoWayConversationPage: React.FC = () => {
  const { recognition, setRecognition, addToken, clearSentence, sentenceResult } =
    useTranslatorStore();
  const { messages, addMessage, clearMessages } = useConversationStore();
  const { speech, recognition: recSettings, privacy, updatePrivacy } = useSettingsStore();

  const [hearingInput, setHearingInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [activeReplaySigns, setActiveReplaySigns] = useState<SignDictionaryEntry[]>([]);
  const [activeUnsupported, setActiveUnsupported] = useState<string[]>([]);

  useEffect(() => {
    recognitionPipeline.init();
  }, []);

  const handleFrameLandmarks = useCallback(
    async (frame: FrameLandmarks | null, fps: number) => {
      const result = await recognitionPipeline.processFrame(frame, fps, {
        confidenceThreshold: recSettings.confidenceThreshold,
        unknownThreshold: recSettings.unknownThreshold,
        duplicateCooldownMs: recSettings.duplicateCooldownMs,
      });
      setRecognition(result);
      if (result.acceptedGloss) {
        addToken(result.acceptedGloss);
        const entry = ISL_DICTIONARY.find((s) => s.gloss === result.acceptedGloss);
        const englishFallback = entry
          ? entry.meanings.en
          : result.acceptedGloss.toLowerCase().replace(/_/g, ' ');
        const wordToSpeak = entry
          ? entry.meanings[speech.language] || englishFallback
          : englishFallback;
        speechService.speak(wordToSpeak, speech.language, {
          rate: speech.speechRate,
          volume: speech.volume,
          voiceURI: speech.selectedVoiceURI,
          fallbackEnglishText: englishFallback,
        });
      }
    },
    [
      addToken,
      recSettings.confidenceThreshold,
      recSettings.duplicateCooldownMs,
      recSettings.unknownThreshold,
      setRecognition,
      speech.language,
      speech.selectedVoiceURI,
      speech.speechRate,
      speech.volume,
    ]
  );

  const handleDeafConfirmSend = async (confirmedText: string, tokens: string[]) => {
    await addMessage({
      sender: 'deaf_signer',
      rawSigns: tokens,
      originalText: confirmedText,
      translatedText: {
        en: confirmedText,
        te: sentenceResult.translations.te || confirmedText,
        hi: sentenceResult.translations.hi || confirmedText,
      },
      selectedLanguage: speech.language,
      confirmed: true,
    });
    clearSentence();
  };

  const handleHearingSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = hearingInput.trim();
    if (!text) return;

    const reverse = translateTextToIsl(text);
    setActiveReplaySigns(reverse.matchedSigns);
    setActiveUnsupported(reverse.unsupportedTokens);

    await addMessage({
      sender: 'hearing_speaker',
      originalText: text,
      translatedText: { en: text, te: text, hi: text },
      selectedLanguage: speech.language,
      matchedSignIds: reverse.matchedSigns.map((s) => s.id),
      unsupportedTokens: reverse.unsupportedTokens,
      confirmed: true,
    });
    setHearingInput('');
  };

  const toggleSpeechToText = () => {
    setMicError(null);
    if (!speechService.isSttSupported()) {
      setMicError('Speech-to-Text is not supported in this browser. Please type your reply below.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const SpeechRec =
        (window as unknown as Record<string, new () => {
          lang: string;
          interimResults: boolean;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: (ev: { error: string }) => void;
          onend: () => void;
          start: () => void;
        }>).SpeechRecognition ||
        (window as unknown as Record<string, new () => {
          lang: string;
          interimResults: boolean;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: (ev: { error: string }) => void;
          onend: () => void;
          start: () => void;
        }>).webkitSpeechRecognition;

      const rec = new SpeechRec();
      rec.lang = speech.language === 'te' ? 'te-IN' : speech.language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      updatePrivacy({ micConsentGranted: true });

      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        setHearingInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      rec.onerror = (ev) => {
        setMicError(
          ev.error === 'not-allowed'
            ? 'Microphone permission denied. Please allow mic access or type your message.'
            : `Speech recognition error: ${ev.error}`
        );
        setIsListening(false);
      };
      rec.onend = () => setIsListening(false);

      setIsListening(true);
      rec.start();
    } catch {
      setMicError('Unable to start microphone recognition.');
      setIsListening(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Real-Time Two-Way Conversation</h1>
          <p className="text-sm text-slate-400 mt-1">
            Split-screen communication: ISL-to-Speech on the left, Speech/Text-to-ISL on the right.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={privacy.saveHistoryLocally}
            onChange={(e) => updatePrivacy({ saveHistoryLocally: e.target.checked })}
          />
          <span>Opt-in: Save conversation locally</span>
        </label>
      </div>

      {/* Split Screen */}
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Deaf Signer's Side */}
        <section aria-label="Deaf Signer Workspace" className="space-y-4">
          <div className="px-3 py-1.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold inline-block">
            Deaf Signer&apos;s Side (Sign → Speech)
          </div>
          <WebcamSignCanvas onFrameLandmarks={handleFrameLandmarks} compact />
          <RecognitionStatusPanel recognition={recognition} onAcceptToken={addToken} />
          <SentenceBuilderPanel onConfirmAndSend={handleDeafConfirmSend} />
        </section>

        {/* Hearing Person's Side */}
        <section aria-label="Hearing Person Workspace" className="space-y-4">
          <div className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold inline-block">
            Hearing Person&apos;s Side (Speech / Text → ISL)
          </div>

          <form
            onSubmit={handleHearingSend}
            className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base text-white">Speak or Type Reply</h2>
              <button
                type="button"
                onClick={toggleSpeechToText}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isListening ? 'Listening...' : 'Use Microphone'}</span>
              </button>
            </div>

            {micError && (
              <div role="alert" className="text-xs px-3 py-2 rounded-lg bg-rose-950/80 text-rose-200">
                {micError}
              </div>
            )}

            <textarea
              rows={3}
              value={hearingInput}
              onChange={(e) => setHearingInput(e.target.value)}
              placeholder="Type or dictate a message (e.g., 'Hello, please wait, water is here')"
              aria-label="Hearing person reply message"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
            />

            <button
              type="submit"
              disabled={!hearingInput.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold"
            >
              <Send className="w-4 h-4" />
              <span>Send &amp; Show ISL Signs</span>
            </button>
          </form>

          <SignDemonstrationPlayer
            signs={activeReplaySigns}
            unsupportedTokens={activeUnsupported}
            language={speech.language}
          />
        </section>
      </div>

      {/* Unified Conversation Timeline */}
      <section className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base text-white">Conversation Timeline</h2>
            <p className="text-xs text-slate-400">
              {privacy.saveHistoryLocally
                ? 'Saving locally to IndexedDB (opt-in enabled).'
                : 'Session-only mode (not saved after closing).'}
            </p>
          </div>
          <button
            type="button"
            onClick={clearMessages}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-xs text-slate-300 disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Conversation</span>
          </button>
        </div>

        {messages.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No messages yet. Confirm a signed sentence or send a spoken/typed reply to start.
          </p>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border ${
                  msg.sender === 'deaf_signer'
                    ? 'bg-indigo-950/30 border-indigo-500/30'
                    : 'bg-emerald-950/25 border-emerald-500/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                  <span className="font-semibold text-slate-200">
                    {msg.sender === 'deaf_signer' ? 'Deaf Signer' : 'Hearing Speaker'}
                  </span>
                  <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                </div>

                {msg.rawSigns && msg.rawSigns.length > 0 && (
                  <div className="text-xs text-indigo-300 mb-1 font-mono">
                    Signs: {msg.rawSigns.join(' + ')}
                  </div>
                )}

                <p className="text-sm text-white font-medium">{msg.originalText}</p>

                {msg.selectedLanguage !== 'en' && (
                  <p className="text-xs text-slate-300 mt-1">
                    {msg.selectedLanguage.toUpperCase()}: {msg.translatedText[msg.selectedLanguage]}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      speechService.speak(
                        msg.translatedText[msg.selectedLanguage] || msg.originalText,
                        msg.selectedLanguage,
                        { rate: speech.speechRate, volume: speech.volume }
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Replay Audio</span>
                  </button>
                  {msg.matchedSignIds && msg.matchedSignIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const matched = ISL_DICTIONARY.filter((s) =>
                          msg.matchedSignIds?.includes(s.id)
                        );
                        setActiveReplaySigns(matched);
                        setActiveUnsupported(msg.unsupportedTokens || []);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                    >
                      <span>Replay ISL Signs</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
