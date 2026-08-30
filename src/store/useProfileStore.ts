import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ProfileState {
  name: string;
  languages: string[];
  hasCompletedOnboarding: boolean;
  isProfileLoaded: boolean;
  loadProfile: () => Promise<void>;
  saveProfile: (name: string, languages: string[]) => Promise<void>;
  updateLanguages: (languages: string[]) => Promise<void>;
}

export const useProfileStore = create<ProfileState>((set) => ({
  name: '',
  languages: [],
  hasCompletedOnboarding: false,
  isProfileLoaded: false,

  loadProfile: async () => {
    try {
      const data = await AsyncStorage.getItem('user_profile');
      if (data) {
        const profile = JSON.parse(data);
        set({
          name: profile.name || '',
          languages: profile.languages || [],
          hasCompletedOnboarding: !!profile.hasCompletedOnboarding,
          isProfileLoaded: true,
        });
      } else {
        set({ isProfileLoaded: true });
      }
    } catch (e) {
      console.error('Failed to load profile:', e);
      set({ isProfileLoaded: true });
    }
  },

  saveProfile: async (name: string, languages: string[]) => {
    try {
      const profile = { name, languages, hasCompletedOnboarding: true };
      await AsyncStorage.setItem('user_profile', JSON.stringify(profile));
      set({
        name,
        languages,
        hasCompletedOnboarding: true,
      });
    } catch (e) {
      console.error('Failed to save profile:', e);
    }
  },

  updateLanguages: async (languages: string[]) => {
    try {
      const { name, hasCompletedOnboarding } = useProfileStore.getState();
      const profile = { name, languages, hasCompletedOnboarding };
      await AsyncStorage.setItem('user_profile', JSON.stringify(profile));
      set({ languages });
    } catch (e) {
      console.error('Failed to update languages:', e);
    }
  }
}));
