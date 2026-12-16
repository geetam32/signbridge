import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Maximize2,
  Minimize2,
  Plus,
  Trash2,
  Volume2,
} from 'lucide-react';
import { DEFAULT_EMERGENCY_PHRASES } from '../data/emergencyPhrases';
import type { EmergencyPhrase } from '../types/conversation';
import type { SupportedLanguage } from '../types/sign';
import { useSettingsStore } from '../stores/useSettingsStore';
import { speechService } from '../services/speechService';
import { indexedDbService } from '../services/indexedDbService';

export const EmergencyPage: React.FC = () => {
  const { speech, setLanguage } = useSettingsStore();
  const [phrases, setPhrases] = useState<EmergencyPhrase[]>(DEFAULT_EMERGENCY_PHRASES);
  const [selected, setSelected] = useState<EmergencyPhrase>(DEFAULT_EMERGENCY_PHRASES[0]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    indexedDbService.getCustomEmergencyPhrases().then((custom) => {
      if (custom.length > 0) {
        setPhrases([...DEFAULT_EMERGENCY_PHRASES, ...custom]);
      }
    });
  }, []);

  const speakPhrase = (phrase: EmergencyPhrase, lang: SupportedLanguage = speech.language) => {
    const text = phrase.text[lang] || phrase.text.en;
    const res = speechService.speak(text, lang, {
      rate: speech.speechRate,
      volume: speech.volume,
      voiceURI: speech.selectedVoiceURI,
      fallbackEnglishText: phrase.text.en,
    });
    setSpeechNotice(res.reason || null);
  };

  const handleSelectPhrase = (phrase: EmergencyPhrase) => {
    setSelected(phrase);
    speakPhrase(phrase, speech.language);
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;
    const newPhrase: EmergencyPhrase = {
      id: `custom-${Date.now()}`,
      gloss: trimmed.toUpperCase().slice(0, 16),
      category: 'communication',
      text: { en: trimmed, te: trimmed, hi: trimmed },
      isCustom: true,
    };
    await indexedDbService.saveCustomEmergencyPhrase(newPhrase);
    setPhrases((prev) => [...prev, newPhrase]);
    setSelected(newPhrase);
    setCustomText('');
  };

  const handleDeleteCustom = async (id: string) => {
    await indexedDbService.deleteCustomEmergencyPhrase(id);
    setPhrases((prev) => prev.filter((p) => p.id !== id));
  };

  const displayText = selected.text[speech.language] || selected.text.en;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Disclaimer */}
      <div
        role="note"
        className="p-4 rounded-2xl border border-rose-500/40 bg-rose-950/30 flex items-start gap-3 text-xs text-rose-200"
      >
        <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-sm text-white block">
            Emergency Communication Board (Works Offline Without Camera)
          </strong>
          This board helps you communicate urgent needs quickly in person. It is{' '}
          <strong>not</strong> an emergency dispatch system (e.g., 112/911) or a replacement for
          professional medical interpretation.
        </div>
      </div>

      {/* Large Active Display Card */}
      <div
        className={`rounded-3xl border-2 border-rose-500/60 bg-slate-950 p-6 sm:p-10 space-y-5 ${
          isFullscreen ? 'fixed inset-0 z-50 rounded-none flex flex-col justify-center' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(['en', 'te', 'hi'] as SupportedLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  setLanguage(lang);
                  speakPhrase(selected, lang);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  speech.language === lang
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {lang === 'en' ? 'English' : lang === 'te' ? 'తెలుగు' : 'हिन्दी'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => speakPhrase(selected, 'te')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold"
            >
              <Volume2 className="w-4 h-4" />
              <span>Speak తెలుగు</span>
            </button>
            <button
              type="button"
              onClick={() => speakPhrase(selected, speech.language)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold"
            >
              <Volume2 className="w-4 h-4" />
              <span>Speak Aloud</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white"
              aria-label={isFullscreen ? 'Exit fullscreen display' : 'Fullscreen display'}
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <p className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
          {displayText}
        </p>

        {speechNotice && (
          <div role="status" className="text-xs text-amber-300">
            {speechNotice}
          </div>
        )}
      </div>

      {/* Large Accessible Buttons Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {phrases.map((phrase) => {
          const active = selected.id === phrase.id;
          return (
            <div
              key={phrase.id}
              className={`relative rounded-2xl border-2 p-5 transition-colors ${
                active
                  ? 'border-rose-500 bg-rose-950/35'
                  : 'border-slate-700 bg-slate-900/70 hover:border-rose-400/60'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectPhrase(phrase)}
                className="w-full text-left space-y-1.5"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                  {phrase.gloss}
                </div>
                <div className="text-lg font-bold text-white">
                  {phrase.text[speech.language] || phrase.text.en}
                </div>
              </button>

              {phrase.isCustom && (
                <button
                  type="button"
                  onClick={() => handleDeleteCustom(phrase.id)}
                  aria-label="Delete custom emergency phrase"
                  className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Custom Emergency Phrase */}
      <form
        onSubmit={handleAddCustom}
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder="Add a custom emergency phrase (saved locally on this device)..."
          aria-label="Custom emergency phrase"
          className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white"
        />
        <button
          type="submit"
          disabled={!customText.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Add Phrase</span>
        </button>
      </form>
    </div>
  );
};
