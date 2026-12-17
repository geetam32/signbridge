import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Sparkles,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { VoiceWaveform } from '../common/VoiceWaveform';
import { useTranslatorStore } from '../../stores/useTranslatorStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { speechService } from '../../services/speechService';
import {
  refineSentenceWithBackend,
  translateWithBackend,
} from '../../services/sentenceBuilder';
import type { SupportedLanguage } from '../../types/sign';

interface SentenceBuilderPanelProps {
  onConfirmAndSend?: (confirmedText: string, tokens: string[]) => void;
}

const LANG_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
};

export const SentenceBuilderPanel: React.FC<SentenceBuilderPanelProps> = ({
  onConfirmAndSend,
}) => {
  const {
    tokens,
    editedSentence,
    confirmedSentence,
    sentenceResult,
    removeTokenAt,
    undoLastToken,
    clearSentence,
    setEditedSentence,
    confirmSentence,
  } = useTranslatorStore();

  const { speech, recognition, isOnline, setLanguage } = useSettingsStore();
  const [copied, setCopied] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [backendTranslation, setBackendTranslation] = useState<string | null>(null);

  const triggerSpeakWaveform = () => {
    setIsSpeaking(true);
    setTimeout(() => setIsSpeaking(false), 2600);
  };

  const activeTranslation =
    speech.language === 'en'
      ? editedSentence || sentenceResult.suggestedSentence
      : backendTranslation || sentenceResult.translations[speech.language] || editedSentence;

  const handleConfirm = async () => {
    const confirmed = confirmSentence();
    if (confirmed) {
      let textToSpeak =
        speech.language === 'en'
          ? confirmed
          : sentenceResult.translations[speech.language] || confirmed;

      if (speech.language !== 'en' && isOnline) {
        const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
        const tr = await translateWithBackend(confirmed, speech.language, apiBase);
        if (tr.usedLlm && tr.translatedText) {
          textToSpeak = tr.translatedText;
          setBackendTranslation(tr.translatedText);
        }
      }

      const res = speechService.speak(textToSpeak, speech.language, {
        rate: speech.speechRate,
        volume: speech.volume,
        voiceURI: speech.selectedVoiceURI,
        fallbackEnglishText: confirmed,
      });
      if (res.ok) triggerSpeakWaveform();
      setSpeechStatus(
        res.ok
          ? res.reason || `Confirmed & speaking in ${LANG_LABELS[speech.language]}...`
          : res.reason || 'Confirmed.'
      );
      if (onConfirmAndSend) {
        onConfirmAndSend(confirmed, tokens);
      }
    }
  };

  const handleSpeak = () => {
    if (!confirmedSentence) {
      setSpeechStatus('Please confirm the sentence before speaking to prevent unconfirmed output.');
      return;
    }
    const textToSpeak =
      speech.language === 'en'
        ? confirmedSentence
        : backendTranslation || sentenceResult.translations[speech.language] || confirmedSentence;
    const res = speechService.speak(textToSpeak, speech.language, {
      rate: speech.speechRate,
      volume: speech.volume,
      voiceURI: speech.selectedVoiceURI,
      fallbackEnglishText: confirmedSentence,
    });
    if (res.ok) triggerSpeakWaveform();
    setSpeechStatus(
      res.ok ? res.reason || `Speaking in ${LANG_LABELS[speech.language]}...` : res.reason || null
    );
  };

  const handleCopy = async () => {
    const text = activeTranslation;
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleLlmRefine = async () => {
    if (!editedSentence.trim()) return;
    setIsRefining(true);
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
    const res = await refineSentenceWithBackend(tokens, editedSentence, apiBase);
    setEditedSentence(res.refinedSentence);
    if (res.note) setSpeechStatus(res.note);
    setIsRefining(false);
  };

  return (
    <div className="glass-card rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-base text-[#FFF5E9]">Intelligent AI Sentence Builder</h2>
          <p className="text-xs text-[#D9C4B8]">
            Rule: <span className="text-[#E54855]">{sentenceResult.ruleApplied}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <VoiceWaveform active={isSpeaking} />
          {(['en', 'te', 'hi'] as SupportedLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                speech.language === lang
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {lang.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Recognized Sign Token Timeline */}
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-slate-400">
          Recognized Sign Tokens (Preserved for transparency)
        </span>
        <div className="min-h-[44px] p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center gap-2">
          {tokens.length === 0 ? (
            <span className="text-xs text-slate-500">
              No signs buffered yet. Sign in front of the camera or add tokens manually.
            </span>
          ) : (
            tokens.map((token, idx) => (
              <motion.span
                key={`${token}-${idx}`}
                initial={{ opacity: 0, scale: 0.9, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#A71930]/25 border border-[rgba(229,72,85,0.4)] text-[#FFF5E9] text-xs font-semibold"
              >
                <span>{token}</span>
                <button
                  type="button"
                  onClick={() => removeTokenAt(idx)}
                  aria-label={`Remove sign ${token}`}
                  className="hover:text-[#E54855]"
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.span>
            ))
          )}
        </div>
      </div>

      {/* Editable Sentence */}
      <div className="space-y-1.5">
        <label htmlFor="sentence-editor" className="text-xs font-medium text-slate-400">
          Suggested &amp; Editable Sentence (English)
        </label>
        <textarea
          id="sentence-editor"
          rows={2}
          value={editedSentence}
          onChange={(e) => setEditedSentence(e.target.value)}
          placeholder="Constructed sentence will appear here..."
          className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
        />
      </div>

      {/* Multilingual Translation Preview */}
      {speech.language !== 'en' && activeTranslation && (
        <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-sm text-indigo-100">
          <div className="text-xs text-indigo-300 font-semibold mb-0.5">
            {LANG_LABELS[speech.language]} Translation
          </div>
          <div>{activeTranslation}</div>
        </div>
      )}

      {/* Alternatives */}
      {sentenceResult.alternatives.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400">Alternatives:</span>
          {sentenceResult.alternatives.map((alt) => (
            <button
              key={alt}
              type="button"
              onClick={() => setEditedSentence(alt)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              {alt}
            </button>
          ))}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!editedSentence.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold"
        >
          <Check className="w-4 h-4" />
          <span>{confirmedSentence ? 'Confirmed' : 'Confirm Sentence'}</span>
        </button>

        <button
          type="button"
          onClick={handleSpeak}
          disabled={!confirmedSentence}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold"
          title={confirmedSentence ? 'Speak confirmed sentence' : 'Confirm sentence first'}
        >
          <Volume2 className="w-4 h-4" />
          <span>Speak</span>
        </button>

        <button
          type="button"
          onClick={() => {
            speechService.stopSpeaking();
            setIsSpeaking(false);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs"
          aria-label="Stop speech"
        >
          <VolumeX className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!activeTranslation}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>

        {(recognition.useLlmRefinement || isOnline) && isOnline && (
          <button
            type="button"
            onClick={handleLlmRefine}
            disabled={isRefining || !editedSentence.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600/20 border border-purple-500/40 text-purple-200 text-xs hover:bg-purple-600/30"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isRefining ? 'Refining...' : 'Refine Grammar'}</span>
          </button>
        )}

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={undoLastToken}
            disabled={tokens.length === 0}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={clearSentence}
            disabled={tokens.length === 0 && !editedSentence}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 hover:text-rose-300 disabled:opacity-40 text-slate-200 text-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {speechStatus && (
        <div role="status" className="text-xs px-3 py-2 rounded-lg bg-slate-800/80 text-slate-300">
          {speechStatus}
        </div>
      )}
    </div>
  );
};
