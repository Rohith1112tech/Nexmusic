import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TrackMetadata } from './usePlayerStore';

interface PlaylistStore {
  playlists: { [name: string]: TrackMetadata[] };
  recentlyPlayed: TrackMetadata[];
  audioProfile: 'clarity' | 'balanced' | 'saver';
  equalizerPreset: 'flat' | 'bass' | 'vocal' | 'treble';
  
  createPlaylist: (name: string) => void;
  deletePlaylist: (name: string) => void;
  addTrackToPlaylist: (playlistName: string, track: TrackMetadata) => void;
  removeTrackFromPlaylist: (playlistName: string, trackId: string) => void;
  addTrackToHistory: (track: TrackMetadata) => void;
  clearHistory: () => void;
  setAudioProfile: (profile: 'clarity' | 'balanced' | 'saver') => void;
  setEqualizerPreset: (preset: 'flat' | 'bass' | 'vocal' | 'treble') => void;
}

export const usePlaylistStore = create<PlaylistStore>()(
  persist(
    (set) => ({
      playlists: {},
      recentlyPlayed: [],
      audioProfile: 'clarity',
      equalizerPreset: 'flat',

      createPlaylist: (name) => set((state) => {
        const trimmedName = name.trim();
        if (!trimmedName || state.playlists[trimmedName]) return state; // Avoid empty or duplicate playlist names
        return {
          playlists: {
            ...state.playlists,
            [trimmedName]: [],
          },
        };
      }),

      deletePlaylist: (name) => set((state) => {
        const nextPlaylists = { ...state.playlists };
        delete nextPlaylists[name];
        return { playlists: nextPlaylists };
      }),

      addTrackToPlaylist: (playlistName, track) => set((state) => {
        const playlistTracks = state.playlists[playlistName] || [];
        // Prevent duplicate tracks inside a single playlist
        if (playlistTracks.some((t) => t.id === track.id)) return state;
        
        return {
          playlists: {
            ...state.playlists,
            [playlistName]: [...playlistTracks, track],
          },
        };
      }),

      removeTrackFromPlaylist: (playlistName, trackId) => set((state) => {
        const playlistTracks = state.playlists[playlistName] || [];
        return {
          playlists: {
            ...state.playlists,
            [playlistName]: playlistTracks.filter((t) => t.id !== trackId),
          },
        };
      }),

      addTrackToHistory: (track) => set((state) => {
        // Exclude dummy track URLs or invalid audio streams
        if (!track || !track.id) return state;

        const filtered = state.recentlyPlayed.filter((t) => t.id !== track.id);
        // Add to front, slice to max 20 entries
        const updatedHistory = [track, ...filtered].slice(0, 20);
        return { recentlyPlayed: updatedHistory };
      }),

      clearHistory: () => set({ recentlyPlayed: [] }),

      setAudioProfile: (audioProfile) => set({ audioProfile }),
      setEqualizerPreset: (equalizerPreset) => set({ equalizerPreset }),
    }),
    {
      name: 'aether-music-playlists-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
