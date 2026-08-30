import React, { useEffect, useState, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  Image, 
  TouchableOpacity, 
  ScrollView, 
  Dimensions,
  Pressable,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useProgress } from 'react-native-track-player';
import { BlurView } from 'expo-blur';
import { Play, Pause, SkipForward, SkipBack, ChevronDown, Share2, Music } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLyricsStore } from '../store/useLyricsStore';
import { audioService } from '../services/AudioService';

const { width, height } = Dimensions.get('window');

export default function PlayerScreen() {
  const navigation = useNavigation();
  const { currentTrack, isPlaying, setPlaying } = usePlayerStore();
  const { lyrics, activeLineIndex, updateActiveLine } = useLyricsStore();
  
  // Track Player progress hook (updates every 250ms for accurate scrolling)
  const nativeProgress = useProgress(250); 
  const storePosition = usePlayerStore((state) => state.position);
  const storeDuration = usePlayerStore((state) => state.duration);

  const position = Platform.OS === 'web' ? storePosition : nativeProgress.position;
  const duration = Platform.OS === 'web' ? storeDuration : nativeProgress.duration;
  
  const lyricsScrollViewRef = useRef<ScrollView>(null);
  const scrubberWidthRef = useRef<number>(0);
  const lyricOffsetsRef = useRef<{ [key: number]: number }>({});
  const [scrollViewHeight, setScrollViewHeight] = useState(200);

  const isSynced = lyrics.length > 0 && lyrics.some((line) => line.time > 0);

  // Sync position details to state and update lyrics index
  const setProgress = usePlayerStore((state) => state.setProgress);
  useEffect(() => {
    if (Platform.OS !== 'web') {
      setProgress(position, duration);
    }
    if (isSynced) {
      updateActiveLine(position);
    }
  }, [position, duration, setProgress, updateActiveLine, isSynced]);

  // Center the active lyric line automatically in the scroll box
  useEffect(() => {
    if (isSynced && activeLineIndex >= 0 && lyricsScrollViewRef.current) {
      const offset = lyricOffsetsRef.current[activeLineIndex];
      if (typeof offset === 'number') {
        lyricsScrollViewRef.current.scrollTo({
          y: Math.max(0, offset - scrollViewHeight / 2 + 25),
          animated: true,
        });
      }
    }
  }, [activeLineIndex, scrollViewHeight, isSynced]);

  const handlePlayPause = async () => {
    if (isPlaying) {
      await audioService.pause();
      setPlaying(false);
    } else {
      await audioService.play();
      setPlaying(true);
    }
  };

  const handleSkipNext = async () => {
    await audioService.skipToNext();
  };

  const handleSkipPrevious = async () => {
    await audioService.skipToPrevious();
  };

  const handleLyricLinePress = async (time: number) => {
    await audioService.seekTo(time);
  };

  // Custom scrubber click seeker
  const handleScrubberPress = (event: any) => {
    if (duration <= 0 || scrubberWidthRef.current <= 0) return;
    const clickX = event.nativeEvent.locationX;
    const percentage = clickX / scrubberWidthRef.current;
    const newPosition = percentage * duration;
    audioService.seekTo(newPosition);
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  if (!currentTrack) {
    return (
      <SafeAreaView style={styles.emptyContainer}>
        <View style={styles.centerContainer}>
          <Music size={64} color="#555" />
          <Text style={styles.noTrackText}>Select a track from the Home or Search hubs to begin streaming.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const progressPercent = duration > 0 ? (position / duration) * 100 : 0;

  const isLargeScreen = width > 768;

  return (
    <View style={styles.container}>
      {/* 1. Dynamic Blurred Background Gradient */}
      <Image 
        source={{ uri: currentTrack.artwork }} 
        style={StyleSheet.absoluteFill} 
        blurRadius={65} 
      />
      <View style={[StyleSheet.absoluteFill, styles.darkOverlay]} />

      <SafeAreaView style={styles.safeArea}>
        {/* 2. Top Header Controls */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIcon}>
            <ChevronDown size={28} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerTitles}>
            <Text style={styles.nowPlayingText}>NOW PLAYING</Text>
            <Text style={styles.albumText} numberOfLines={1}>{currentTrack.album || 'Single'}</Text>
          </View>
          <TouchableOpacity style={styles.headerIcon}>
            <Share2 size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        {isLargeScreen ? (
          /* ================== DESKTOP / WEB LAYOUT ================== */
          <View style={styles.desktopContainer}>
            {/* Left Pane: Artwork & Controls */}
            <View style={styles.leftPane}>
              <View style={styles.desktopArtworkContainer}>
                <Image source={{ uri: currentTrack.artwork }} style={styles.desktopCoverArt} />
              </View>
              
              <View style={styles.desktopMetadataSection}>
                <Text style={styles.desktopSongTitle} numberOfLines={1}>{currentTrack.title}</Text>
                <Text style={styles.desktopSongArtist} numberOfLines={1}>{currentTrack.artist}</Text>
              </View>

              {/* Custom Scrubber Slider */}
              <View style={styles.desktopScrubberSection}>
                <Pressable 
                  onPress={handleScrubberPress} 
                  style={styles.scrubberTapArea}
                  onLayout={(e) => {
                    scrubberWidthRef.current = e.nativeEvent.layout.width;
                  }}
                >
                  <View style={styles.scrubberTrack}>
                    <View style={[styles.scrubberProgress, { width: `${progressPercent}%` }]} />
                    <View style={[styles.scrubberThumb, { left: `${progressPercent}%` }]} />
                  </View>
                </Pressable>
                <View style={styles.timeLabelContainer}>
                  <Text style={styles.timeLabel}>{formatTime(position)} / {formatTime(duration)}</Text>
                </View>
              </View>

              {/* Playback Buttons */}
              <View style={styles.desktopControlsSection}>
                <TouchableOpacity onPress={handleSkipPrevious} style={styles.sidePlaybackButton}>
                  <SkipBack size={24} color="#FFF" fill="#FFF" />
                </TouchableOpacity>

                <TouchableOpacity onPress={handlePlayPause} style={styles.centerPlaybackButton}>
                  {isPlaying ? (
                    <Pause size={36} color="#FFF" fill="#FFF" />
                  ) : (
                    <Play size={36} color="#FFF" fill="#FFF" style={{ marginLeft: 4 }} />
                  )}
                </TouchableOpacity>

                <TouchableOpacity onPress={handleSkipNext} style={styles.sidePlaybackButton}>
                  <SkipForward size={24} color="#FFF" fill="#FFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Right Pane: Large Lyrics View */}
            <View 
              style={styles.rightPane}
              onLayout={(e) => {
                setScrollViewHeight(e.nativeEvent.layout.height);
              }}
            >
              <ScrollView 
                ref={lyricsScrollViewRef}
                contentContainerStyle={styles.desktopLyricsScrollContent}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
              >
                {lyrics.length === 0 ? (
                  <Text style={styles.noLyricsTextLarge}>Lyrics not available for this track.</Text>
                ) : (
                  lyrics.map((line, index) => {
                    const isActive = isSynced && index === activeLineIndex;
                    return (
                      <TouchableOpacity
                        key={index}
                        onPress={() => isSynced && handleLyricLinePress(line.time)}
                        activeOpacity={isSynced ? 0.7 : 1}
                        style={styles.desktopLyricLineButton}
                        onLayout={(e) => {
                          lyricOffsetsRef.current[index] = e.nativeEvent.layout.y;
                        }}
                      >
                        <Text 
                          style={[
                            styles.desktopLyricLineText, 
                            isActive && styles.desktopActiveLyricLineText
                          ]}
                        >
                          {line.text}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            </View>
          </View>
        ) : (
          /* ================== MOBILE LAYOUT ================== */
          <ScrollView contentContainerStyle={styles.mainContent} showsVerticalScrollIndicator={false}>
            {/* 3. Cover Art Display */}
            <View style={styles.artworkContainer}>
              <Image source={{ uri: currentTrack.artwork }} style={styles.coverArt} />
            </View>

            {/* 4. Song Metadata */}
            <View style={styles.metadataSection}>
              <Text style={styles.songTitle} numberOfLines={1}>{currentTrack.title}</Text>
              <Text style={styles.songArtist} numberOfLines={1}>{currentTrack.artist}</Text>
            </View>

            {/* 5. Custom Scrubber Slider */}
            <View style={styles.scrubberSection}>
              <Pressable 
                onPress={handleScrubberPress} 
                style={styles.scrubberTapArea}
                onLayout={(e) => {
                  scrubberWidthRef.current = e.nativeEvent.layout.width;
                }}
              >
                <View style={styles.scrubberTrack}>
                  <View style={[styles.scrubberProgress, { width: `${progressPercent}%` }]} />
                  <View style={[styles.scrubberThumb, { left: `${progressPercent}%` }]} />
                </View>
              </Pressable>
              <View style={styles.timeLabelContainer}>
                <Text style={styles.timeLabel}>{formatTime(position)} /</Text>
                <Text style={styles.timeLabel}>/ {formatTime(duration)}</Text>
              </View>
            </View>

            {/* 6. Playback Circular Glass Buttons */}
            <View style={styles.controlsSection}>
              <TouchableOpacity onPress={handleSkipPrevious} style={styles.sidePlaybackButton}>
                <SkipBack size={24} color="#FFF" fill="#FFF" />
              </TouchableOpacity>

              <TouchableOpacity onPress={handlePlayPause} style={styles.centerPlaybackButton}>
                {isPlaying ? (
                  <Pause size={36} color="#FFF" fill="#FFF" />
                ) : (
                  <Play size={36} color="#FFF" fill="#FFF" style={{ marginLeft: 4 }} />
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={handleSkipNext} style={styles.sidePlaybackButton}>
                <SkipForward size={24} color="#FFF" fill="#FFF" />
              </TouchableOpacity>
            </View>

            {/* 7. Frosted Glass Synced Lyrics Panel */}
            <BlurView 
              tint="light" 
              intensity={20} 
              style={styles.lyricsCard}
              onLayout={(e) => {
                setScrollViewHeight(e.nativeEvent.layout.height);
              }}
            >
              <ScrollView 
                ref={lyricsScrollViewRef}
                contentContainerStyle={styles.lyricsScrollContent}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
              >
                {lyrics.length === 0 ? (
                  <Text style={styles.noLyricsText}>Lyrics not available for this track.</Text>
                ) : (
                  lyrics.map((line, index) => {
                    const isActive = isSynced && index === activeLineIndex;
                    return (
                      <TouchableOpacity
                        key={index}
                        onPress={() => isSynced && handleLyricLinePress(line.time)}
                        activeOpacity={isSynced ? 0.7 : 1}
                        style={styles.lyricLineButton}
                        onLayout={(e) => {
                          lyricOffsetsRef.current[index] = e.nativeEvent.layout.y;
                        }}
                      >
                        <Text 
                          style={[
                            styles.lyricLineText, 
                            !isSynced && { color: 'rgba(255, 255, 255, 0.8)', fontSize: 17 },
                            isActive && styles.activeLyricLineText
                          ]}
                        >
                          {line.text}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            </BlurView>
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: '#121212',
  },
  darkOverlay: {
    backgroundColor: 'rgba(10, 10, 10, 0.65)',
  },
  safeArea: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  noTrackText: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerIcon: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitles: {
    alignItems: 'center',
    flex: 1,
  },
  nowPlayingText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  albumText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  mainContent: {
    alignItems: 'center',
    paddingBottom: 40,
  },
  artworkContainer: {
    marginTop: height * 0.02,
    ...Platform.select({
      web: {
        boxShadow: '0px 12px 30px rgba(0, 0, 0, 0.5)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.5,
        shadowRadius: 16,
      }
    }),
    elevation: 15,
  },
  coverArt: {
    width: width * 0.65,
    height: width * 0.65,
    borderRadius: 24,
    backgroundColor: '#222',
  },
  metadataSection: {
    width: '100%',
    paddingHorizontal: 32,
    alignItems: 'center',
    marginTop: 28,
  },
  songTitle: {
    color: '#FFF',
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  songArtist: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 6,
    textAlign: 'center',
  },
  scrubberSection: {
    width: '100%',
    paddingHorizontal: 32,
    marginTop: 24,
  },
  scrubberTapArea: {
    paddingVertical: 10,
  },
  scrubberTrack: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    position: 'relative',
    justifyContent: 'center',
  },
  scrubberProgress: {
    height: 4,
    backgroundColor: '#00E5FF', // Cyan accent
    borderRadius: 2,
  },
  scrubberThumb: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFF',
    position: 'absolute',
    marginLeft: -6,
  },
  timeLabelContainer: {
    flexDirection: 'row',
    marginTop: 4,
  },
  timeLabel: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    fontWeight: '500',
    marginRight: 4,
  },
  controlsSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: 20,
    paddingHorizontal: 32,
  },
  centerPlaybackButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 28,
    ...Platform.select({
      web: {
        boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.15)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      }
    }),
  },
  sidePlaybackButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lyricsCard: {
    width: width - 40,
    height: 200,
    borderRadius: 24,
    marginTop: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  lyricsScrollContent: {
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  lyricLineButton: {
    paddingVertical: 10,
    width: '100%',
  },
  lyricLineText: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 22,
  },
  activeLyricLineText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
    transform: [{ scale: 1.02 }],
  },
  noLyricsText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 40,
  },
  desktopContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 60,
    paddingVertical: 10,
  },
  leftPane: {
    width: '40%',
    maxWidth: 450,
    alignItems: 'stretch',
    justifyContent: 'center',
  },
  rightPane: {
    flex: 1,
    height: '100%',
    marginLeft: 60,
    justifyContent: 'center',
  },
  desktopArtworkContainer: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 280,
    maxWidth: 280,
    alignSelf: 'center',
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 20,
    ...Platform.select({
      web: {
        boxShadow: '0px 15px 35px rgba(0, 0, 0, 0.4)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
      }
    }),
    elevation: 15,
  },
  desktopCoverArt: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  desktopMetadataSection: {
    alignItems: 'center',
    marginBottom: 12,
    width: '100%',
  },
  desktopSongTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 6,
  },
  desktopSongArtist: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  desktopScrubberSection: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    marginBottom: 15,
  },
  desktopControlsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  desktopLyricsScrollContent: {
    paddingVertical: '40%',
    paddingHorizontal: 10,
  },
  desktopLyricLineButton: {
    paddingVertical: 14,
    alignItems: 'flex-start',
    width: '100%',
  },
  desktopLyricLineText: {
    fontSize: 22,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.35)',
    lineHeight: 32,
    textAlign: 'left',
  },
  desktopActiveLyricLineText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 40,
  },
  noLyricsTextLarge: {
    fontSize: 22,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'left',
  },
});
