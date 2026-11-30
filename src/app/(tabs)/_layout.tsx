import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_META: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }
> = {
  index: { label: 'Today', icon: 'grid-outline', activeIcon: 'grid' },
  arise: { label: 'Arise', icon: 'flash-outline', activeIcon: 'flash' },
  reports: { label: 'Reports', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
  assistant: { label: 'Assistant', icon: 'chatbubble-outline', activeIcon: 'chatbubble' },
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
      tabBar={(props) => <FooterTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="arise" options={{ title: 'Arise' }} />
      <Tabs.Screen name="reports" options={{ title: 'Reports' }} />
      <Tabs.Screen name="assistant" options={{ title: 'Assistant' }} />
    </Tabs>
  );
}

function FooterTabBar({ state, navigateToTab, insets }: TabBarProps) {
  const currentRoute = state.routes[state.index]?.name;

  // Hide the footer nav bar inside the full-screen Assistant chat view.
  if (currentRoute === 'assistant') {
    return null;
  }

  return (
    <View
      style={[
        styles.footerContainer,
        { paddingBottom: Math.max(8, insets.bottom) },
      ]}
    >
      <View style={styles.tabRow}>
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
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              style={({ pressed }) => [
                styles.tabItem,
                pressed && styles.tabItemPressed,
              ]}
            >
              <View
                style={[
                  styles.activeTopIndicator,
                  isFocused && styles.activeTopIndicatorVisible,
                ]}
              />
              <Ionicons
                name={isFocused ? meta.activeIcon : meta.icon}
                size={21}
                color={isFocused ? colors.text : colors.textTertiary}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  isFocused && styles.tabLabelActive,
                ]}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footerContainer: {
    width: '100%',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  tabItemPressed: {
    opacity: 0.65,
  },
  activeTopIndicator: {
    position: 'absolute',
    top: -6,
    width: 24,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  activeTopIndicatorVisible: {
    backgroundColor: colors.text,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    fontWeight: '700',
    color: colors.text,
  },
});
