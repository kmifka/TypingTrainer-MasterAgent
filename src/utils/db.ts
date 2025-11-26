import { openDB, DBSchema } from 'idb';

export interface Session {
  id: string;
  track: 'typing' | 'vim' | 'steno' | 'dictation';
  timestamp: number;
  duration: number; // seconds
  metrics: any; // JSON blob for specific track metrics
}

export interface UserProfile {
  id: 'current';
  name: string;
  energyLevel: 'low' | 'high' | null;
  streaks: {
    typing: number;
    vim: number;
    steno: number;
    dictation: number;
  };
  lastTrainingDate: number | null;
}

export interface ExerciseProgress {
  stars: number; // 0-3
  bestWpm?: number;
  bestAcc?: number;
  lastPlayed?: number;
}

export interface ProgressState {
  id: 'progress';
  exercises: Record<string, ExerciseProgress>;
  unlockedLessons?: Record<string, boolean>;
}

interface TypingTrainerDB extends DBSchema {
  sessions: {
    key: string;
    value: Session;
    indexes: { 'by-track': string; 'by-date': number };
  };
  user: {
    key: string;
    value: UserProfile;
  };
  progress: {
    key: string;
    value: ProgressState;
  };
}

const DB_NAME = 'typing-trainer-db';
const DB_VERSION = 2;

export const dbPromise = openDB<TypingTrainerDB>(DB_NAME, DB_VERSION, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('sessions')) {
      const sessionStore = db.createObjectStore('sessions', { keyPath: 'id' });
      sessionStore.createIndex('by-track', 'track');
      sessionStore.createIndex('by-date', 'timestamp');
    }
    if (!db.objectStoreNames.contains('user')) {
      db.createObjectStore('user', { keyPath: 'id' });
    }
    if (!db.objectStoreNames.contains('progress')) {
      db.createObjectStore('progress', { keyPath: 'id' });
    }
  },
});

export const getUserProfile = async (): Promise<UserProfile | undefined> => {
  return (await dbPromise).get('user', 'current');
};

export const saveUserProfile = async (profile: UserProfile) => {
  return (await dbPromise).put('user', profile);
};

export const addSession = async (session: Session) => {
  return (await dbPromise).put('sessions', session);
};

export const getSessions = async () => {
  return (await dbPromise).getAllFromIndex('sessions', 'by-date');
};

export const getProgress = async (): Promise<ProgressState | undefined> => {
  return (await dbPromise).get('progress', 'progress');
};

export const saveProgress = async (progress: ProgressState) => {
  return (await dbPromise).put('progress', progress);
};
