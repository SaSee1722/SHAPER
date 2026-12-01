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
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { colors, fonts, radius, spacing } from '@/constants/theme';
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
    const timer = setTimeout(() => setSplashDone(true), 950);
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
        <SplashScreenView />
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

function SplashScreenView() {
  const [anim] = useState(() => ({
    opacity: new Animated.Value(0),
    scale: new Animated.Value(0.86),
    translateY: new Animated.Value(12),
    progress: new Animated.Value(0),
    ringPulse: new Animated.Value(0.92),
  }));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(anim.opacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(anim.scale, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(anim.translateY, {
        toValue: 0,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(anim.ringPulse, {
        toValue: 1.06,
        duration: 900,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(anim.progress, {
        toValue: 1,
        duration: 880,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [anim]);

  const progressWidth = anim.progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['10%', '100%'],
  });

  return (
    <View style={styles.splash}>
      {/* Subtle architectural concentric background halo */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.splashHaloWrap,
          {
            opacity: anim.opacity,
            transform: [{ scale: anim.ringPulse }],
          },
        ]}
      >
        <Svg width={240} height={240} viewBox="0 0 240 240">
          <Circle cx="120" cy="120" r="64" stroke="#E5E7EB" strokeWidth="1" fill="none" />
          <Circle cx="120" cy="120" r="90" stroke="#ECEEF2" strokeWidth="1" fill="none" strokeDasharray="4 6" />
          <Circle cx="120" cy="120" r="114" stroke="#F1F3F6" strokeWidth="1" fill="none" />
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.splashCenter,
          {
            opacity: anim.opacity,
            transform: [{ scale: anim.scale }, { translateY: anim.translateY }],
          },
        ]}
      >
        <View style={styles.splashLogo}>
          <View style={styles.splashLedDot} />
          <Text style={styles.splashLogoLetter}>S</Text>
        </View>

        <Text style={styles.splashTitle}>SHAPER</Text>
        <Text style={styles.splashTag}>Design your daily momentum</Text>

        <View style={styles.splashTrack}>
          <Animated.View style={[styles.splashFill, { width: progressWidth }]} />
        </View>
      </Animated.View>

      <View style={styles.splashFooterPill}>
        <View style={styles.splashFooterDot} />
        <Text style={styles.splashFooterText}>PRIVATE · ON-DEVICE LIFE ENGINE</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashHaloWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: '#0A0A0A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
  },
  splashLedDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#00C853',
  },
  splashLogoLetter: {
    fontFamily: fonts.headingBold,
    color: '#FFFFFF',
    fontSize: 32,
  },
  splashTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 28,
    color: '#0A0A0A',
    letterSpacing: 5,
  },
  splashTag: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13.5,
    color: colors.textSecondary,
    marginTop: 6,
  },
  splashTrack: {
    width: 112,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
    marginTop: 26,
  },
  splashFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#0A0A0A',
  },
  splashFooterPill: {
    position: 'absolute',
    bottom: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  splashFooterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00C853',
  },
  splashFooterText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.textSecondary,
  },
});
