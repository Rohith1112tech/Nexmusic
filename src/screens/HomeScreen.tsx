import React from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  FlatList, 
  TouchableOpacity, 
  Image,
  Alert,
  ScrollView,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Play, Headphones, Plus, History, Edit2 } from 'lucide-react-native';
import { usePlayerStore, TrackMetadata } from '../store/usePlayerStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useLyricsStore } from '../store/useLyricsStore';
import { useProfileStore } from '../store/useProfileStore';
import { audioService } from '../services/AudioService';
import { apiService } from '../services/ApiService';
import { AppHeader } from '../components/AppHeader';

const LANGUAGE_PLAYLISTS: { [key: string]: { title: string; tracks: any[] }[] } = {
  telugu: [
    {
      title: "Trending in Tollywood",
      tracks: [
        { id: 'te1', title: 'Fear Song (Devara)', artist: 'Anirudh Ravichander', album: 'Devara', duration: 200, artwork: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300' },
        { id: 'te2', title: 'Chuttamalle', artist: 'Shilpa Rao', album: 'Devara', duration: 215, artwork: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300' }
      ]
    },
    {
      title: "Telugu Mass Hits",
      tracks: [
        { id: 'te3', title: 'Ammaadi', artist: 'Kaala Bhairava', album: 'Hi Nanna', duration: 230, artwork: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300' }
      ]
    }
  ],
  tamil: [
    {
      title: "Kollywood Hotlist",
      tracks: [
        { id: 'ta1', title: 'Hukum - Alappara Kelppom', artist: 'Anirudh Ravichander', album: 'Jailer', duration: 207, artwork: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300' },
        { id: 'ta2', title: 'Vance Raga', artist: 'A.R. Rahman', album: 'Raayan', duration: 198, artwork: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300' }
      ]
    },
    {
      title: "Anirudh & Friends",
      tracks: [
        { id: 'ta3', title: 'Badass', artist: 'Anirudh Ravichander', album: 'Leo', duration: 220, artwork: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300' }
      ]
    }
  ],
  hindi: [
    {
      title: "Bollywood Chartbusters",
      tracks: [
        { id: 'hi1', title: 'Kesariya', artist: 'Arijit Singh', album: 'Brahmastra', duration: 268, artwork: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300' },
        { id: 'hi2', title: 'Chaleya', artist: 'Arijit Singh, Shilpa Rao', album: 'Jawan', duration: 200, artwork: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300' }
      ]
    },
    {
      title: "Indie Hindi Vibes",
      tracks: [
        { id: 'hi3', title: 'Choo Lo', artist: 'The Local Train', album: 'Aalas Ka Pedh', duration: 234, artwork: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300' }
      ]
    }
  ],
  english: [
    {
      title: "Global Top 50",
      tracks: [
        { id: 'en1', title: 'As It Was', artist: 'Harry Styles', album: "Harry's House", duration: 167, artwork: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300' },
        { id: 'en2', title: 'Blinding Lights', artist: 'The Weeknd', album: 'After Hours', duration: 200, artwork: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300' }
      ]
    },
    {
      title: "Synthwave & Lo-Fi",
      tracks: [
        { id: 'en3', title: 'Resonance', artist: 'HOME', album: 'Odyssey', duration: 212, artwork: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300' }
      ]
    }
  ],
  punjabi: [
    {
      title: "Punjabi Power Hits",
      tracks: [
        { id: 'pu1', title: 'Softly', artist: 'Karan Aujla', album: 'Making Memories', duration: 156, artwork: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300' },
        { id: 'pu2', title: 'One Love', artist: 'Shubh', album: 'Leo', duration: 178, artwork: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300' }
      ]
    }
  ]
};

const FALLBACK_PLAYLIST = [
  {
    title: "Global Trending Mix",
    tracks: [
      { id: 'f1', title: 'Lofi Study Beat', artist: 'Lofi Fruits Music', album: 'Lofi study', duration: 120, artwork: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300' },
      { id: 'f2', title: 'Synthwave Dreams', artist: 'Synthwave Goose', album: 'Dreams', duration: 180, artwork: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300' },
      { id: 'f3', title: 'Chill Vibes Ambient', artist: 'Ambient Wave', album: 'Calm Space', duration: 240, artwork: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300' }
    ]
  }
];

export default function HomeScreen({ navigation }: any) {
  const { currentTrack, setPlaying, setCurrentTrack, setBuffering } = usePlayerStore();
  const { recentlyPlayed } = usePlaylistStore();
  const { setLyricsFromLrc, setPlainLyrics, clearLyrics } = useLyricsStore();
  const { name, languages } = useProfileStore();

  const getGreeting = (userName: string) => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return `Good Morning, ${userName} ☀️`;
    } else if (hour >= 12 && hour < 17) {
      return `Good Afternoon, ${userName} ⚡`;
    } else {
      return `Good Evening, ${userName} 🌙`;
    }
  };

  const renderDynamicRails = (userLanguages: string[]) => {
    const activePlaylists: { title: string; tracks: any[] }[] = [];
    
    userLanguages.forEach(lang => {
      const lists = LANGUAGE_PLAYLISTS[lang.toLowerCase()];
      if (lists) {
        activePlaylists.push(...lists);
      }
    });

    const playlistsToRender = activePlaylists.length > 0 ? activePlaylists : FALLBACK_PLAYLIST;

    return playlistsToRender.map((playlist, idx) => (
      <View key={`${playlist.title}-${idx}`} style={styles.section}>
        <Text style={styles.sectionTitle}>{playlist.title}</Text>
        <FlatList
          horizontal
          data={playlist.tracks}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => {
            const trackObj: TrackMetadata = {
              id: item.id,
              title: item.title,
              artist: item.artist,
              album: item.album,
              artwork: item.artwork,
              url: '',
              duration: item.duration
            };
            return (
              <TouchableOpacity 
                style={styles.historyCard}
                onPress={() => handlePlayTrack(trackObj, playlist.tracks)}
                activeOpacity={0.8}
              >
                <Image source={{ uri: item.artwork }} style={styles.historyArtwork} />
                <Text style={styles.historyTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.historyArtist} numberOfLines={1}>{item.artist}</Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>
    ));
  };

  const handlePlayTrack = async (item: TrackMetadata, playlistTracks?: any[]) => {
    try {
      setBuffering(true);
      setCurrentTrack(item);

      // Resolve and set queue
      if (playlistTracks && playlistTracks.length > 0) {
        const resolvedQueue = playlistTracks.map(track => ({
          id: track.id,
          title: track.title,
          artist: track.artist,
          album: track.album || '',
          artwork: track.artwork || '',
          url: '',
          duration: track.duration
        }));
        await audioService.setQueue(resolvedQueue);
      } else {
        await audioService.setQueue([item]);
      }

      // Resolve direct stream URL from Piped API
      let streamingUrl = '';
      try {
        streamingUrl = await apiService.getStreamingUrl(item.title, item.artist);
      } catch (err) {
        console.warn('Piped streaming error, using public fallback');
        streamingUrl = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
      }

      const fullTrack: TrackMetadata = {
        ...item,
        url: streamingUrl,
      };

      setCurrentTrack(fullTrack);
      await audioService.loadTrack(fullTrack);
      setPlaying(true);
      setBuffering(false);

      // Save to recently played list
      try {
        const { addTrackToHistory } = usePlaylistStore.getState();
        addTrackToHistory(item);
      } catch (err) {
        console.error('Error saving to recently played:', err);
      }

      // Fetch lyrics
      clearLyrics();
      try {
        const lyrics = await apiService.getLyrics(item.title, item.artist, item.album, item.duration);
        if (lyrics.syncedLyrics) {
          setLyricsFromLrc(lyrics.syncedLyrics);
        } else if (lyrics.plainLyrics) {
          setPlainLyrics(lyrics.plainLyrics);
        } else {
          setPlainLyrics(`[00:00.00] Synced lyrics not found on LRCLIB\n[00:02.00] Playing: ${item.title}\n[00:05.00] By: ${item.artist}`);
        }
      } catch (e) {
        setPlainLyrics('[00:00.00] Lyrics fetching error');
      }

    } catch (e) {
      console.error('Error starting track:', e);
      setBuffering(false);
    }
  };

  const handleAddToPlaylist = (track: TrackMetadata) => {
    const { playlists, addTrackToPlaylist } = usePlaylistStore.getState();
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
      `Choose a playlist for "${track.title}":`,
      [
        ...playlistNames.map((name) => ({
          text: name,
          onPress: () => {
            addTrackToPlaylist(name, track);
            Alert.alert('Success', `"${track.title}" added to "${name}"!`);
          }
        })),
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Personalized Header Section */}
        <View style={styles.personalHeader}>
          <Text style={styles.personalGreeting}>{getGreeting(name)}</Text>
          <Text style={styles.personalSubtitle}>Welcome back to NexMusic</Text>
        </View>

        {/* Recently Played Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <History size={18} color="#1E90FF" style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>Recently Played</Text>
          </View>
          
          {recentlyPlayed.length === 0 ? (
            <View style={styles.emptyHistoryContainer}>
              <Text style={styles.emptyHistoryText}>Your listening history will appear here. Start playing music!</Text>
            </View>
          ) : (
            <FlatList
              horizontal
              data={recentlyPlayed}
              keyExtractor={(item, index) => `${item.id}-${index}`}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.historyCard}
                  onPress={() => handlePlayTrack(item)}
                >
                  <Image source={{ uri: item.artwork }} style={styles.historyArtwork} />
                  <Text style={styles.historyTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.historyArtist} numberOfLines={1}>{item.artist}</Text>
                </TouchableOpacity>
              )}
            />
          )}
        </View>

        {/* Dynamic Categorized Content Rails */}
        {renderDynamicRails(languages)}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  scrollContent: {
    paddingBottom: 100, // leave space for absolute positioned mini player + tab bar
  },
  personalHeader: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  personalGreeting: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  personalSubtitle: {
    fontSize: 14,
    color: '#A1A1AA',
    marginBottom: 16,
  },
  languagesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  languageBadge: {
    backgroundColor: '#1C1C24',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#232238',
  },
  languageBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  languageEditChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#8B5CF6',
  },
  languageEditChipText: {
    color: '#8B5CF6',
    fontSize: 12,
    fontWeight: '700',
  },
  header: {
    padding: 24,
    marginTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 14,
    color: '#888888',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  emptyHistoryContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  emptyHistoryText: {
    color: '#555',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  historyCard: {
    width: 110,
    marginRight: 16,
  },
  historyArtwork: {
    width: 110,
    height: 110,
    borderRadius: 10,
    backgroundColor: '#222',
  },
  historyTitle: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 6,
  },
  historyArtist: {
    color: '#888',
    fontSize: 11,
    marginTop: 2,
  },
  trackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  activeTrackCard: {
    borderColor: '#1E90FF',
    borderWidth: 1.5,
  },
  trackPressArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  trackArtwork: {
    width: 46,
    height: 46,
    borderRadius: 6,
    backgroundColor: '#333',
  },
  trackInfo: {
    flex: 1,
    marginLeft: 12,
  },
  trackTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  trackArtist: {
    fontSize: 13,
    color: '#888888',
    marginTop: 2,
  },
  trackActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    padding: 8,
    marginRight: 8,
  },
  playButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(30, 144, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniPlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E90FF',
    padding: 14,
    position: 'absolute',
    bottom: 75, // sits right above the bottom tab bar (height 65)
    left: 16,
    right: 16,
    borderRadius: 12,
    ...Platform.select({
      web: {
        boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.3)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      }
    }),
    elevation: 8,
  },
  miniPlayerDetails: {
    flex: 1,
    marginLeft: 12,
  },
  miniPlayerTitle: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  miniPlayerArtist: {
    color: '#E0E0E0',
    fontSize: 11,
  },
  miniPlayerTap: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.8,
  },
});
