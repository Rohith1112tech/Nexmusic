import axios from 'axios';
import { Platform, Linking, Alert } from 'react-native';
import { usePlaylistStore } from '../store/usePlaylistStore';

export interface TrackSearchResult {
  id: string;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  duration: number; // in seconds
}

export interface LyricsResult {
  syncedLyrics?: string;
  plainLyrics?: string;
}

// Cached active instance to prevent hitting the registry on every track request
let cachedPipedInstance: string | null = null;

const BACKUP_PIPED_INSTANCES = [
  'https://pipedapi.adminforge.de',
  'https://piped-api.privacy.com.de',
  'https://api.piped.yt',
  'https://pipedapi.nosebs.ru',
  'https://pipedapi-libre.kavin.rocks',
  'https://pipedapi.drgns.space',
  'https://api.piped.privacydev.net',
  'https://piped-api.lunar.icu',
  'https://pipedapi.tokhmi.xyz',
  'https://pipedapi.kavin.rocks'
];

const INVIDIOUS_INSTANCES = [
  'https://inv.tux.pizza',
  'https://invidious.nerdvpn.de',
  'https://invidious.flokinet.to',
  'https://iv.ggtyler.dev'
];

class ApiService {
  private pipedBaseUrl = 'https://pipedapi.adminforge.de';
  private deezerBaseUrl = 'https://api.deezer.com';
  private lrclibBaseUrl = 'https://lrclib.net';

  setPipedBaseUrl(url: string) {
    this.pipedBaseUrl = url.replace(/\/$/, ''); // strip trailing slash
  }

  getPipedBaseUrl() {
    return this.pipedBaseUrl;
  }

  /**
   * Searches for songs on Deezer for clean metadata and high-res artwork.
   */
  async searchTracks(query: string): Promise<TrackSearchResult[]> {
    if (!query.trim()) return [];

    // Mobile (Android / iOS): Direct Deezer request (No CORS restriction)
    if (Platform.OS !== 'web') {
      try {
        const response = await axios.get(
          `${this.deezerBaseUrl}/search?q=${encodeURIComponent(query)}`,
          { timeout: 8000 }
        );
        const data = response.data?.data || [];
        return data.map((item: any) => ({
          id: String(item.id),
          title: item.title,
          artist: item.artist?.name || 'Unknown Artist',
          album: item.album?.title || '',
          artwork: item.album?.cover_medium || item.album?.cover_big || '',
          duration: item.duration,
        }));
      } catch (err) {
        console.warn('Native Deezer search error, falling back:', err);
      }
    }

    // Web Browser: Strategy 1 - AllOrigins CORS Proxy
    try {
      const targetDeezerUrl = `${this.deezerBaseUrl}/search?q=${encodeURIComponent(query)}`;
      const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetDeezerUrl)}`;

      const response = await axios.get(proxyUrl, { timeout: 8000 });
      const data = response.data?.data || [];
      if (data.length > 0) {
        return data.map((item: any) => ({
          id: String(item.id),
          title: item.title,
          artist: item.artist?.name || 'Unknown Artist',
          album: item.album?.title || '',
          artwork: item.album?.cover_medium || item.album?.cover_big || '',
          duration: item.duration,
        }));
      }
    } catch (proxyError) {
      console.warn('CORS proxy failed on web, using iTunes open fallback...');
    }

    // Web Browser: Strategy 2 - iTunes Search API (100% Native CORS support in all browsers)
    try {
      const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=25`;
      const response = await axios.get(itunesUrl, { timeout: 8000 });
      const data = response.data?.results || [];

