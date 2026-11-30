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
import { ShaperMascot } from '@/components/ShaperMascot';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';

interface WelcomePage {
  id: string;
  step: string;
  title: string;
  body: string;
  points: { icon: keyof typeof Ionicons.glyphMap; text: string }[];
}

const PAGES: WelcomePage[] = [
  {
    id: 'plan',
    step: '01 / 03',
    title: 'Plan your day without the stress',
    body: 'SHAPER learns your daily routine, sleep, study, and work hours to build a realistic schedule that actually fits your life.',
    points: [
      { icon: 'checkmark-circle-outline', text: 'Clear daily timeline for health, study, work, and habits' },
      { icon: 'lock-closed-outline', text: 'No sign-up needed — your data stays private on your phone' },
    ],
  },
  {
    id: 'track',
    step: '02 / 03',
    title: 'See your real progress clearly',
    body: 'Track your daily completion, sleep, water, study sessions, and habits in one clean place based on what you actually do.',
    points: [
      { icon: 'bar-chart-outline', text: 'Simple charts for health, education, work, and habits' },
      { icon: 'trending-up-outline', text: 'Spot your best hours and areas that need attention' },
    ],
  },
  {
    id: 'talk',
    step: '03 / 03',
    title: 'Just talk to update your schedule',
    body: 'Missed a task or running late? Tell your AI assistant by text or voice and it will find a better time for you.',
    points: [
      { icon: 'chatbubble-ellipses-outline', text: 'Set up or change your schedule anytime through normal chat' },
      { icon: 'mic-outline', text: 'Speak naturally with live voice transcription' },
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
      {/* Top Brand Header */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <ShaperMascot size={42} wave={index === 0} isHappy />
          <Text style={styles.brand}>SHAPER</Text>
        </View>
        {!isLast ? (
          <Pressable onPress={finishWelcome} hitSlop={10} disabled={busy} style={styles.skipPill}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        ) : (
          <View style={{ width: 48 }} />
        )}
      </View>

      {/* Slides */}
      <FlatList
        ref={listRef}
        data={PAGES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        renderItem={({ item, index: slideIndex }) => (
          <View style={[styles.page, { width }]}>
            <View style={styles.stepPill}>
              <Text style={styles.stepText}>{item.step}</Text>
            </View>

            {/* Monochrome Preview Graphic Card */}
            <SlidePreview slideIndex={slideIndex} />

            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>

            <View style={styles.pointsCard}>
              {item.points.map((p) => (
                <View key={p.text} style={styles.pointRow}>
                  <View style={styles.pointIcon}>
                    <Ionicons name={p.icon} size={16} color={colors.text} />
                  </View>
                  <Text style={styles.pointText}>{p.text}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      />

      {/* Footer Controls */}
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

function SlidePreview({ slideIndex }: { slideIndex: number }) {
  if (slideIndex === 0) {
    return (
      <View style={styles.previewCard}>
        <View style={styles.previewHeader}>
          <View style={styles.previewHeroRow}>
            <ShaperMascot size={46} animation="MOTIVATION" interactive={false} />
            <View>
              <Text style={styles.previewLabel}>Today&apos;s Plan</Text>
              <Text style={styles.previewMeta}>Guided by your AI companion</Text>
            </View>
          </View>
          <View style={styles.previewBadgeDark}>
            <Text style={styles.previewBadgeDarkText}>75% Done</Text>
          </View>
        </View>
        <View style={styles.previewTaskRow}>
          <View style={styles.previewCheckFilled}>
            <Ionicons name="checkmark" size={11} color="#FFFFFF" />
          </View>
          <Text style={styles.previewTaskDone}>Morning workout · 7:00 AM</Text>
        </View>
        <View style={styles.previewTaskRow}>
          <View style={styles.previewCheckEmpty} />
          <Text style={styles.previewTaskActive}>Python study session · 6:30 PM</Text>
        </View>
      </View>
    );
  }

  if (slideIndex === 1) {
    return (
      <View style={styles.previewCard}>
        <View style={styles.previewHeader}>
          <View style={styles.previewHeroRow}>
            <ShaperMascot size={46} animation="CELEBRATE" interactive={false} />
            <View>
              <Text style={styles.previewLabel}>Weekly Summary</Text>
              <Text style={styles.previewMeta}>Last 7 days</Text>
            </View>
          </View>
        </View>
        <View style={styles.previewMetricRow}>
          <View style={styles.previewMetricBox}>
            <Text style={styles.previewMetricVal}>84%</Text>
            <Text style={styles.previewMetricLbl}>Completed</Text>
          </View>
          <View style={styles.previewMetricBox}>
            <Text style={styles.previewMetricVal}>7.6h</Text>
            <Text style={styles.previewMetricLbl}>Avg Sleep</Text>
          </View>
          <View style={styles.previewMetricBox}>
            <Text style={styles.previewMetricVal}>5.5h</Text>
            <Text style={styles.previewMetricLbl}>Study Time</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.previewCard}>
      <View style={styles.previewChatUser}>
        <Text style={styles.previewChatUserText}>I missed my Python lesson today.</Text>
      </View>
      <View style={styles.previewChatAiRow}>
        <ShaperMascot size={42} animation="GREETING" interactive={false} />
        <View style={[styles.previewChatAi, { flex: 1 }]}>
          <Text style={styles.previewChatAiText}>
            No problem. You have 45 minutes free tomorrow at 6:00 PM — want me to move it there?
          </Text>
        </View>
      </View>
    </View>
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
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '800',
  },
  brand: {
    fontSize: 16,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '800',
    letterSpacing: 1.5,
    color: colors.text,
  },
  skipPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  skip: {
    fontSize: 13,
    color: colors.text,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
  },
  page: {
    flex: 1,
    paddingHorizontal: spacing.xxl,
    justifyContent: 'center',
  },
  stepPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  stepText: {
    ...typography.micro,
    color: colors.text,
  },
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm + 2,
    marginBottom: spacing.xl,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  previewHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  previewChatAiRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  previewLabel: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
  },
  previewMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  previewBadgeDark: {
    backgroundColor: colors.text,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  previewBadgeDarkText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
  },
  previewTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  previewCheckFilled: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCheckEmpty: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.8,
    borderColor: colors.text,
  },
  previewTaskDone: {
    fontSize: 13,
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  previewTaskActive: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
  },
  previewMetricRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  previewMetricBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm + 2,
  },
  previewMetricVal: {
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
  },
  previewMetricLbl: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  previewChatUser: {
    alignSelf: 'flex-end',
    backgroundColor: colors.text,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  previewChatUserText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500',
  },
  previewChatAi: {
    alignSelf: 'flex-start',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  previewChatAiText: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
  },
  title: {
    ...typography.display,
    fontSize: 28,
    lineHeight: 34,
    color: colors.text,
    marginBottom: spacing.sm + 2,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  pointsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: spacing.md,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pointIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointText: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500',
    color: colors.text,
    lineHeight: 19,
  },
  footer: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.sm,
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
    width: 26,
    backgroundColor: colors.text,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.text,
    borderRadius: radius.lg,
    paddingVertical: 15,
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: '#FFFFFF',
  },
  pressed: { opacity: 0.85 },
});
