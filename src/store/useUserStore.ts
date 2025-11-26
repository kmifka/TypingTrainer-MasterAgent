import { create } from 'zustand';
import { getUserProfile, saveUserProfile, UserProfile } from '../utils/db';
import { useProgressStore } from './useProgressStore';

const DEFAULT_PROFILE: UserProfile = {
  id: 'current',
  name: 'Trainee',
  energyLevel: null,
  streaks: { typing: 0, vim: 0, steno: 0, dictation: 0 },
  lastTrainingDate: null,
};

interface UserState {
  profile: UserProfile;
  isLoading: boolean;
  init: () => Promise<void>;
  // Other actions...
}

export const useUserStore = create<UserState>((set, get) => ({
  profile: DEFAULT_PROFILE,
  isLoading: true,
  init: async () => {
    let profile = await getUserProfile();
    if (!profile) {
      profile = DEFAULT_PROFILE;
      await saveUserProfile(profile);
    }
    await useProgressStore.getState().init();
    set({ profile, isLoading: false });
  },
}));
