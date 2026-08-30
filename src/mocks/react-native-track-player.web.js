// Web mock implementation for react-native-track-player
// This prevents build errors on web since the native library contains a broken web resolver.

const TrackPlayerMock = {
  setupPlayer: async () => true,
  updateOptions: async () => {},
  play: async () => {},
  pause: async () => {},
  stop: async () => {},
  seekTo: async () => {},
  reset: async () => {},
  add: async () => {},
  remove: async () => {},
  getQueue: async () => [],
  getActiveTrack: async () => null,
  getPlaybackState: async () => ({ state: 'stopped' }),
  registerPlaybackService: () => {},
};

export const Capability = {
  Play: 'play',
  Pause: 'pause',
  SkipToNext: 'skipToNext',
  SkipToPrevious: 'skipToPrevious',
  SeekTo: 'seekTo',
};

export const Event = {
  PlaybackState: 'playback-state',
  PlaybackActiveTrackChanged: 'playback-active-track-changed',
  PlaybackError: 'playback-error',
  RemotePlay: 'remote-play',
  RemotePause: 'remote-pause',
  RemoteNext: 'remote-next',
  RemotePrevious: 'remote-previous',
  RemoteSeek: 'remote-seek',
};

export const State = {
  None: 'none',
  Ready: 'ready',
  Playing: 'playing',
  Paused: 'paused',
  Stopped: 'stopped',
  Buffering: 'buffering',
  Loading: 'loading',
};

export const AppKilledPlaybackBehavior = {
  ContinuePlayback: 'continue-playback',
  StopPlayback: 'stop-playback',
};

export const useProgress = (interval) => {
  return { position: 0, duration: 0, buffered: 0 };
};

export default TrackPlayerMock;
