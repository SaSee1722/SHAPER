import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_META: Record<
  string,
  {
    fnKey: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }
> = {
  index: { fnKey: 'F1', label: 'TODAY', icon: 'grid-outline', activeIcon: 'grid' },
  arise: { fnKey: 'F2', label: 'ARISE', icon: 'flash-outline', activeIcon: 'flash' },
  reports: { fnKey: 'F3', label: 'REPORT', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
  assistant: { fnKey: 'F4', label: 'AI', icon: 'chatbubble-outline', activeIcon: 'chatbubble' },
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
      tabBar={(props) => <TactileKeycapBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="arise" options={{ title: 'Arise' }} />
      <Tabs.Screen name="reports" options={{ title: 'Reports' }} />
      <Tabs.Screen name="assistant" options={{ title: 'Assistant' }} />
    </Tabs>
  );
}

function TactileKeycapBar({ state, navigateToTab, insets }: TabBarProps) {
  const currentRoute = state.routes[state.index]?.name;

  // Hide the floating nav bar inside the full-screen Assistant chat view.
  if (currentRoute === 'assistant') {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(12, insets.bottom + 4) }]}
    >
      <View style={styles.chassis}>
        {/* Minimal top corner screws */}
        <View style={[styles.screw, styles.screwLeft]} />
        <View style={[styles.screw, styles.screwRight]} />

        <View style={styles.keysRow}>
          {state.routes.map((route, idx) => {
            const meta = TAB_META[route.name];
            if (!meta) return null;
            const isFocused = state.index === idx;

            const onPress = () => {
              if (Platform.OS !== 'web') {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              }
              if (!isFocused) {
                navigateToTab(route.key);
              }
            };

            return (
              <View
                key={route.key}
                style={[styles.keyWell, isFocused && styles.keyWellActive]}
              >
                <Pressable
                  onPress={onPress}
                  accessibilityRole="tab"
                  accessibilityState={isFocused ? { selected: true } : {}}
                  style={({ pressed }) => [
                    styles.keycapBase,
                    isFocused && styles.keycapBaseActive,
                    pressed && styles.keycapBasePressed,
                  ]}
                >
                  <View
                    style={[
                      styles.keycapFace,
                      isFocused && styles.keycapFaceActive,
                    ]}
                  >
                    {/* Top row: F1..F4 legend + status LED bar */}
                    <View style={styles.keyTopRow}>
                      <Text
                        style={[
                          styles.fnText,
                          isFocused && styles.fnTextActive,
                        ]}
                      >
                        {meta.fnKey}
                      </Text>
                      <View
                        style={[
                          styles.ledBar,
                          isFocused && styles.ledBarActive,
                        ]}
                      />
                    </View>

                    {/* Center icon + label */}
                    <Ionicons
                      name={isFocused ? meta.activeIcon : meta.icon}
                      size={15}
                      color={isFocused ? '#FFFFFF' : colors.text}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.keyLabel,
                        isFocused && styles.keyLabelActive,
                      ]}
                    >
                      {meta.label}
                    </Text>

                    {/* Tactile homing bar */}
                    <View
                      style={[
                        styles.homingBar,
                        isFocused && styles.homingBarActive,
                      ]}
                    />
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
  },
  chassis: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#EBECEE',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D4D6DC',
    paddingHorizontal: 8,
    paddingTop: 7,
    paddingBottom: 7,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 9,
  },
  screw: {
    position: 'absolute',
    top: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#B8BCC6',
  },
  screwLeft: { left: 6 },
  screwRight: { right: 6 },
  keysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  keyWell: {
    flex: 1,
    backgroundColor: '#D2D5DC',
    borderRadius: 12,
    padding: 2,
  },
  keyWellActive: {
    backgroundColor: '#1F1F1F',
  },
  keycapBase: {
    backgroundColor: '#C2C6CE',
    borderRadius: 10,
    paddingBottom: 3.5,
  },
  keycapBaseActive: {
    backgroundColor: '#000000',
    paddingBottom: 1.5,
    transform: [{ translateY: 1 }],
  },
  keycapBasePressed: {
    paddingBottom: 1,
    transform: [{ translateY: 1.5 }],
  },
  keycapFace: {
    backgroundColor: '#FFFFFF',
    borderRadius: 9.5,
    borderWidth: 1,
    borderColor: '#F4F5F7',
    paddingHorizontal: 6,
    paddingTop: 4,
    paddingBottom: 4,
    alignItems: 'center',
    gap: 1.5,
  },
  keycapFaceActive: {
    backgroundColor: '#0A0A0A',
    borderColor: '#2E2E2E',
  },
  keyTopRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 1,
  },
  fnText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#8E929C',
    letterSpacing: 0.3,
  },
  fnTextActive: {
    color: '#A0A0A0',
  },
  ledBar: {
    width: 9,
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: '#CBD0D8',
  },
  ledBarActive: {
    backgroundColor: '#FFFFFF',
  },
  keyLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: colors.text,
  },
  keyLabelActive: {
    color: '#FFFFFF',
  },
  homingBar: {
    width: 11,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#D5D8E0',
    marginTop: 1,
  },
  homingBarActive: {
    backgroundColor: '#FFFFFF',
  },
});
