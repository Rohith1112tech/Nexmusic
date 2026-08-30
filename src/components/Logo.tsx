import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Polygon, Defs, RadialGradient, LinearGradient, Stop } from 'react-native-svg';

interface LogoProps {
  size?: number;
  showBackground?: boolean;
}

export const NexMusicLogo: React.FC<LogoProps> = ({ size = 64, showBackground = true }) => {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg viewBox="0 0 512 512" width={size} height={size}>
        <Defs>
          <RadialGradient id="nmBg" cx="50%" cy="35%" r="75%">
            <Stop offset="0%" stopColor="#161522" />
            <Stop offset="100%" stopColor="#08070E" />
          </RadialGradient>

          <LinearGradient id="nmGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#8B5CF6" />
            <Stop offset="45%" stopColor="#6366F1" />
            <Stop offset="100%" stopColor="#06B6D4" />
          </LinearGradient>

          <LinearGradient id="playAccent" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="100%" stopColor="#C7D2FE" />
          </LinearGradient>
        </Defs>

        {showBackground && (
          <>
            <Rect width="512" height="512" rx="128" fill="url(#nmBg)" />
            <Rect width="508" height="508" x="2" y="2" rx="126" fill="none" stroke="#232238" strokeWidth="2" />
          </>
        )}

        {/* Continuous N-M Monogram */}
        <Path
          d="M 124 372 L 124 140 L 212 305 L 256 225 L 300 305 L 388 140 L 388 372"
          fill="none"
          stroke="url(#nmGrad)"
          strokeWidth="34"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Center Play Accent */}
        <Polygon points="244,286 244,328 278,307" fill="url(#playAccent)" />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
