import { create } from 'zustand';

export interface LyricLine {
  time: number; // in seconds
  text: string;
}

interface LyricsStore {
  rawLyrics: string | null;
  lyrics: LyricLine[];
  activeLineIndex: number;
  isLoading: boolean;
  error: string | null;
  
  setLyricsFromLrc: (lrcString: string) => void;
  setPlainLyrics: (text: string) => void;
  updateActiveLine: (position: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearLyrics: () => void;
}

export const useLyricsStore = create<LyricsStore>((set, get) => ({
  rawLyrics: null,
  lyrics: [],
  activeLineIndex: -1,
  isLoading: false,
  error: null,

  setLyricsFromLrc: (lrcString) => {
    try {
      const lines = lrcString.split('\n');
      const parsedLyrics: LyricLine[] = [];
      const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;

      for (const line of lines) {
        const match = timeRegex.exec(line);
        if (match) {
          const minutes = parseInt(match[1], 10);
          const seconds = parseInt(match[2], 10);
          const milliseconds = parseInt(match[3], 10);
          const text = line.replace(timeRegex, '').trim();

          // Calculate time in seconds
          const time = minutes * 60 + seconds + (milliseconds > 99 ? milliseconds / 1000 : milliseconds / 100);
          parsedLyrics.push({ time, text });
        }
      }

      // Sort chronologically just in case
      parsedLyrics.sort((a, b) => a.time - b.time);

      set({
        rawLyrics: lrcString,
        lyrics: parsedLyrics,
        activeLineIndex: -1,
        error: null,
      });
    } catch (err: any) {
      set({ error: 'Failed to parse synced lyrics', lyrics: [], rawLyrics: null });
    }
  },

  setPlainLyrics: (text) => {
    // If lyrics are not synced, we represent them as a single line or list of lines at time 0
    const lines = text.split('\n').map((line) => ({ time: 0, text: line }));
    set({
      rawLyrics: text,
      lyrics: lines,
      activeLineIndex: -1,
      error: null,
    });
  },

  updateActiveLine: (position) => {
    const { lyrics, activeLineIndex } = get();
    if (lyrics.length === 0) return;

    // Find the latest line whose time is less than or equal to current position
    let newIndex = -1;
    for (let i = 0; i < lyrics.length; i++) {
      if (position >= lyrics[i].time) {
        newIndex = i;
      } else {
        break;
      }
    }

    if (newIndex !== activeLineIndex) {
      set({ activeLineIndex: newIndex });
    }
  },

  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clearLyrics: () => set({ rawLyrics: null, lyrics: [], activeLineIndex: -1, error: null }),
}));
