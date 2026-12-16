import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CalibratedSample } from '../types/sign';
import type { ConversationSession, EmergencyPhrase } from '../types/conversation';

interface SignBridgeDB extends DBSchema {
  calibration: {
    key: string;
    value: CalibratedSample;
    indexes: { 'by-gloss': string };
  };
  history: {
    key: string;
    value: ConversationSession;
    indexes: { 'by-updated': number };
  };
  emergency: {
    key: string;
    value: EmergencyPhrase;
  };
  preferences: {
    key: string;
    value: { key: string; value: unknown };
  };
}

let dbPromise: Promise<IDBPDatabase<SignBridgeDB>> | null = null;

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function getDb(): Promise<IDBPDatabase<SignBridgeDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SignBridgeDB>('signbridge-ai-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('calibration')) {
          const store = db.createObjectStore('calibration', { keyPath: 'id' });
          store.createIndex('by-gloss', 'gloss');
        }
        if (!db.objectStoreNames.contains('history')) {
          const store = db.createObjectStore('history', { keyPath: 'id' });
          store.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('emergency')) {
          db.createObjectStore('emergency', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('preferences')) {
          db.createObjectStore('preferences', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export const indexedDbService = {
  // Calibration samples
  async getAllCalibrationSamples(): Promise<CalibratedSample[]> {
    const db = await getDb();
    return db.getAll('calibration');
  },

  async saveCalibrationSample(sample: CalibratedSample): Promise<void> {
    const db = await getDb();
    await db.put('calibration', sample);
  },

  async deleteCalibrationSample(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('calibration', id);
  },

  async clearCalibrationSamples(): Promise<void> {
    const db = await getDb();
    await db.clear('calibration');
  },

  // Opt-in conversation history
  async getAllSessions(): Promise<ConversationSession[]> {
    const db = await getDb();
    const items = await db.getAllFromIndex('history', 'by-updated');
    return items.reverse();
  },

  async saveSession(session: ConversationSession): Promise<void> {
    const db = await getDb();
    await db.put('history', session);
  },

  async deleteSession(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('history', id);
  },

  async clearHistory(): Promise<void> {
    const db = await getDb();
    await db.clear('history');
  },

  // Custom emergency phrases
  async getCustomEmergencyPhrases(): Promise<EmergencyPhrase[]> {
    if (!isIndexedDbAvailable()) return [];
    const db = await getDb();
    return db.getAll('emergency');
  },

  async saveCustomEmergencyPhrase(phrase: EmergencyPhrase): Promise<void> {
    const db = await getDb();
    await db.put('emergency', phrase);
  },

  async deleteCustomEmergencyPhrase(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('emergency', id);
  },

  // Generic key-value preferences (favorites, recently viewed, learning progress)
  async getPreference<T>(key: string, fallback: T): Promise<T> {
    const db = await getDb();
    const row = await db.get('preferences', key);
    return row ? (row.value as T) : fallback;
  },

  async setPreference<T>(key: string, value: T): Promise<void> {
    const db = await getDb();
    await db.put('preferences', { key, value });
  },

  async clearAllData(): Promise<void> {
    const db = await getDb();
    await Promise.all([
      db.clear('calibration'),
      db.clear('history'),
      db.clear('emergency'),
      db.clear('preferences'),
    ]);
  },
};
