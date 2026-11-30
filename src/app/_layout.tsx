import { Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import {
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ShaperMascot } from '@/components/ShaperMascot';
import { colors, fonts, typography } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';

export default function RootLayout() {
  const { initialized, welcomeSeen, initialize, setPendingAssistantPrompt } = useAppStore();
  const [splashDone, setSplashDone] = useState(false);
  const segments = useSegments();

  const [fontsLoaded] = useFonts({
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
  });

  useEffect(() => {
    void initialize();
    const timer = setTimeout(() => setSplashDone(true), 800);
    return () => clearTimeout(timer);
  }, [initialize]);

  // First launch -> Get Started pages; subsequent launches -> directly to Today.
  useEffect(() => {
    if (!initialized || !splashDone || !fontsLoaded) return;
    const inWelcome = segments[0] === 'welcome';
    if (!welcomeSeen && !inWelcome) {
      router.replace('/welcome');
    } else if (welcomeSeen && inWelcome) {
      router.replace('/(tabs)');
    }
  }, [initialized, splashDone, fontsLoaded, welcomeSeen, segments]);

  // Handle tapping a local notification (e.g., evening daily review reminder).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown> | undefined;
      if (data?.kind === 'daily_review') {
        setPendingAssistantPrompt({
          mode: 'review',
          text: "Let's do my evening daily review.",
          autoSend: true,
        });
        router.push('/(tabs)/assistant');
      } else {
        router.push('/(tabs)');
      }
    });
    return () => sub.remove();
  }, [setPendingAssistantPrompt]);

  if (!initialized || !splashDone || !fontsLoaded) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <View style={styles.splash}>
          <ShaperMascot size={96} animation="MOTIVATION" interactive={false} />
          <Text style={styles.splashTitle}>SHAPER</Text>
          <Text style={styles.splashTag}>Your daily life assistant</Text>
          <ActivityIndicator size="small" color={colors.text} style={styles.splashLoader} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  splashLogo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  splashLogoLetter: {
    fontFamily: fonts.headingBold,
    color: '#FFFFFF',
    fontSize: 28,
  },
  splashTitle: {
    ...typography.display,
    fontFamily: fonts.headingBold,
    fontSize: 28,
    color: colors.text,
    letterSpacing: 3,
  },
  splashTag: {
    ...typography.caption,
    fontFamily: fonts.bodyRegular,
    color: colors.textSecondary,
  },
  splashLoader: {
    marginTop: 18,
  },
});