      return data.map((item: any) => ({
        id: String(item.trackId),
        title: item.trackName,
        artist: item.artistName || 'Unknown Artist',
        album: item.collectionName || '',
        artwork: (item.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
        duration: Math.round((item.trackTimeMillis || 0) / 1000),
      }));
    } catch (itunesError) {
      console.error('All search providers failed:', itunesError);
      return [];
    }
  }

  /**
   * Main audio URL extractor wrapping multi-tier fallback architecture
   */
  async getStreamingUrl(title: string, artist: string): Promise<string> {
    const searchQuery = `${title} ${artist}`;
    let videoId: string | null = null;
    let lastError: any = null;

    const youtubeApiKey = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

    if (youtubeApiKey) {
      try {
        console.log(`Searching official YouTube Data API v3 for "${searchQuery}"`);
        const searchResponse = await axios.get('https://www.googleapis.com/youtube/v3/search', {
          params: {
            part: 'snippet',
            q: searchQuery,
            type: 'video',
            key: youtubeApiKey,
            maxResults: 1
          },
          timeout: 4000
        });

        const items = searchResponse.data?.items || [];
        if (items.length > 0) {
          videoId = items[0]?.id?.videoId || null;
          if (videoId) {
            console.log(`Resolved videoId: ${videoId} via official YouTube Search API`);
          }
        }
      } catch (err) {
        console.warn('Official YouTube Search API failed, falling back to Piped search:', err);
        lastError = err;
      }
    }

    // If official API key is not set or failed, fall back to Piped search
    if (!videoId) {
      // Resolve candidate Piped instances (starting with user's settings choice, then active, then backups)
      const activePiped = await this.getActivePipedInstance();
      const candidateSearchInstances = [
        this.pipedBaseUrl,
        activePiped,
        ...BACKUP_PIPED_INSTANCES.filter(inst => inst !== this.pipedBaseUrl && inst !== activePiped)
      ];

      // Phase 1: Search Piped to resolve the videoId
      for (const instance of candidateSearchInstances) {
        try {
          console.log(`Searching Piped instance: ${instance} for "${searchQuery}"`);
          const searchResponse = await axios.get(`${instance}/search`, {
            params: {
              q: searchQuery,
              filter: 'music_songs',
            },
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
            timeout: 4000,
          });

          const items = searchResponse.data?.items || [];
          if (items.length > 0) {
            const bestMatch = items[0];
            videoId = bestMatch.url.split('v=')[1] || bestMatch.url.split('/').pop() || null;
            if (videoId) {
              console.log(`Resolved videoId: ${videoId} via ${instance}`);
              // Lock on working instance for search
              cachedPipedInstance = instance;
              break;
            }
          }
        } catch (err) {
          console.warn(`Search failed on Piped instance ${instance}:`, err);
          lastError = err;
        }
      }
    }

    if (!videoId) {
      throw lastError || new Error('Could not resolve track video ID from any provider.');
    }

    // On Web, return a special URI format containing the resolved videoId
    // This allows the web player to play it directly via the headless YouTube IFrame API!
    if (Platform.OS === 'web') {
      return `youtube://${videoId}`;
    }

    // Phase 2: Resolve the streaming URL using the videoId with multi-tier fallbacks
    return this.getAudioStreamUrl(videoId);
  }

  /**
   * Dynamically fetches healthy Piped instances from the registry
   */
  private async getActivePipedInstance(): Promise<string> {
    if (cachedPipedInstance) return cachedPipedInstance;

    try {
      console.log('Fetching active instances list from piped registry...');
      const res = await axios.get('https://instances.piped.video/instances.json', { timeout: 3500 });
      const instances = res.data;
      if (Array.isArray(instances)) {
        // Filter for HTTPS, active up status, and sorted by lowest ping (if any) or simply active Piped APIs
        const healthy = instances.filter((i: any) => i.up && i.type === 'piped' && i.api_url);
        if (healthy.length > 0) {
          cachedPipedInstance = healthy[0].api_url;
          console.log(`Dynamically resolved active Piped instance: ${cachedPipedInstance}`);
          return healthy[0].api_url;
        }
      }
    } catch (err) {
      console.warn('Piped registry resolution failed, falling back to static pool.', err);
    }

    return BACKUP_PIPED_INSTANCES[0];
  }

  /**
   * Resolves the stream URL using Piped nodes first, then Invidious as a fallback
   */
  private async getAudioStreamUrl(videoId: string): Promise<string> {
    const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const YOUTUBE_STREAM_APIS = [
      'https://api.cobalt.tools/api/json',
      'https://co.wuk.sh/api/json',
    ];

    // 1. Try direct extractor endpoints (Fast, high-quality audio)
    for (const endpoint of YOUTUBE_STREAM_APIS) {
      try {
        console.log(`Attempting stream resolution via Cobalt: ${endpoint}`);
        const res = await axios.post(
          endpoint,
          {
            url: youtubeUrl,
            downloadMode: 'audio',
            audioFormat: 'mp3',
            audioBitrate: '320',
          },
          {
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
            timeout: 6000,
          }
        );

        if (res.data?.url) {
          console.log(`Resolved stream via Cobalt: ${endpoint}`);
          return res.data.url;
        }
      } catch (err) {
        continue;
      }
    }

    // 2. Fallback: Query Piped via open CORS proxy (Web compatible)
    const activePiped = await this.getActivePipedInstance();
    const candidateStreamInstances = [
      this.pipedBaseUrl,
      activePiped,
      ...BACKUP_PIPED_INSTANCES.filter(inst => inst !== this.pipedBaseUrl && inst !== activePiped)
    ];

    const profile = usePlaylistStore.getState().audioProfile || 'clarity';

    for (const instance of candidateStreamInstances) {
      try {
        const target = `${instance}/streams/${videoId}`;
        const finalUrl = Platform.OS === 'web'
          ? `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`
          : target;

        console.log(`Attempting stream retrieval on Piped: ${finalUrl}`);
        const res = await axios.get(finalUrl, { timeout: 6000 });
        
        let streamData = res.data;
        if (Platform.OS === 'web' && typeof streamData === 'string') {
          streamData = JSON.parse(streamData);
        } else if (Platform.OS === 'web' && streamData?.contents) {
          streamData = typeof streamData.contents === 'string' ? JSON.parse(streamData.contents) : streamData.contents;
        }

        const audioStreams = streamData?.audioStreams;
        if (audioStreams && audioStreams.length > 0) {
          // Sort streams based on the chosen audio quality profile
          const getFormatScore = (stream: any) => {
            const mime = (stream.mimeType || '').toLowerCase();
            const codec = (stream.codec || '').toLowerCase();
            if (codec.includes('opus') || mime.includes('opus') || mime.includes('webm')) return 3;
            if (codec.includes('mp4a') || mime.includes('mp4a') || mime.includes('m4a') || mime.includes('mp4')) return 2;
            return 1;
          };

          audioStreams.sort((a: any, b: any) => {
            if (profile === 'saver') {
              return (a.bitrate || 0) - (b.bitrate || 0);
            } else if (profile === 'balanced') {
              return Math.abs((a.bitrate || 0) - 128000) - Math.abs((b.bitrate || 0) - 128000);
            } else {
              const scoreA = getFormatScore(a);
              const scoreB = getFormatScore(b);
              if (scoreA !== scoreB) return scoreB - scoreA;
              return (b.bitrate || 0) - (a.bitrate || 0);
            }
          });

          cachedPipedInstance = instance;
          console.log(`Resolved stream via Piped fallback: ${audioStreams[0].url}`);
          return audioStreams[0].url;
        }
      } catch (err) {
        continue;
      }
    }

    // 3. Last Resort Fallback: Invidious
    console.log('All Cobalt and Piped stream attempts failed. Trying Invidious...');
    for (const invidious of INVIDIOUS_INSTANCES) {
      try {
        const target = `${invidious}/api/v1/videos/${videoId}`;
        const finalUrl = Platform.OS === 'web'
          ? `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`
          : target;

        const res = await axios.get(finalUrl, { timeout: 6000 });
        let streamData = res.data;
        if (Platform.OS === 'web' && typeof streamData === 'string') {
          streamData = JSON.parse(streamData);
        } else if (Platform.OS === 'web' && streamData?.contents) {
          streamData = typeof streamData.contents === 'string' ? JSON.parse(streamData.contents) : streamData.contents;
        }

        const adaptiveFormats = streamData?.adaptiveFormats;
        if (adaptiveFormats) {
          const audioOnly = adaptiveFormats
            .filter((f: any) => f.type?.startsWith('audio/'))
            .sort((a: any, b: any) => {
              const brA = parseInt(a.bitrate) || 0;
              const brB = parseInt(b.bitrate) || 0;
              if (profile === 'saver') return brA - brB;
              if (profile === 'balanced') return Math.abs(brA - 128000) - Math.abs(brB - 128000);
              return brB - brA;
            });

          if (audioOnly.length > 0) {
            return audioOnly[0].url;
          }
        }
      } catch {
        continue;
      }
    }

    throw new Error('All audio streaming sources failed for videoId: ' + videoId);
  }

  /**
   * Fetches lyrics from LRCLIB using lookup (preferred) or search (fallback).
   */
  async getLyrics(
    title: string, 
    artist: string, 
    album?: string, 
    duration?: number
  ): Promise<LyricsResult> {
    try {
      // 1. Try lookup endpoint (highly precise)
      const lookupParams: any = {
        track_name: title,
        artist_name: artist,
      };
      if (album) lookupParams.album_name = album;
      if (duration) lookupParams.duration = duration;

      try {
        const lookupResponse = await axios.get(`${this.lrclibBaseUrl}/api/get`, {
          params: lookupParams,
          headers: {
            'User-Agent': 'NexMusic-App/1.0.0 (https://github.com/rohith_24/nexmusic)',
          },
          timeout: 5000,
        });

        if (lookupResponse.data) {
          return {
            syncedLyrics: lookupResponse.data.syncedLyrics || undefined,
            plainLyrics: lookupResponse.data.plainLyrics || undefined,
          };
        }
      } catch (lookupError) {
        // Safe to ignore, we will fall back to search
        console.log('LRCLIB precise lookup missed. Falling back to search query.');
      }

      // 2. Try search endpoint
      const searchResponse = await axios.get(`${this.lrclibBaseUrl}/api/search`, {
        params: { q: `${title} ${artist}` },
        headers: {
          'User-Agent': 'NexMusic-App/1.0.0 (https://github.com/rohith_24/nexmusic)',
        },
        timeout: 5000,
      });

      const results = searchResponse.data || [];
      if (results.length > 0) {
        // Pick the best match (first result)
        const match = results[0];
        return {
          syncedLyrics: match.syncedLyrics || undefined,
          plainLyrics: match.plainLyrics || undefined,
        };
      }

      return {};
    } catch (error) {
      console.error('Error fetching lyrics from LRCLIB:', error);
      return {};
    }
  }

  async downloadTrack(title: string, artist: string) {
    try {
      const url = await this.getStreamingUrl(title, artist);
      if (!url) {
        Alert.alert('Download Failed', 'Could not resolve audio link.');
        return;
      }

      if (Platform.OS === 'web') {
        try {
          const response = await fetch(url);
          const blob = await response.blob();
          const blobUrl = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = `${title} - ${artist}.mp3`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
          window.open(url, '_blank');
        }
      } else {
        await Linking.openURL(url);
      }
    } catch (e) {
      Alert.alert('Download Failed', 'An error occurred while attempting to download.');
    }
  }
}

export const apiService = new ApiService();
