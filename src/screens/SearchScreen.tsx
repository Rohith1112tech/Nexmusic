import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  FlatList, 
  TouchableOpacity, 
  Image,
  ActivityIndicator,
  Keyboard,
  Alert,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, Play, Plus, Download } from 'lucide-react-native';
import { usePlayerStore, TrackMetadata } from '../store/usePlayerStore';
import { useLyricsStore } from '../store/useLyricsStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { apiService, TrackSearchResult } from '../services/ApiService';
import { audioService } from '../services/AudioService';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TrackSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { currentTrack, setPlaying, setCurrentTrack, setBuffering } = usePlayerStore();
  const { setLyricsFromLrc, setPlainLyrics, clearLyrics } = useLyricsStore();
  const isPlaybackStartingRef = useRef(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setError(null);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const searchResults = await apiService.searchTracks(query);
        setResults(searchResults);
        if (searchResults.length === 0) {
          setError('No results found.');
        }
      } catch (err) {
        setError('Failed to fetch search results.');
      } finally {
        setLoading(false);
      }
    }, 450);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  const handleSearch = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    setLoading(true);
    setError(null);

    try {
      const searchResults = await apiService.searchTracks(query);
      setResults(searchResults);
      if (searchResults.length === 0) {
        setError('No results found.');
      }
    } catch (err) {
      setError('Failed to fetch search results. Check connection or try another term.');
    } finally {
      setLoading(false);
    }
  };

  const handlePlaySearchResult = async (item: TrackSearchResult) => {
    if (isPlaybackStartingRef.current) return;
    isPlaybackStartingRef.current = true;

    try {
      setBuffering(true);
      
      const trackObj: TrackMetadata = {
        id: item.id,
        title: item.title,
        artist: item.artist,
        album: item.album,
        artwork: item.artwork,
        url: '', // resolved next
        duration: item.duration,
      };
      setCurrentTrack(trackObj);

      // Resolve direct stream URL from Piped API
      let streamingUrl = '';
      try {
        streamingUrl = await apiService.getStreamingUrl(item.title, item.artist);
      } catch (err) {
        console.warn('Piped streaming error, using public fallback');
        streamingUrl = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
      }

      const fullTrack: TrackMetadata = {
        ...trackObj,
        url: streamingUrl,
      };

      setCurrentTrack(fullTrack);
      await audioService.loadTrack(fullTrack);
      setPlaying(true);
      setBuffering(false);

      // Add to recently played list
      try {
        const { addTrackToHistory } = usePlaylistStore.getState();
        addTrackToHistory(trackObj);
      } catch (err) {
        console.error('Error saving search track to recently played:', err);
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

    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        console.error('Error starting search result playback:', e);
      }
      setBuffering(false);
    } finally {
      isPlaybackStartingRef.current = false;
    }
  };

  const handleAddToPlaylist = (item: TrackSearchResult) => {
    const { playlists, addTrackToPlaylist } = usePlaylistStore.getState();
    const playlistNames = Object.keys(playlists);

    if (playlistNames.length === 0) {
      Alert.alert(
        'No Playlists Found',
        'You need to create a playlist first. Go to the Playlists tab to create one.'
      );
      return;
    }

    const trackObj: TrackMetadata = {
      id: item.id,
      title: item.title,
      artist: item.artist,
      album: item.album,
      artwork: item.artwork,
      url: '',
      duration: item.duration,
    };

    Alert.alert(
      'Add to Playlist',
      `Choose a playlist for "${item.title}":`,
      [
        ...playlistNames.map((name) => ({
          text: name,
          onPress: () => {
            addTrackToPlaylist(name, trackObj);
            Alert.alert('Success', `"${item.title}" added to "${name}"!`);
          }
        })),
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchBarContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search songs, artists, albums..."
          placeholderTextColor="#888"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
          <Search size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#1E90FF" />
          <Text style={styles.loadingText}>Fetching metadata from Deezer...</Text>
        </View>
      )}

      {error && (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {!loading && !error && (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View 
              style={[
                styles.resultCard,
                currentTrack?.id === item.id && styles.activeResultCard
              ]}
            >
              <TouchableOpacity 
                style={styles.trackPressArea}
                onPress={() => handlePlaySearchResult(item)}
              >
                <Image source={{ uri: item.artwork }} style={styles.artwork} />
                <View style={styles.details}>
                  <Text style={styles.titleText} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.artistText} numberOfLines={1}>{item.artist} • {item.album}</Text>
                </View>
              </TouchableOpacity>
              
              <View style={styles.trackActions}>
                <TouchableOpacity 
                  style={styles.addButton} 
                  onPress={() => handleAddToPlaylist(item)}
                >
                  <Plus size={18} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.downloadButton} 
                  onPress={() => apiService.downloadTrack(item.title, item.artist)}
                >
                  <Download size={18} color="#888" />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.playButton}
                  onPress={() => handlePlaySearchResult(item)}
                >
                  <Play size={14} color="#1E90FF" fill="#1E90FF" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  searchBarContainer: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    height: 48,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    paddingHorizontal: 16,
    color: '#FFF',
    fontSize: 16,
  },
  searchButton: {
    width: 48,
    height: 48,
    backgroundColor: '#1E90FF',
    borderRadius: 8,
    marginLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#888',
    marginTop: 12,
    fontSize: 14,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 14,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 90, // space to avoid overlapping tab bar
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  activeResultCard: {
    borderColor: '#1E90FF',
    borderWidth: 1.5,
  },
  trackPressArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  artwork: {
    width: 50,
    height: 50,
    borderRadius: 6,
    backgroundColor: '#333',
  },
  details: {
    flex: 1,
    marginLeft: 12,
  },
  titleText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  artistText: {
    color: '#888',
    fontSize: 13,
    marginTop: 4,
  },
  trackActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    padding: 8,
    marginRight: 6,
  },
  downloadButton: {
    padding: 8,
    marginRight: 6,
  },
  playButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(30, 144, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
