import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  Alert,
  Keyboard,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Settings, Trash2, Sliders, Globe, Edit2 } from 'lucide-react-native';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLyricsStore } from '../store/useLyricsStore';
import { usePlaylistStore } from '../store/usePlaylistStore';
import { useProfileStore } from '../store/useProfileStore';
import { audioService } from '../services/AudioService';

export default function SettingsScreen() {
  const resetPlayer = usePlayerStore((state) => state.resetPlayer);
  const clearLyrics = useLyricsStore((state) => state.clearLyrics);
  const { name, languages } = useProfileStore();

  const { 
    audioProfile, 
    equalizerPreset, 
    setAudioProfile, 
    setEqualizerPreset 
  } = usePlaylistStore();

  const handleResetApp = async () => {
    Alert.alert(
      'Reset Player Data',
      'Are you sure you want to stop playback and reset player state?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset', 
          style: 'destructive',
          onPress: async () => {
            await audioService.stop();
            resetPlayer();
            clearLyrics();
            Alert.alert('Reset Complete', 'Player state has been reset.');
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Settings size={30} color="#1E90FF" />
          <Text style={styles.title}>Settings</Text>
        </View>

        {/* Audio Quality Profiles & Equalizer */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Sliders size={18} color="#1E90FF" style={{ marginRight: 8 }} />
            <Text style={styles.sectionTitle}>Audio Profile & Quality</Text>
          </View>
          <Text style={styles.sectionDescription}>
            Configure the preferred streaming bitrate and resolution codec.
          </Text>

          <View style={styles.optionsContainer}>
            {(['clarity', 'balanced', 'saver'] as const).map((profile) => (
              <TouchableOpacity
                key={profile}
                style={[
                  styles.optionButton,
                  audioProfile === profile && styles.activeOptionButton,
                ]}
                onPress={() => {
                  setAudioProfile(profile);
                  Alert.alert('Profile Saved', `Audio profile changed to: ${profile.toUpperCase()}`);
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    audioProfile === profile && styles.activeOptionText,
                  ]}
                >
                  {profile === 'clarity' && 'Clarity'}
                  {profile === 'balanced' && 'Balanced'}
                  {profile === 'saver' && 'Data Saver'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Equalizer DSP Preset</Text>
          <Text style={styles.sectionDescription}>
            Select the digital spectrum profile to enhance specific frequencies.
          </Text>
          <View style={styles.gridContainer}>
            {(['flat', 'bass', 'vocal', 'treble'] as const).map((preset) => (
              <TouchableOpacity
                key={preset}
                style={[
                  styles.gridButton,
                  equalizerPreset === preset && styles.activeOptionButton,
                ]}
                onPress={() => {
                  setEqualizerPreset(preset);
                  Alert.alert('EQ Preset Saved', `Equalizer changed to: ${preset.toUpperCase()}`);
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    equalizerPreset === preset && styles.activeOptionText,
                  ]}
                >
                  {preset === 'flat' && 'FLAT (NORMAL)'}
                  {preset === 'bass' && 'BASS BOOSTER'}
                  {preset === 'vocal' && 'VOCAL BOOSTER'}
                  {preset === 'treble' && 'TREBLE BOOSTER'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>


        {/* Language Preferences */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Globe size={18} color="#1E90FF" style={{ marginRight: 8 }} />
            <Text style={styles.sectionTitle}>Language Preferences</Text>
          </View>
          <Text style={styles.sectionDescription}>
            Curated playlist recommendations on your Home hub will adapt to these choices.
          </Text>

          <View style={styles.languagesBadgeContainer}>
            {languages.map((lang) => (
              <View key={lang} style={styles.languageBadge}>
                <Text style={styles.languageBadgeText}>
                  {lang.charAt(0).toUpperCase() + lang.slice(1)}
                </Text>
              </View>
            ))}
          </View>

          <TouchableOpacity 
            style={styles.languageConfigureButton}
            onPress={() => {
              useProfileStore.setState({ hasCompletedOnboarding: false });
            }}
          >
            <Edit2 size={16} color="#FFF" style={{ marginRight: 8 }} />
            <Text style={styles.languageConfigureButtonText}>Configure Languages</Text>
          </TouchableOpacity>
        </View>

        {/* Maintenance */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Troubleshooting</Text>
          <TouchableOpacity style={styles.resetButton} onPress={handleResetApp}>
            <Trash2 size={18} color="#FF6B6B" />
            <Text style={styles.resetButtonText}>Reset Player Cache & State</Text>
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>NexMusic App • v1.0.0-alpha</Text>
          <Text style={styles.footerSubText}>by TurboNex</Text>
        </View>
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
    padding: 24,
    paddingBottom: 90, // avoid overlap with bottom tab bar
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginLeft: 12,
  },
  section: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 13,
    color: '#888888',
    marginBottom: 12,
    lineHeight: 18,
  },
  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  optionButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#2E2E2E',
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  activeOptionButton: {
    backgroundColor: 'rgba(30, 144, 255, 0.15)',
    borderColor: '#1E90FF',
    borderWidth: 1,
  },
  optionText: {
    color: '#888',
    fontSize: 13,
    fontWeight: 'bold',
  },
  activeOptionText: {
    color: '#1E90FF',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  gridButton: {
    width: '48%',
    paddingVertical: 12,
    backgroundColor: '#2E2E2E',
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 48,
    backgroundColor: '#2E2E2E',
    borderRadius: 8,
    paddingHorizontal: 16,
    color: '#FFF',
    fontSize: 14,
  },
  saveButton: {
    width: 48,
    height: 48,
    backgroundColor: '#1E90FF',
    borderRadius: 8,
    marginLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2E2E2E',
  },
  statusLabel: {
    color: '#888',
    fontSize: 14,
  },
  statusValue: {
    color: '#1E90FF',
    fontSize: 14,
    fontWeight: '600',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF6B6B',
    marginTop: 8,
  },
  resetButtonText: {
    color: '#FF6B6B',
    fontWeight: 'bold',
    fontSize: 14,
    marginLeft: 8,
  },
  footer: {
    alignItems: 'center',
    marginTop: 40,
  },
  footerText: {
    color: '#444444',
    fontSize: 13,
    fontWeight: '600',
  },
  footerSubText: {
    color: '#333333',
    fontSize: 11,
    marginTop: 2,
  },
  languagesBadgeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 12,
  },
  languageBadge: {
    backgroundColor: '#2E2E2E',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#444',
  },
  languageBadgeText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
  languageConfigureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  languageConfigureButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
