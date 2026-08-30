import { create } from 'zustand';

export interface TrackMetadata {
  id: string;
  url: string;
  title: string;
  artist: string;
  album?: string;
  artwork?: string;
  duration?: number;
}

interface PlayerStore {
  currentTrack: TrackMetadata | null;
  isPlaying: boolean;
  isBuffering: boolean;
  queue: TrackMetadata[];
  position: number;
  duration: number;
  setCurrentTrack: (track: TrackMetadata | null) => void;
  setPlaying: (isPlaying: boolean) => void;
  setBuffering: (isBuffering: boolean) => void;
  setQueue: (queue: TrackMetadata[]) => void;
  setProgress: (position: number, duration: number) => void;
  resetPlayer: () => void;
}

export const usePlayerStore = create<PlayerStore>((set) => ({
  currentTrack: null,
  isPlaying: false,
  isBuffering: false,
  queue: [],
  position: 0,
  duration: 0,

  setCurrentTrack: (track) => set({ currentTrack: track }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  setBuffering: (isBuffering) => set({ isBuffering }),
  setQueue: (queue) => set({ queue }),
  setProgress: (position, duration) => set({ position, duration }),
  resetPlayer: () => set({
    currentTrack: null,
    isPlaying: false,
    isBuffering: false,
    queue: [],
    position: 0,
    duration: 0,
  }),
}));
