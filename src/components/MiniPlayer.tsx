import React, { useRef, useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  Image, 
  TouchableOpacity, 
  Pressable, 
  Dimensions, 
  Platform,
  Alert
} from 'react-native';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Plus, 
  Volume2, 
  VolumeX,
  Mic, 
  Maximize2 
} from 'lucide-react-native';
import { usePlayerStore, TrackMetadata } from '../store/usePlayerStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { audioService } from '../services/AudioService';

const { width } = Dimensions.get('window');

interface MiniPlayerProps {
  navigation: any;
}

export default function MiniPlayer({ navigation }: MiniPlayerProps) {
  const { currentTrack, isPlaying, position: storePosition, duration: storeDuration } = usePlayerStore();
  const { playlists, addTrackToPlaylist } = usePlaylistStore();
  const [isMuted, setIsMuted] = useState(false);
  const scrubberWidthRef = useRef<number>(0);

  const handleToggleMute = async () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    await audioService.setMuted(nextMute);
  };

  // Fallback for native progress
  let nativeProgress = { position: 0, duration: 0 };
  if (Platform.OS !== 'web') {
    try {
      const { useProgress } = require('react-native-track-player');
      nativeProgress = useProgress(1000);
    } catch (e) {}
  }

  const position = Platform.OS === 'web' ? storePosition : nativeProgress.position;
  const duration = Platform.OS === 'web' ? storeDuration : (nativeProgress.duration || currentTrack?.duration || 0);

  if (!currentTrack) return null;

  const handlePlayPause = async () => {
    if (isPlaying) {
      await audioService.pause();
      usePlayerStore.setState({ isPlaying: false });
    } else {
      await audioService.play();
      usePlayerStore.setState({ isPlaying: true });
    }
  };

  const handleSkipNext = async () => {
    await audioService.skipToNext();
  };

  const handleSkipPrevious = async () => {
    await audioService.skipToPrevious();
  };

  const handleScrubberPress = (event: any) => {
    if (duration <= 0 || scrubberWidthRef.current <= 0) return;
    const clickX = event.nativeEvent.locationX;
    const percentage = clickX / scrubberWidthRef.current;
    const newPosition = percentage * duration;
    audioService.seekTo(newPosition);
  };

  const handleAddToPlaylist = () => {
    const playlistNames = Object.keys(playlists);

    if (playlistNames.length === 0) {
      Alert.alert(
        'No Playlists Found',
        'You need to create a playlist first. Go to the Playlists tab to create one.'
      );
      return;
    }

    Alert.alert(
      'Add to Playlist',
      `Choose a playlist for "${currentTrack.title}":`,
      [
        ...playlistNames.map((name) => ({
          text: name,
          onPress: () => {
            addTrackToPlaylist(name, currentTrack);
            Alert.alert('Success', `"${currentTrack.title}" added to "${name}"!`);
          }
        })),
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const progressPercent = duration > 0 ? (position / duration) * 100 : 0;
  const isLargeScreen = width > 768;

  return (
    <View style={[styles.container, isLargeScreen ? styles.containerDesktop : styles.containerMobile]}>
      
      {/* 1. Left Section: Art + Title */}
      <TouchableOpacity 
        style={styles.leftSection} 
        onPress={() => navigation.navigate('Player')}
        activeOpacity={0.8}
      >
        <Image source={{ uri: currentTrack.artwork }} style={styles.artwork} />
        <View style={styles.details}>
          <Text style={styles.title} numberOfLines={1}>{currentTrack.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{currentTrack.artist}</Text>
        </View>
      </TouchableOpacity>

      {/* 2. Middle Section: Desktop Progress & Controls */}
      {isLargeScreen ? (
        <View style={styles.middleSection}>
          <View style={styles.controlsRow}>
            <TouchableOpacity onPress={handleSkipPrevious} style={styles.controlIcon}>
              <SkipBack size={18} color="#FFF" fill="#FFF" />
            </TouchableOpacity>

            <TouchableOpacity onPress={handlePlayPause} style={styles.playButton}>
              {isPlaying ? (
                <Pause size={18} color="#000" fill="#000" />
              ) : (
                <Play size={18} color="#000" fill="#000" style={{ marginLeft: 2 }} />
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={handleSkipNext} style={styles.controlIcon}>
              <SkipForward size={18} color="#FFF" fill="#FFF" />
            </TouchableOpacity>

            <TouchableOpacity onPress={handleAddToPlaylist} style={styles.controlIcon}>
              <Plus size={18} color="#888" />
            </TouchableOpacity>
          </View>

          {/* Scrubber */}
          <View style={styles.scrubberRow}>
            <Text style={styles.timeLabel}>{formatTime(position)}</Text>
            <Pressable 
              onPress={handleScrubberPress} 
              style={styles.scrubberTapArea}
              onLayout={(e) => {
                scrubberWidthRef.current = e.nativeEvent.layout.width;
              }}
            >
              <View style={styles.scrubberTrack}>
                <View style={[styles.scrubberProgress, { width: `${progressPercent}%` }]} />
              </View>
            </Pressable>
            <Text style={styles.timeLabel}>{formatTime(duration)}</Text>
          </View>
        </View>
      ) : (
        /* Mobile Controls */
        <View style={styles.mobileControlsSection}>
          <TouchableOpacity onPress={handlePlayPause} style={styles.mobilePlayButton}>
            {isPlaying ? (
              <Pause size={20} color="#FFF" fill="#FFF" />
            ) : (
              <Play size={20} color="#FFF" fill="#FFF" style={{ marginLeft: 2 }} />
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSkipNext} style={styles.mobileControlIcon}>
            <SkipForward size={20} color="#FFF" fill="#FFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* 3. Right Section: Shortcuts */}
      {isLargeScreen && (
        <View style={styles.rightSection}>
          <TouchableOpacity onPress={() => navigation.navigate('Player')} style={styles.rightIcon}>
            <Mic size={18} color="#888" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleToggleMute} style={styles.rightIcon}>
            {isMuted ? (
              <VolumeX size={18} color="#FF6B6B" />
            ) : (
              <Volume2 size={18} color="#888" />
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Player')} style={styles.rightIcon}>
            <Maximize2 size={16} color="#888" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#141419',
    borderColor: '#1C1C24',
    borderWidth: 1,
    ...Platform.select({
      web: {
        boxShadow: '0px -10px 30px rgba(0,0,0,0.4)',
      }
    })
  },
  containerDesktop: {
    bottom: 65,
    left: 0,
    right: 0,
    height: 75,
    paddingHorizontal: 24,
  },
  containerMobile: {
    bottom: 75,
    left: 12,
    right: 12,
    height: 64,
    borderRadius: 16,
    paddingHorizontal: 12,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '35%',
  },
  artwork: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#2E2E2E',
  },
  details: {
    marginLeft: 12,
    flex: 1,
  },
  title: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  artist: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 2,
  },
  middleSection: {
    flex: 1,
    maxWidth: 500,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginBottom: 6,
  },
  controlIcon: {
    padding: 6,
  },
  playButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrubberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: 10,
  },
  scrubberTapArea: {
    flex: 1,
    paddingVertical: 6,
  },
  scrubberTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  scrubberProgress: {
    height: '100%',
    backgroundColor: '#8B5CF6',
  },
  timeLabel: {
    color: '#888',
    fontSize: 11,
    minWidth: 30,
    textAlign: 'center',
  },
  mobileControlsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mobilePlayButton: {
    padding: 8,
  },
  mobileControlIcon: {
    padding: 8,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rightIcon: {
    padding: 6,
  }
});
