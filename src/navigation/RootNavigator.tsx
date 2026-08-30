import React, { useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Home, Search, Settings, Music, ListMusic } from 'lucide-react-native';

import { BlurView } from 'expo-blur';
import { StyleSheet, View, ActivityIndicator, Text } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import PlaylistScreen from '../screens/PlaylistScreen';
import PlayerScreen from '../screens/PlayerScreen';
import SettingsScreen from '../screens/SettingsScreen';
import OnboardingSplash from '../screens/OnboardingSplash';
import OnboardingLanguages from '../screens/OnboardingLanguages';
import { useProfileStore } from '../store/useProfileStore';
import MiniPlayer from '../components/MiniPlayer';
import { usePlayerStore } from '../store/usePlayerStore';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function BottomTabNavigator({ navigation }: any) {
  const { currentTrack } = usePlayerStore();

  return (
    <View style={{ flex: 1, backgroundColor: '#09090B' }}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            borderTopWidth: 0,
            elevation: 0,
            height: 65,
            paddingBottom: 10,
            paddingTop: 10,
            backgroundColor: 'transparent',
          },
          tabBarBackground: () => (
            <BlurView tint="dark" intensity={70} style={StyleSheet.absoluteFill} />
          ),
          tabBarActiveTintColor: '#1E90FF',
          tabBarInactiveTintColor: '#888888',
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeScreen}
          options={{
            tabBarLabel: 'Home',
            tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="SearchTab"
          component={SearchScreen}
          options={{
            tabBarLabel: 'Search',
            tabBarIcon: ({ color, size }) => <Search size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="PlaylistTab"
          component={PlaylistScreen}
          options={{
            tabBarLabel: 'Playlists',
            tabBarIcon: ({ color, size }) => <ListMusic size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="SettingsTab"
          component={SettingsScreen}
          options={{
            tabBarLabel: 'Settings',
            tabBarIcon: ({ color, size }) => <Settings size={size} color={color} />,
          }}
        />
      </Tab.Navigator>
      {currentTrack && (
        <MiniPlayer navigation={navigation} />
      )}
    </View>
  );
}

export default function RootNavigator() {
  const { hasCompletedOnboarding, isProfileLoaded, loadProfile } = useProfileStore();

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (!isProfileLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: '#09090B', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#8B5CF6" />
        <Text style={{ color: '#A1A1AA', marginTop: 16, fontSize: 14 }}>Initializing NexMusic...</Text>
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!hasCompletedOnboarding ? (
        <>
          <Stack.Screen name="OnboardingSplash" component={OnboardingSplash} />
          <Stack.Screen name="OnboardingLanguages" component={OnboardingLanguages} />
        </>
      ) : (
        <>
          <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
          <Stack.Screen 
            name="Player" 
            component={PlayerScreen} 
            options={{ 
              presentation: 'modal',
              animation: 'slide_from_bottom'
            }} 
          />
        </>
      )}
    </Stack.Navigator>
  );
}
