import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';
import App from './App';

declare var require: any;

registerRootComponent(App);

if (Platform.OS !== 'web') {
  try {
    const { NativeModules } = require('react-native');
    if (NativeModules.TrackPlayerModule) {
      const trackPlayerModule = require('react-native-track-player');
      const TrackPlayer = trackPlayerModule.default || trackPlayerModule;
      TrackPlayer.registerPlaybackService(() => require('./service'));
    } else {
      console.warn('TrackPlayerModule is null. Running in Expo Go wrapper.');
    }
  } catch (err) {
    console.warn('Failed to register TrackPlayer service:', err);
  }
}

