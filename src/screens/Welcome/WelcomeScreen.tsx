import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';

interface WelcomePage {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  eyebrow: string;
  title: string;
  body: string;
  highlights: { icon: keyof typeof Ionicons.glyphMap; label: string }[];
}

const PAGES: WelcomePage[] = [
  {
    id: 'companion',
    icon: 'compass-outline',
    eyebrow: 'WELCOME TO SHAPER',
    title: 'Shape your day around your life',
    body: 'An intelligent personal companion that adapts to your energy, health, learning goals, and real schedule—without rigid checklists.',
    highlights: [
      { icon: 'shield-checkmark-outline', label: 'Private & local on your device' },
      { icon: 'sparkles-outline', label: 'Adaptive AI planning when you want it' },
    ],
  },
  {
    id: 'spaces',
    icon: 'layers-outline',
    eyebrow: 'THREE FOCUSED SPACES',
    title: 'Everything you need, nothing extra',
    body: 'Move calmly between three clean screens designed to keep your routine clear and measurable.',
    highlights: [
      { icon: 'today-outline', label: 'Today — daily timeline, tasks & quick logs' },
      { icon: 'bar-chart-outline', label: 'Reports — health, study, work & habits' },
      { icon: 'chatbubble-outline', label: 'Assistant — plan, reschedule & review' },
    ],
  },
  {
    id: 'start',
    icon: 'calendar-outline',
    eyebrow: 'READY WHEN YOU ARE',
    title: 'Explore first, personalize anytime',
    body: 'Enter the app with a clean slate right away. Whenever you are ready, start your personalized setup chat from Today or the AI Assistant.',
    highlights: [
      { icon: 'add-circle-outline', label: 'Add activities manually at any time' },
      { icon: 'chatbubbles-outline', label: 'Or let SHAPER build your schedule via chat' },
    ],
  },
];

export function WelcomeScreen() {
  const { completeWelcome } = useAppStore();
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const listRef = useRef<FlatList<WelcomePage>>(null);
  const width = Dimensions.get('window').width;

  const isLast = index === PAGES.length - 1;

  const finishWelcome = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await completeWelcome();
      router.replace('/(tabs)');
    } finally {
      setBusy(false);
    }
  };

  const handleNext = () => {
    if (isLast) {
      void finishWelcome();
    } else {
      const next = index + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setIndex(next);
    }
  };

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next >= 0 && next < PAGES.length) setIndex(next);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Text style={styles.brand}>SHAPER</Text>
        {!isLast ? (
          <Pressable onPress={finishWelcome} hitSlop={10} disabled={busy}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        ) : (
          <View style={{ width: 32 }} />
        )}
      </View>

      <FlatList
        ref={listRef}
        data={PAGES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        renderItem={({ item }) => (
          <View style={[styles.page, { width }]}>
            <View style={styles.iconCircle}>
              <Ionicons name={item.icon} size={32} color={colors.accent} />
            </View>
            <Text style={styles.eyebrow}>{item.eyebrow}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>

            <View style={styles.highlights}>
              {item.highlights.map((h) => (
                <View key={h.label} style={styles.highlightRow}>
                  <View style={styles.highlightIcon}>
                    <Ionicons name={h.icon} size={16} color={colors.accent} />
                  </View>
                  <Text style={styles.highlightText}>{h.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {PAGES.map((p, i) => (
            <View key={p.id} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>

        <Pressable
          onPress={handleNext}
          disabled={busy}
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
        >
          <Text style={styles.primaryBtnText}>{isLast ? 'Get Started' : 'Continue'}</Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  brand: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 2,
    color: colors.text,
  },
  skip: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  page: {
    flex: 1,
    paddingHorizontal: spacing.xxl,
    justifyContent: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  eyebrow: {
    ...typography.micro,
    color: colors.accent,
    letterSpacing: 1.1,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.display,
    fontSize: 30,
    lineHeight: 36,
    color: colors.text,
    marginBottom: spacing.md,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 23,
    marginBottom: spacing.xl,
  },
  highlights: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  highlightIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  footer: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.accent,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingVertical: 15,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  pressed: { opacity: 0.85 },
});
