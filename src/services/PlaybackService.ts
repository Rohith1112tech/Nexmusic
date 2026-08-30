import TrackPlayer, { Event, State } from 'react-native-track-player';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLyricsStore } from '../store/useLyricsStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { apiService } from './ApiService';

export const PlaybackService = async function () {
  // Remote Media Notifications events
  TrackPlayer.addEventListener(Event.RemotePlay, () => {
    TrackPlayer.play();
  });

  TrackPlayer.addEventListener(Event.RemotePause, () => {
    TrackPlayer.pause();
  });

  TrackPlayer.addEventListener(Event.RemoteNext, () => {
    TrackPlayer.skipToNext();
  });

  TrackPlayer.addEventListener(Event.RemotePrevious, () => {
    TrackPlayer.skipToPrevious();
  });

  TrackPlayer.addEventListener(Event.RemoteSeek, (event) => {
    TrackPlayer.seekTo(event.position);
  });

  // State Change Monitoring (Syncs native audio player state directly to Zustand)
  TrackPlayer.addEventListener(Event.PlaybackState, (event) => {
    const state = event.state;
    const store = usePlayerStore.getState();
    
    switch (state) {
      case State.Playing:
        store.setPlaying(true);
        store.setBuffering(false);
        break;
      case State.Paused:
        store.setPlaying(false);
        store.setBuffering(false);
        break;
      case State.Buffering:
      case State.Loading:
        store.setBuffering(true);
        break;
      case State.Stopped:
      case State.None:
        store.setPlaying(false);
        store.setBuffering(false);
        break;
      case State.Ready:
        store.setBuffering(false);
        break;
      default:
        break;
    }
  });

  // Track Queue Changing Monitoring (Fires when manually skipped or automatically progressed)
  TrackPlayer.addEventListener(Event.PlaybackActiveTrackChanged, async (event) => {
    const track = event.track;
    const store = usePlayerStore.getState();
    const lyricsStore = useLyricsStore.getState();

    if (track) {
      const formattedTrack = {
        id: track.id,
        title: track.title || '',
        artist: track.artist || '',
        album: track.album || '',
        artwork: track.artwork || '',
        url: track.url || '',
        duration: track.duration,
      };
      
      store.setCurrentTrack(formattedTrack);
      usePlaylistStore.getState().addTrackToHistory(formattedTrack);

      // Reset and trigger background retrieval of track lyrics
      lyricsStore.clearLyrics();
      lyricsStore.setLoading(true);
      try {
        const lyrics = await apiService.getLyrics(
          formattedTrack.title, 
          formattedTrack.artist, 
          formattedTrack.album, 
          formattedTrack.duration
        );
        lyricsStore.setLoading(false);
        
        if (lyrics.syncedLyrics) {
          lyricsStore.setLyricsFromLrc(lyrics.syncedLyrics);
        } else if (lyrics.plainLyrics) {
          lyricsStore.setPlainLyrics(lyrics.plainLyrics);
        } else {
          lyricsStore.setPlainLyrics(`[00:00.00] Synced lyrics not found on LRCLIB\n[00:02.00] Playing: ${formattedTrack.title}\n[00:05.00] By: ${formattedTrack.artist}`);
        }
      } catch (err) {
        lyricsStore.setLoading(false);
        lyricsStore.setPlainLyrics('[00:00.00] Lyrics fetching error');
      }
    } else {
      store.setCurrentTrack(null);
      lyricsStore.clearLyrics();
    }
  });
};
