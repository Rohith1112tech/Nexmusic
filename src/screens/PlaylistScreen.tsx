import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  FlatList, 
  Image, 
  Alert,
  Keyboard,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, FolderPlus, Trash2, Play, Music, ChevronRight, ChevronDown } from 'lucide-react-native';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { usePlayerStore, TrackMetadata } from '../store/usePlayerStore';
import { useLyricsStore } from '../store/useLyricsStore';
import { audioService } from '../services/AudioService';
import { apiService } from '../services/ApiService';

export default function PlaylistScreen() {
  const { playlists, createPlaylist, deletePlaylist, removeTrackFromPlaylist } = usePlaylistStore();
  const { currentTrack, setPlaying, setCurrentTrack, setBuffering } = usePlayerStore();
  const { setLyricsFromLrc, setPlainLyrics, clearLyrics } = useLyricsStore();
  
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [expandedPlaylist, setExpandedPlaylist] = useState<string | null>(null);

  const handleCreatePlaylist = () => {
    if (!newPlaylistName.trim()) {
      Alert.alert('Empty Name', 'Please enter a name for the playlist.');
      return;
    }
    createPlaylist(newPlaylistName.trim());
    setNewPlaylistName('');
    Keyboard.dismiss();
  };

  const handleDeletePlaylist = (name: string) => {
    Alert.alert(
      'Delete Playlist',
      `Are you sure you want to delete the playlist "${name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            deletePlaylist(name);
            if (expandedPlaylist === name) {
              setExpandedPlaylist(null);
            }
          }
        }
      ]
    );
  };

  const handlePlayPlaylistTrack = async (item: TrackMetadata) => {
    try {
      setBuffering(true);
      setCurrentTrack(item);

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

      // Synced lyrics fetching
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
      console.error('Error starting playlist track:', e);
      setBuffering(false);
    }
  };

  const handleRemoveTrack = (playlistName: string, trackId: string, trackTitle: string) => {
    Alert.alert(
      'Remove Song',
      `Remove "${trackTitle}" from "${playlistName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: () => removeTrackFromPlaylist(playlistName, trackId)
        }
      ]
    );
  };

  const playlistKeys = Object.keys(playlists);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Playlists</Text>
        <Text style={styles.subtitle}>Your custom music libraries</Text>
      </View>

      {/* Playlist Creation Bar */}
      <View style={styles.creationBar}>
        <TextInput
          style={styles.input}
          placeholder="New Playlist Name..."
          placeholderTextColor="#888"
          value={newPlaylistName}
          onChangeText={setNewPlaylistName}
          onSubmitEditing={handleCreatePlaylist}
        />
        <TouchableOpacity style={styles.createButton} onPress={handleCreatePlaylist}>
          <FolderPlus size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      {playlistKeys.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Music size={48} color="#444" />
          <Text style={styles.emptyText}>No playlists created yet. Enter a name above to build your first library.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {playlistKeys.map((name) => {
            const isExpanded = expandedPlaylist === name;
            const trackList = playlists[name] || [];

            return (
              <View key={name} style={styles.playlistCard}>
                <TouchableOpacity 
                  style={styles.playlistHeader} 
                  onPress={() => setExpandedPlaylist(isExpanded ? null : name)}
                >
                  <View style={styles.playlistMeta}>
                    <Text style={styles.playlistName}>{name}</Text>
                    <Text style={styles.playlistCount}>{trackList.length} tracks</Text>
                  </View>
                  <View style={styles.actionsContainer}>
                    <TouchableOpacity 
                      style={styles.deletePlaylistButton} 
                      onPress={() => handleDeletePlaylist(name)}
                    >
                      <Trash2 size={16} color="#FF6B6B" />
                    </TouchableOpacity>
                    <View style={{ width: 12 }} />
                    {isExpanded ? <ChevronDown size={22} color="#888" /> : <ChevronRight size={22} color="#888" />}
                  </View>
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.tracksSection}>
                    {trackList.length === 0 ? (
                      <Text style={styles.noTracksText}>No tracks in this playlist. Search songs and tap "+" to add them here.</Text>
                    ) : (
                      trackList.map((track) => (
                        <View key={track.id} style={styles.trackRow}>
                          <TouchableOpacity 
                            style={styles.trackPlayArea}
                            onPress={() => handlePlayPlaylistTrack(track)}
                          >
                            <Image source={{ uri: track.artwork }} style={styles.artwork} />
                            <View style={styles.trackDetails}>
                              <Text style={styles.trackTitle} numberOfLines={1}>{track.title}</Text>
                              <Text style={styles.trackArtist} numberOfLines={1}>{track.artist}</Text>
                            </View>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={styles.removeTrackButton}
                            onPress={() => handleRemoveTrack(name, track.id, track.title)}
                          >
                            <Trash2 size={16} color="#888" />
                          </TouchableOpacity>
                        </View>
                      ))
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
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
  creationBar: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 20,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 48,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    paddingHorizontal: 16,
    color: '#FFF',
    fontSize: 15,
  },
  createButton: {
    width: 48,
    height: 48,
    backgroundColor: '#1E90FF',
    borderRadius: 8,
    marginLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingBottom: 80,
  },
  emptyText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 90, // ensure content does not overlap tab bar
  },
  playlistCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    marginBottom: 14,
    overflow: 'hidden',
  },
  playlistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
  },
  playlistMeta: {
    flex: 1,
  },
  playlistName: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
  playlistCount: {
    color: '#888',
    fontSize: 13,
    marginTop: 4,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deletePlaylistButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderRadius: 6,
  },
  tracksSection: {
    backgroundColor: '#161616',
    borderTopWidth: 1,
    borderTopColor: '#252525',
    paddingVertical: 8,
  },
  noTracksText: {
    color: '#555',
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 20,
    paddingHorizontal: 20,
    lineHeight: 18,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F1F',
  },
  trackPlayArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  artwork: {
    width: 40,
    height: 40,
    borderRadius: 6,
    backgroundColor: '#333',
  },
  trackDetails: {
    marginLeft: 12,
    flex: 1,
  },
  trackTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  trackArtist: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  removeTrackButton: {
    padding: 8,
  },
});
