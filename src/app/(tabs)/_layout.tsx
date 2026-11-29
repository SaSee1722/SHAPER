import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_META: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }
> = {
  index: { label: 'TODAY', icon: 'grid-outline', activeIcon: 'grid' },
  arise: { label: 'ARISE', icon: 'flash-outline', activeIcon: 'flash' },
  reports: { label: 'REPORT', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
  assistant: { label: 'AI', icon: 'chatbubble-outline', activeIcon: 'chatbubble' },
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
        {/* Corner chassis screws */}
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
                    styles.keycapOuter3D,
                    isFocused && styles.keycapOuter3DActive,
                    pressed && styles.keycapOuter3DPressed,
                  ]}
                >
                  <View
                    style={[
                      styles.keycapMidSkirt,
                      isFocused && styles.keycapMidSkirtActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.keycapFace,
                        isFocused && styles.keycapFaceActive,
                      ]}
                    >
                      {/* Top-right LED "-" slot (glows green when active) */}
                      <View style={styles.keyTopRow}>
                        <View
                          style={[
                            styles.ledDash,
                            isFocused && styles.ledDashActive,
                          ]}
                        />
                      </View>

                      {/* Center icon + label */}
                      <Ionicons
                        name={isFocused ? meta.activeIcon : meta.icon}
                        size={16}
                        color={isFocused ? '#0A0A0A' : '#2C3340'}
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

                      {/* Bottom tactile homing bar */}
                      <View
                        style={[
                          styles.homingBar,
                          isFocused && styles.homingBarActive,
                        ]}
                      />
                    </View>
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
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  chassis: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#E3E6EC',
    borderRadius: 20,
    borderWidth: 1.5,
    borderTopColor: '#F7F8FA',
    borderLeftColor: '#EFF1F5',
    borderRightColor: '#C8CDD8',
    borderBottomColor: '#B4BAC8',
    paddingHorizontal: 10,
    paddingTop: 9,
    paddingBottom: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 10,
  },
  screw: {
    position: 'absolute',
    top: 5,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#A9B0BE',
    borderWidth: 0.5,
    borderColor: '#7D8594',
  },
  screwLeft: { left: 7 },
  screwRight: { right: 7 },
  keysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // Recessed dark mechanical socket well
  keyWell: {
    flex: 1,
    backgroundColor: '#7A8291',
    borderRadius: 14,
    padding: 2.5,
    borderTopWidth: 1.5,
    borderTopColor: '#5B6270',
    borderBottomWidth: 1,
    borderBottomColor: '#F2F4F8',
  },
  keyWellActive: {
    backgroundColor: '#5B6270',
    borderTopColor: '#484E5A',
  },
  // Deepest 3D keycap bottom shadow lip
  keycapOuter3D: {
    backgroundColor: '#6E7685',
    borderRadius: 11.5,
    paddingBottom: 5.5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 4,
  },
  keycapOuter3DActive: {
    backgroundColor: '#5B6270',
    paddingBottom: 2.5,
    transform: [{ translateY: 2.5 }],
    shadowColor: '#0F172A',
    shadowOpacity: 0.14,
    shadowRadius: 3,
  },
  keycapOuter3DPressed: {
    paddingBottom: 1.5,
    transform: [{ translateY: 3.5 }],
  },
  // Sculpted 3D side skirt bevel
  keycapMidSkirt: {
    backgroundColor: '#CFD4DE',
    borderRadius: 11,
    paddingBottom: 2.5,
    paddingHorizontal: 1.5,
    paddingTop: 1,
  },
  keycapMidSkirtActive: {
    backgroundColor: '#C4CAD6',
    paddingBottom: 1.5,
  },
  // Top keycap dish face
  keycapFace: {
    backgroundColor: '#F9FAFC',
    borderRadius: 9.5,
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#E2E6EE',
    borderBottomColor: '#D5DAE4',
    paddingHorizontal: 6,
    paddingTop: 5,
    paddingBottom: 5,
    alignItems: 'center',
    gap: 2,
  },
  keycapFaceActive: {
    backgroundColor: '#FFFFFF',
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#F4F6F9',
    borderRightColor: '#D8DDE6',
    borderBottomColor: '#C8CED9',
  },
  keyTopRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingRight: 2,
    marginBottom: 1,
  },
  // Top-right "-" indicator slot (only this glows green when active)
  ledDash: {
    width: 11,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#BAC1CE',
  },
  ledDashActive: {
    backgroundColor: '#00C853',
    shadowColor: '#00E676',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 5,
    elevation: 4,
  },
  keyLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: '#2C3340',
  },
  keyLabelActive: {
    color: '#0A0A0A',
  },
  homingBar: {
    width: 12,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#CBD1DC',
    marginTop: 1,
  },
  homingBarActive: {
    backgroundColor: '#9AA2B1',
  },
});
