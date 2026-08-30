import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ScrollView, 
  Dimensions, 
  Platform,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { useProfileStore } from '../store/useProfileStore';

const { width } = Dimensions.get('window');

const LANGUAGES = [
  { id: 'english', label: 'English (International)', native: 'English', flag: '🌐' },
  { id: 'tamil', label: 'Tamil (தமிழ்)', native: 'தமிழ்', flag: '🇮🇳' },
  { id: 'telugu', label: 'Telugu (తెలుగు)', native: 'తెలుగు', flag: '🇮🇳' },
  { id: 'hindi', label: 'Hindi (हिंदी)', native: 'हिंदी', flag: '🇮🇳' },
  { id: 'malayalam', label: 'Malayalam (മലയാളം)', native: 'മലയാളം', flag: '🇮🇳' },
  { id: 'kannada', label: 'Kannada (ಕನ್ನಡ)', native: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { id: 'punjabi', label: 'Punjabi (ਪੰਜਾਬੀ)', native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { id: 'spanish', label: 'Spanish (Español)', native: 'Español', flag: '🇪🇸' },
  { id: 'kpop', label: 'K-Pop (한국어)', native: '한국어', flag: '🇰🇷' },
];

export default function OnboardingLanguages({ route, navigation }: any) {
  const name = route.params?.name || 'Friend';
  const saveProfile = useProfileStore((state) => state.saveProfile);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleSelectPill = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleStartListening = async () => {
    if (selectedIds.length === 0) {
      Alert.alert('Selection Required', 'Please select at least 1 language to start listening.');
      return;
    }
    
    // Convert IDs to capitalize labels
    const languagesSelected = selectedIds.map(id => {
      const match = LANGUAGES.find(l => l.id === id);
      return match ? match.id : id;
    });

    await saveProfile(name, languagesSelected);
    // Zustand hasCompletedOnboarding state change will automatically trigger RootNavigator to mount MainTabs
  };

  const isAnySelected = selectedIds.length > 0;
  const isLargeScreen = width > 600;

  return (
    <SafeAreaView style={styles.container}>
      {/* Background aurora glows */}
      <View style={styles.glow1} />
      <View style={styles.glow2} />

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Nice to meet you, {name}! 👋</Text>
          <Text style={styles.subtitle}>Choose the languages you listen to (Select 1 or more)</Text>
        </View>

        {/* Responsive Grid */}
        <View style={[styles.grid, isLargeScreen ? styles.gridLarge : styles.gridMobile]}>
          {LANGUAGES.map((lang) => {
            const isSelected = selectedIds.includes(lang.id);
            return (
              <TouchableOpacity
                key={lang.id}
                style={[
                  styles.pill,
                  isLargeScreen ? styles.pillLarge : styles.pillMobile,
                  isSelected && styles.pillSelected
                ]}
                onPress={() => handleSelectPill(lang.id)}
                activeOpacity={0.7}
              >
                <View style={styles.pillContent}>
                  <Text style={styles.flag}>{lang.flag}</Text>
                  <View style={styles.pillTextContainer}>
                    <Text style={styles.label}>{lang.native}</Text>
                    <Text style={styles.subLabel}>{lang.label.split(' ')[0]}</Text>
                  </View>
                </View>
                
                {isSelected && (
                  <View style={styles.badge}>
                    <Check size={12} color="#FFFFFF" strokeWidth={3} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Floating Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            isAnySelected ? styles.actionButtonActive : styles.actionButtonDisabled
          ]}
          onPress={handleStartListening}
          disabled={!isAnySelected}
          activeOpacity={0.8}
        >
          <Text style={styles.actionButtonText}>
            {isAnySelected 
              ? `Start Listening (${selectedIds.length} Selected)` 
              : 'Select 1 or More Languages'
            }
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  scrollContainer: {
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 120, // leave space for bottom bar
  },
  header: {
    marginBottom: 32,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#A1A1AA',
    lineHeight: 22,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'flex-start',
  },
  gridMobile: {
    width: '100%',
  },
  gridLarge: {
    maxWidth: 800,
    alignSelf: 'center',
  },
  pill: {
    backgroundColor: '#141419',
    borderColor: '#232238',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
  },
  pillMobile: {
    width: '47%', // 2 columns
    flexGrow: 1,
  },
  pillLarge: {
    width: '30%', // 3 columns
    flexGrow: 1,
  },
  pillSelected: {
    borderColor: '#8B5CF6',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  pillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flag: {
    fontSize: 24,
    marginRight: 12,
  },
  pillTextContainer: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  subLabel: {
    fontSize: 12,
    color: '#A1A1AA',
    marginTop: 2,
  },
  badge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: -6,
    right: -6,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#09090B',
    borderTopWidth: 1,
    borderTopColor: '#1C1C24',
    paddingHorizontal: 24,
    paddingVertical: 18,
    alignItems: 'center',
  },
  actionButton: {
    borderRadius: 12,
    paddingVertical: 15,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonActive: {
    backgroundColor: '#8B5CF6',
  },
  actionButtonDisabled: {
    backgroundColor: '#1E1C26',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  glow1: {
    position: 'absolute',
    top: -150,
    left: -150,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(139, 92, 246, 0.06)',
    ...Platform.select({
      web: {
        filter: 'blur(85px)',
      }
    })
  },
  glow2: {
    position: 'absolute',
    bottom: -150,
    right: -150,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(6, 182, 212, 0.06)',
    ...Platform.select({
      web: {
        filter: 'blur(85px)',
      }
    })
  }
});
