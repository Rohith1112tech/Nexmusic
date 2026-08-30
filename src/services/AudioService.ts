import { Platform } from 'react-native';
import { usePlayerStore } from '../store/usePlayerStore';

declare var require: any;

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
    __ytPlayerInstance: any;
  }
}

// Dynamic lazy-loading of TrackPlayer to prevent runtime import crashes on Web / Expo Go
const getTrackPlayer = () => {
  if (Platform.OS === 'web') return null;
  try {
    const { NativeModules } = require('react-native');
    if (!NativeModules.TrackPlayerModule) return null;
    const tp = require('react-native-track-player');
    return tp.default || tp;
  } catch (e) {
    return null;
  }
};

const getCapabilities = () => {
  if (Platform.OS === 'web') return {};
  try {
    const { NativeModules } = require('react-native');
    if (!NativeModules.TrackPlayerModule) return {};
    const tp = require('react-native-track-player');
    const { Capability, AppKilledPlaybackBehavior } = tp;
    return { Capability, AppKilledPlaybackBehavior };
  } catch (e) {
    return {};
  }
};

class AudioService {
  private isSetup = false;
  private progressInterval: any = null;

  constructor() {
    if (Platform.OS === 'web') {
      this.initWebYouTubePlayer();
    }
  }

  private initWebYouTubePlayer(onReady?: () => void) {
    if (window.YT && window.YT.Player && window.__ytPlayerInstance) {
      if (onReady) onReady();
      return;
    }

    const existingCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (existingCallback) existingCallback();
      
      let container = document.getElementById('nex-yt-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'nex-yt-container';
        container.style.display = 'none';
        document.body.appendChild(container);
      }

      window.__ytPlayerInstance = new window.YT.Player('nex-yt-container', {
        height: '0',
        width: '0',
        playerVars: {
          autoplay: 1,
          controls: 0,
        },
        events: {
          onReady: () => {
            console.log('Headless YouTube Player is ready on Web');
            this.setupWebProgressTimer();
            if (onReady) onReady();
          },
          onStateChange: (event: any) => {
            this.handleWebPlayerStateChange(event.data);
          }
        },
      });
    };

    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
  }

  private setupWebProgressTimer() {
    if (this.progressInterval) clearInterval(this.progressInterval);
    this.progressInterval = setInterval(() => {
      if (Platform.OS === 'web' && window.__ytPlayerInstance && typeof window.__ytPlayerInstance.getCurrentTime === 'function') {
        try {
          const currentTime = window.__ytPlayerInstance.getCurrentTime() || 0;
          const duration = window.__ytPlayerInstance.getDuration() || 0;
          usePlayerStore.getState().setProgress(currentTime, duration);
        } catch (e) {
          // ignore
        }
      }
    }, 250);
  }

  private handleWebPlayerStateChange(state: number) {
    // window.YT.PlayerState values:
    // ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5
    if (state === 1) { // PLAYING
      usePlayerStore.getState().setPlaying(true);
      usePlayerStore.getState().setBuffering(false);
    } else if (state === 2) { // PAUSED
      usePlayerStore.getState().setPlaying(false);
    } else if (state === 3) { // BUFFERING
      usePlayerStore.getState().setBuffering(true);
    } else if (state === 0) { // ENDED
      usePlayerStore.getState().setPlaying(false);
      this.skipToNext();
    }
  }

  async setupPlayer(): Promise<boolean> {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      this.isSetup = true;
      return true;
    }

    if (this.isSetup) return true;

    const { Capability, AppKilledPlaybackBehavior } = getCapabilities();

    try {
      await TrackPlayer.setupPlayer({});
      
      await TrackPlayer.updateOptions({
        android: {
          appKilledPlaybackBehavior: AppKilledPlaybackBehavior.ContinuePlayback,
        },
        capabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.SkipToNext,
          Capability.SkipToPrevious,
          Capability.SeekTo,
        ],
        notificationCapabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.SkipToNext,
          Capability.SkipToPrevious,
        ],
      });

      this.isSetup = true;

      // Event listener for queue ends to trigger auto transition
      const tp = require('react-native-track-player');
      const { Event } = tp;
      TrackPlayer.addEventListener(Event.PlaybackQueueEnded, () => {
        this.skipToNext();
      });

      return true;
    } catch (e: any) {
      if (e?.message?.includes('The player has already been initialized')) {
        this.isSetup = true;
        return true;
      }
      console.error('Error setting up Track Player:', e);
      return false;
    }
  }

  async play() {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      if (Platform.OS === 'web') {
        window.__ytPlayerInstance?.playVideo();
        usePlayerStore.getState().setPlaying(true);
      } else {
        const { Alert } = require('react-native');
        Alert.alert('Expo Go Mode', 'Audio playback is disabled inside Expo Go. To test music streaming on mobile, please build and run the native app using "npx expo run:android".');
      }
      return;
    }
    await TrackPlayer.play();
  }

  async pause() {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      if (Platform.OS === 'web') {
        window.__ytPlayerInstance?.pauseVideo();
        usePlayerStore.getState().setPlaying(false);
      }
      return;
    }
    await TrackPlayer.pause();
  }

  async stop() {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      if (Platform.OS === 'web') {
        window.__ytPlayerInstance?.stopVideo();
        usePlayerStore.getState().setPlaying(false);
      }
      return;
    }
    await TrackPlayer.stop();
  }

  async seekTo(position: number) {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      if (Platform.OS === 'web') {
        window.__ytPlayerInstance?.seekTo(position, true);
      }
      return;
    }
    await TrackPlayer.seekTo(position);
  }

  async skipToNext() {
    const { queue, currentTrack } = usePlayerStore.getState();
    if (!currentTrack || queue.length <= 1) return;
    const index = queue.findIndex(t => t.id === currentTrack.id);
    if (index !== -1 && index < queue.length - 1) {
      const nextTrack = queue[index + 1];
      this.playQueueTrack(nextTrack);
    }
  }

  async skipToPrevious() {
    const { queue, currentTrack } = usePlayerStore.getState();
    if (!currentTrack || queue.length <= 1) return;
    const index = queue.findIndex(t => t.id === currentTrack.id);
    if (index > 0) {
      const prevTrack = queue[index - 1];
      this.playQueueTrack(prevTrack);
    }
  }

  // Helper to resolve and play track from queue on web
  private async playQueueTrack(track: any) {
    const { apiService } = require('./ApiService');
    try {
      usePlayerStore.getState().setBuffering(true);
      const url = await apiService.getStreamingUrl(track.title, track.artist);
      const fullTrack = { ...track, url };
      await this.loadTrack(fullTrack);
    } catch (err) {
      console.error('Error playing queue track on web:', err);
      usePlayerStore.getState().setBuffering(false);
    }
  }

  async getQueue() {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      return usePlayerStore.getState().queue;
    }
    return await TrackPlayer.getQueue();
  }

  async setMuted(isMuted: boolean) {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      if (Platform.OS === 'web') {
        if (isMuted) {
          window.__ytPlayerInstance?.mute();
        } else {
          window.__ytPlayerInstance?.unMute();
        }
      }
      return;
    }
    try {
      await TrackPlayer.setVolume(isMuted ? 0 : 1);
    } catch (e) {
      console.error('Error setting volume:', e);
    }
  }

  async loadTrack(track: {
    id: string;
    url: string;
    title: string;
    artist: string;
    album?: string;
    artwork?: string;
    duration?: number;
  }) {
    usePlayerStore.getState().setCurrentTrack(track);

    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      if (Platform.OS === 'web') {
        const ytMatch = track.url.match(/(?:v=|youtube:\/\/)([^&]+)/);
        const videoId = ytMatch ? ytMatch[1] : track.url;
        
        if (!window.__ytPlayerInstance || typeof window.__ytPlayerInstance.loadVideoById !== 'function') {
          this.initWebYouTubePlayer(() => {
            window.__ytPlayerInstance?.loadVideoById(videoId);
            window.__ytPlayerInstance?.playVideo();
          });
        } else {
          window.__ytPlayerInstance.loadVideoById(videoId);
          window.__ytPlayerInstance.playVideo();
        }
      } else {
        const { Alert } = require('react-native');
        usePlayerStore.getState().setPlaying(true);
        Alert.alert('Expo Go Mode', 'Audio playback is disabled inside Expo Go. To test music streaming on mobile, please build and run the native app using "npx expo run:android".');
      }
      return;
    }

    await this.setupPlayer();
    await TrackPlayer.reset();
    await TrackPlayer.add(track);
    await TrackPlayer.play();
  }

  async setQueue(tracks: any[]) {
    usePlayerStore.getState().setQueue(tracks);

    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      return;
    }

    await this.setupPlayer();
    await TrackPlayer.reset();
    await TrackPlayer.add(tracks);
  }
}

export const audioService = new AudioService();
