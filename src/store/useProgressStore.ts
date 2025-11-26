import { create } from 'zustand';
import { Exercise } from '../content/lessons';
import { getProgress, saveProgress, ProgressState } from '../utils/db';

interface ProgressStore {
  state: ProgressState;
  isLoading: boolean;
  init: () => Promise<void>;
  recordAttempt: (exercise: Exercise, stars: number, stats?: { wpm?: number; accuracy?: number }) => Promise<void>;
  unlockLesson: (lessonId: string) => Promise<void>;
  getStars: (exerciseId: string) => number;
  hasAtLeastOneStar: (exerciseId: string) => boolean;
  isLessonUnlocked: (lessonId: string) => boolean;
}

const DEFAULT_PROGRESS: ProgressState = {
  id: 'progress',
  exercises: {},
  unlockedLessons: {},
};

export const useProgressStore = create<ProgressStore>((set, get) => ({
  state: DEFAULT_PROGRESS,
  isLoading: true,
  init: async () => {
    let state = await getProgress();
    if (!state) {
      state = DEFAULT_PROGRESS;
      await saveProgress(state);
    } else if (!state.unlockedLessons) {
       // Migration for existing state
       state = { ...state, unlockedLessons: {} };
    }
    set({ state, isLoading: false });
  },
  recordAttempt: async (exercise, stars, stats) => {
    const current = get().state;
    const prev = current.exercises[exercise.id];
    const newStars = Math.max(prev?.stars ?? 0, stars);
    const updated: ProgressState = {
      ...current,
      exercises: {
        ...current.exercises,
        [exercise.id]: {
          stars: newStars,
          bestWpm: Math.max(prev?.bestWpm ?? 0, stats?.wpm ?? 0),
          bestAcc: Math.max(prev?.bestAcc ?? 0, stats?.accuracy ?? 0),
          lastPlayed: Date.now(),
        },
      },
    };
    set({ state: updated });
    await saveProgress(updated);
  },
  unlockLesson: async (lessonId) => {
    const current = get().state;
    if (current.unlockedLessons?.[lessonId]) return;

    const updated: ProgressState = {
      ...current,
      unlockedLessons: {
        ...(current.unlockedLessons || {}),
        [lessonId]: true,
      },
    };
    set({ state: updated });
    await saveProgress(updated);
  },
  getStars: (exerciseId) => get().state.exercises[exerciseId]?.stars ?? 0,
  hasAtLeastOneStar: (exerciseId) => (get().state.exercises[exerciseId]?.stars ?? 0) > 0,
  isLessonUnlocked: (lessonId) => !!get().state.unlockedLessons?.[lessonId],
}));
