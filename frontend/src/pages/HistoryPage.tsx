import React, { useEffect } from 'react';
import { History, Trash2, Volume2 } from 'lucide-react';
import { useConversationStore } from '../stores/useConversationStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { speechService } from '../services/speechService';

export const HistoryPage: React.FC = () => {
  const { savedSessions, loadSavedSessions, deleteSavedSession, clearAllSavedHistory } =
    useConversationStore();
  const { privacy, speech, updatePrivacy } = useSettingsStore();

  useEffect(() => {
    loadSavedSessions();
  }, [loadSavedSessions]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Conversation History</h1>
          <p className="text-sm text-slate-400 mt-1">
            Session-only by default. Enable opt-in local saving to retain transcripts in IndexedDB.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={privacy.saveHistoryLocally}
              onChange={(e) => updatePrivacy({ saveHistoryLocally: e.target.checked })}
            />
            <span>Save conversations locally</span>
          </label>

          <button
            type="button"
            onClick={clearAllSavedHistory}
            disabled={savedSessions.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600/20 border border-rose-500/40 text-rose-200 text-xs font-semibold disabled:opacity-40"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete All History</span>
          </button>
        </div>
      </div>

      {savedSessions.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center space-y-2">
          <History className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm text-slate-300 font-medium">No saved conversations</p>
          <p className="text-xs text-slate-500">
            Conversations are not stored unless you opt in to local storage.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {savedSessions.map((session) => (
            <div
              key={session.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-base text-white">{session.title}</h2>
                  <p className="text-xs text-slate-400">
                    {new Date(session.updatedAt).toLocaleString()} • {session.messages.length} messages
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteSavedSession(session.id)}
                  aria-label="Delete session"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 border-t border-slate-800 pt-3">
                {session.messages.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 text-xs p-2.5 rounded-xl bg-slate-950/70"
                  >
                    <div>
                      <span className="font-semibold text-indigo-300 mr-2">
                        {m.sender === 'deaf_signer' ? 'Deaf Signer:' : 'Hearing Speaker:'}
                      </span>
                      <span className="text-slate-100">{m.originalText}</span>
                      {m.rawSigns && m.rawSigns.length > 0 && (
                        <span className="ml-2 text-slate-500 font-mono">
                          [{m.rawSigns.join(' + ')}]
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speechService.speak(m.originalText, m.selectedLanguage, {
                          rate: speech.speechRate,
                          volume: speech.volume,
                        })
                      }
                      aria-label="Replay message audio"
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
