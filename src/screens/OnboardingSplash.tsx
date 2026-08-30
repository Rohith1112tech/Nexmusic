import React, { useEffect, useRef, useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  Animated, 
  Dimensions, 
  Platform,
  KeyboardAvoidingView,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import { NexMusicLogo } from '../components/Logo';

const { width, height } = Dimensions.get('window');

export default function OnboardingSplash({ navigation }: any) {
  const [name, setName] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  // Animation values
  const logoScale = useRef(new Animated.Value(0.7)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(20)).current;

  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslateY = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    // Stage 1: Logo scale & bounce (0ms - 800ms)
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 15,
        friction: 4,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      })
    ]).start();

    // Stage 2: Typography fade in from bottom (800ms - 1400ms)
    Animated.parallel([
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 600,
        delay: 800,
        useNativeDriver: true,
      }),
      Animated.timing(textTranslateY, {
        toValue: 0,
        duration: 600,
        delay: 800,
        useNativeDriver: true,
      })
    ]).start();

    // Stage 3: Slide up input card (1400ms+)
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 600,
        delay: 1400,
        useNativeDriver: true,
      }),
      Animated.timing(cardTranslateY, {
        toValue: 0,
        duration: 600,
        delay: 1400,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const handleContinue = () => {
    if (name.trim().length >= 2) {
      navigation.navigate('OnboardingLanguages', { name: name.trim() });
    }
  };

  const isNameValid = name.trim().length >= 2;

  return (
    <SafeAreaView style={styles.container}>
      {/* Aurora Ambient Glow Background */}
      <View style={styles.glow1} />
      <View style={styles.glow2} />

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header section (Logo & Brand Title) */}
          <View style={styles.logoSection}>
            <Animated.View style={{ transform: [{ scale: logoScale }], opacity: logoOpacity }}>
              <NexMusicLogo size={120} showBackground={true} />
            </Animated.View>

            <Animated.View style={[
              styles.textContainer,
              { opacity: textOpacity, transform: [{ translateY: textTranslateY }] }
            ]}>
              <Text style={styles.title}>NEX<Text style={styles.accentText}>MUSIC</Text></Text>
              <Text style={styles.subtitle}>Your Sound, Unbounded.</Text>
            </Animated.View>
          </View>

          {/* Form Card (Stage 3 Slide-in) */}
          <Animated.View style={[
            styles.card,
            { opacity: cardOpacity, transform: [{ translateY: cardTranslateY }] }
          ]}>
            <Text style={styles.cardHeader}>What should we call you?</Text>
            
            <TextInput
              style={[
                styles.input,
                isFocused && styles.inputFocused
              ]}
              placeholder="Enter your name"
              placeholderTextColor="#555"
              value={name}
              onChangeText={setName}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              autoCorrect={false}
              maxLength={20}
              returnKeyType="done"
              onSubmitEditing={handleContinue}
            />

            <TouchableOpacity 
              style={[
                styles.button,
                isNameValid ? styles.buttonActive : styles.buttonDisabled
              ]}
              onPress={handleContinue}
              disabled={!isNameValid}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Continue</Text>
              <ArrowRight size={18} color={isNameValid ? '#FFFFFF' : '#666'} style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  accentText: {
    color: '#8B5CF6',
  },
  subtitle: {
    fontSize: 15,
    color: '#A1A1AA',
    marginTop: 8,
    fontWeight: '500',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#141419',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#232238',
  },
  cardHeader: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#09090B',
    borderColor: '#232238',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 20,
    ...Platform.select({
      web: {
        outlineStyle: 'none' as any,
      }
    })
  },
  inputFocused: {
    borderColor: '#8B5CF6',
    ...Platform.select({
      web: {
        boxShadow: '0px 0px 8px rgba(139, 92, 246, 0.4)' as any,
      }
    })
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 14,
    width: '100%',
  },
  buttonActive: {
    backgroundColor: '#8B5CF6',
  },
  buttonDisabled: {
    backgroundColor: '#1E1C26',
  },
  buttonText: {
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
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    ...Platform.select({
      web: {
        filter: 'blur(80px)',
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
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    ...Platform.select({
      web: {
        filter: 'blur(80px)',
      }
    })
  }
});
