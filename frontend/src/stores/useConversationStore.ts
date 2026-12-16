import { create } from 'zustand';
import type { ConversationMessage, ConversationSession } from '../types/conversation';
import { indexedDbService } from '../services/indexedDbService';
import { useSettingsStore } from './useSettingsStore';

interface ConversationState {
  activeSessionId: string;
  messages: ConversationMessage[];
  savedSessions: ConversationSession[];
  addMessage: (msg: Omit<ConversationMessage, 'id' | 'timestamp'>) => Promise<ConversationMessage>;
  clearMessages: () => void;
  loadSavedSessions: () => Promise<void>;
  deleteSavedSession: (id: string) => Promise<void>;
  clearAllSavedHistory: () => Promise<void>;
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  activeSessionId: makeId(),
  messages: [],
  savedSessions: [],

  addMessage: async (msg) => {
    const fullMsg: ConversationMessage = {
      ...msg,
      id: makeId(),
      timestamp: Date.now(),
    };

    const nextMessages = [...get().messages, fullMsg];
    set({ messages: nextMessages });

    const { saveHistoryLocally } = useSettingsStore.getState().privacy;
    if (saveHistoryLocally) {
      const session: ConversationSession = {
        id: get().activeSessionId,
        title: nextMessages[0]?.originalText.slice(0, 48) || 'Conversation Session',
        createdAt: nextMessages[0]?.timestamp || fullMsg.timestamp,
        updatedAt: fullMsg.timestamp,
        messages: nextMessages,
      };
      await indexedDbService.saveSession(session);
      const sessions = await indexedDbService.getAllSessions();
      set({ savedSessions: sessions });
    }

    return fullMsg;
  },

  clearMessages: () => {
    set({
      activeSessionId: makeId(),
      messages: [],
    });
  },

  loadSavedSessions: async () => {
    const sessions = await indexedDbService.getAllSessions();
    set({ savedSessions: sessions });
  },

  deleteSavedSession: async (id) => {
    await indexedDbService.deleteSession(id);
    const sessions = await indexedDbService.getAllSessions();
    set({ savedSessions: sessions });
  },

  clearAllSavedHistory: async () => {
    await indexedDbService.clearHistory();
    set({ savedSessions: [] });
  },
}));
