import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NexMusicLogo } from './Logo';

export function AppHeader() {
  return (
    <View style={styles.header}>
      <NexMusicLogo size={32} showBackground={false} />
      <Text style={styles.title}>
        NEX<Text style={styles.accent}>MUSIC</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1.2,
  },
  accent: {
    color: '#8B5CF6',
  },
});
