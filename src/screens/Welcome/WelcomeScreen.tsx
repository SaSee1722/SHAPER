import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';

interface WelcomePage {
  id: string;
  step: string;
  tag: string;
  title: string;
  body: string;
  points: { icon: keyof typeof Ionicons.glyphMap; text: string }[];
}

const PAGES: WelcomePage[] = [
  {
    id: 'plan',
    step: '01',
    tag: 'DAILY ARCHITECTURE',
    title: 'Plan your day without the stress',
    body: 'SHAPER learns your daily routine, sleep, study, and work hours to build a realistic schedule that actually fits your life.',
    points: [
      { icon: 'checkmark-circle-outline', text: 'Clear daily timeline for health, study, work, and habits' },
      { icon: 'lock-closed-outline', text: 'No sign-up needed — your data stays private on your phone' },
    ],
  },
  {
    id: 'track',
    step: '02',
    tag: 'REAL TELEMETRY',
    title: 'See your real progress clearly',
    body: 'Track your daily completion, sleep, water, study sessions, and habits in one clean place based on what you actually do.',
    points: [
      { icon: 'bar-chart-outline', text: 'Simple charts for health, education, work, and habits' },
      { icon: 'trending-up-outline', text: 'Spot your best hours and areas that need attention' },
    ],
  },
  {
    id: 'talk',
    step: '03',
    tag: 'ADAPTIVE ASSISTANT',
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
  const [scrollX] = useState(() => new Animated.Value(0));
  const { width } = useWindowDimensions();

  const isLast = index === PAGES.length - 1;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const finishWelcome = async () => {
    if (busy) return;
    triggerHaptic();
    setBusy(true);
    try {
      await completeWelcome();
      router.replace('/(tabs)');
    } finally {
      setBusy(false);
    }
  };

  const handleNext = () => {
    triggerHaptic();
    if (isLast) {
      void finishWelcome();
    } else {
      const next = index + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setIndex(next);
    }
  };

  const handleBack = () => {
    if (index <= 0) return;
    triggerHaptic();
    const prev = index - 1;
    listRef.current?.scrollToIndex({ index: prev, animated: true });
    setIndex(prev);
  };

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    if (next >= 0 && next < PAGES.length) setIndex(next);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Top Brand Header + Segmented Step Progress */}
      <View style={styles.headerWrap}>
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.logoMark}>
              <View style={styles.logoLedDot} />
              <Text style={styles.logoLetter}>S</Text>
            </View>
            <View>
              <Text style={styles.brand}>SHAPER</Text>
            </View>
          </View>

          {!isLast ? (
            <Pressable
              onPress={finishWelcome}
              hitSlop={10}
              disabled={busy}
              style={({ pressed }) => [styles.skipPill, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.skip}>Skip</Text>
              <Ionicons name="chevron-forward" size={13} color={colors.textSecondary} />
            </Pressable>
          ) : (
            <View style={styles.readyBadge}>
              <View style={styles.readyDot} />
              <Text style={styles.readyText}>READY</Text>
            </View>
          )}
        </View>

        {/* Segmented Progress Rail */}
        <View style={styles.progressRail}>
          {PAGES.map((p, i) => (
            <View
              key={p.id}
              style={[
                styles.progressSegment,
                i <= index && styles.progressSegmentFilled,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Paged Onboarding Slides */}
      <Animated.FlatList
        ref={listRef}
        data={PAGES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        renderItem={({ item, index: slideIndex }) => {
          const inputRange = [
            (slideIndex - 1) * width,
            slideIndex * width,
            (slideIndex + 1) * width,
          ];
          const cardScale = scrollX.interpolate({
            inputRange,
            outputRange: [0.94, 1, 0.94],
            extrapolate: 'clamp',
          });
          const cardTranslateY = scrollX.interpolate({
            inputRange,
            outputRange: [12, 0, 12],
            extrapolate: 'clamp',
          });

          return (
            <View style={[styles.page, { width }]}>
              {/* Interactive Modern Preview Showcase */}
              <Animated.View
                style={[
                  styles.showcaseContainer,
                  { transform: [{ scale: cardScale }, { translateY: cardTranslateY }] },
                ]}
              >
                <SlidePreview slideIndex={slideIndex} />
              </Animated.View>

              {/* Editorial Copy Block */}
              <View style={styles.copyBlock}>
                <View style={styles.tagRow}>
                  <Text style={styles.stepIndex}>{item.step}</Text>
                  <View style={styles.tagDivider} />
                  <Text style={styles.tagText}>{item.tag}</Text>
                </View>

                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.body}>{item.body}</Text>
              </View>

              {/* Feature Highlights */}
              <View style={styles.pointsCard}>
                {item.points.map((p, pIdx) => (
                  <View
                    key={p.text}
                    style={[
                      styles.pointRow,
                      pIdx < item.points.length - 1 && styles.pointRowBorder,
                    ]}
                  >
                    <View style={styles.pointIcon}>
                      <Ionicons name={p.icon} size={16} color="#0A0A0A" />
                    </View>
                    <Text style={styles.pointText}>{p.text}</Text>
                  </View>
                ))}
              </View>
            </View>
          );
        }}
      />

      {/* Footer Navigation & Kinetic Dots */}
      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {PAGES.map((p, i) => {
            const dotWidth = scrollX.interpolate({
              inputRange: [(i - 1) * width, i * width, (i + 1) * width],
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });
            const dotBg = i === index ? '#0A0A0A' : '#D1D5DB';
            return (
              <Animated.View
                key={p.id}
                style={[styles.dot, { width: dotWidth, backgroundColor: dotBg }]}
              />
            );
          })}
        </View>

        <View style={styles.ctaRow}>
          {index > 0 ? (
            <Pressable
              onPress={handleBack}
              style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
              accessibilityLabel="Previous page"
            >
              <Ionicons name="arrow-back" size={18} color="#0A0A0A" />
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleNext}
            disabled={busy}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryBtnText}>
              {busy ? 'Opening SHAPER…' : isLast ? 'Get Started' : 'Continue'}
            </Text>
            <View style={styles.ctaArrowBadge}>
              <Ionicons
                name={isLast ? 'checkmark' : 'arrow-forward'}
                size={15}
                color="#0A0A0A"
              />
            </View>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function SlidePreview({ slideIndex }: { slideIndex: number }) {
  const [pulseAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  if (slideIndex === 0) {
    const glowScale = pulseAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.95, 1.05],
    });
    return (
      <View style={styles.stackWrap}>
        {/* Back depth card */}
        <View style={styles.backCardLayer} />

        {/* Foreground Timeline Stream Card */}
        <View style={styles.previewCardLight}>
          <View style={styles.previewTopRow}>
            <View>
              <Text style={styles.previewEyebrow}>TODAY · LIVE FLOW</Text>
              <Text style={styles.previewTitle}>Daily Timeline</Text>
            </View>
            <View style={styles.greenStatusChip}>
              <View style={styles.greenPulseDot} />
              <Text style={styles.greenStatusText}>75% Done</Text>
            </View>
          </View>

          <View style={styles.miniStreamList}>
            {/* Row 1: Completed emerald capsule */}
            <View style={styles.miniStreamRow}>
              <View style={styles.miniSpineCol}>
                <View style={styles.miniCapsuleDone}>
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                </View>
                <View style={styles.miniConnectorLine} />
              </View>
              <View style={styles.miniRowBody}>
                <Text style={styles.miniMetaDone}>Completed · 07:00–07:45</Text>
                <Text style={styles.miniTaskTitleDone}>Morning workout & hydration</Text>
              </View>
            </View>

            {/* Row 2: Active liquid-fill capsule */}
            <View style={styles.miniStreamRow}>
              <View style={styles.miniSpineCol}>
                <Animated.View
                  style={[styles.miniCapsuleActive, { transform: [{ scale: glowScale }] }]}
                >
                  <Ionicons name="book-outline" size={13} color="#FFFFFF" />
                </Animated.View>
              </View>
              <View style={[styles.miniRowBody, { paddingBottom: 0 }]}>
                <Text style={styles.miniMetaActive}>18:30–19:15 · Active now</Text>
                <Text style={styles.miniTaskTitle}>Deep study session</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (slideIndex === 1) {
    return (
      <View style={styles.stackWrap}>
        <View style={[styles.backCardLayer, { backgroundColor: '#D1D5DB' }]} />
        <View style={styles.previewCardDark}>
          <View style={styles.previewTopRow}>
            <View>
              <Text style={styles.previewEyebrowDark}>CONSISTENCY ENGINE</Text>
              <Text style={styles.previewTitleDark}>Weekly Telemetry</Text>
            </View>
            <View style={styles.darkRingWrap}>
              <Svg width={44} height={44} viewBox="0 0 44 44">
                <Circle cx="22" cy="22" r="18" stroke="#262626" strokeWidth="4" fill="none" />
                <Circle
                  cx="22"
                  cy="22"
                  r="18"
                  stroke="#00C853"
                  strokeWidth="4"
                  fill="none"
                  strokeDasharray="113 113"
                  strokeDashoffset="18"
                  strokeLinecap="round"
                  transform="rotate(-90 22 22)"
                />
              </Svg>
              <Text style={styles.darkRingText}>84%</Text>
            </View>
          </View>

          <View style={styles.darkMetricsRow}>
            <View style={styles.darkMetricBox}>
              <Text style={styles.darkMetricVal}>84%</Text>
              <Text style={styles.darkMetricLbl}>Completed</Text>
            </View>
            <View style={styles.darkMetricBox}>
              <Text style={styles.darkMetricVal}>7.6h</Text>
              <Text style={styles.darkMetricLbl}>Avg Sleep</Text>
            </View>
            <View style={styles.darkMetricBox}>
              <Text style={styles.darkMetricVal}>5.5h</Text>
              <Text style={styles.darkMetricLbl}>Study Time</Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.stackWrap}>
      <View style={styles.backCardLayer} />
      <View style={styles.previewCardLight}>
        <View style={styles.previewTopRow}>
          <View style={styles.aiHeaderLeft}>
            <View style={styles.aiMiniBadge}>
              <Ionicons name="sparkles" size={12} color="#FFFFFF" />
            </View>
            <Text style={styles.previewEyebrow}>SHAPER VOICE & CHAT</Text>
          </View>
          <View style={styles.voiceBarsRow}>
            {[10, 16, 12, 18, 9].map((h, i) => (
              <View key={i} style={[styles.voiceBar, { height: h }]} />
            ))}
          </View>
        </View>

        <View style={styles.chatUserBubble}>
          <Text style={styles.chatUserText}>I missed my Python lesson today.</Text>
        </View>

        <View style={styles.chatAiBubble}>
          <Text style={styles.chatAiText}>
            No problem. You have 45 minutes free tomorrow at 6:00 PM — want me to move it there?
          </Text>
          <View style={styles.proposalMiniRow}>
            <Ionicons name="calendar-outline" size={12} color="#047857" />
            <Text style={styles.proposalMiniText}>Tomorrow · 18:00–18:45</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FAFAFA' },

  headerWrap: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    gap: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLedDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#00C853',
  },
  logoLetter: {
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: fonts.headingBold,
  },
  brand: {
    fontSize: 16,
    fontFamily: fonts.headingBold,
    letterSpacing: 2.2,
    color: '#0A0A0A',
  },
  skipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  skip: {
    fontSize: 12.5,
    color: colors.textSecondary,
    fontFamily: fonts.cardSemiBold,
  },
  readyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#00C853',
  },
  readyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00C853',
  },
  readyText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
    color: '#047857',
  },
  progressRail: {
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#E5E7EB',
  },
  progressSegmentFilled: {
    backgroundColor: '#0A0A0A',
  },

  page: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
    gap: 18,
  },
  showcaseContainer: {
    marginBottom: 2,
  },
  stackWrap: {
    position: 'relative',
    paddingTop: 6,
  },
  backCardLayer: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 28,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
  },
  previewCardLight: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#0A0A0A',
    padding: 18,
    gap: 14,
    shadowColor: '#0A0A0A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 5,
  },
  previewCardDark: {
    backgroundColor: '#0A0A0A',
    borderRadius: 22,
    padding: 18,
    gap: 16,
    shadowColor: '#0A0A0A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 7,
  },
  previewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewEyebrow: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.textSecondary,
  },
  previewTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: '#0A0A0A',
    marginTop: 1,
  },
  greenStatusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#00C853',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00C853',
  },
  greenStatusText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    color: '#047857',
  },
  miniStreamList: {
    gap: 0,
  },
  miniStreamRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  miniSpineCol: {
    width: 30,
    alignItems: 'center',
  },
  miniCapsuleDone: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#00C853',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniConnectorLine: {
    width: 2.5,
    flex: 1,
    minHeight: 14,
    backgroundColor: '#0A0A0A',
  },
  miniCapsuleActive: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniRowBody: {
    flex: 1,
    paddingBottom: 14,
    justifyContent: 'center',
  },
  miniMetaDone: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11.5,
    color: '#00C853',
  },
  miniTaskTitleDone: {
    fontFamily: fonts.headingBold,
    fontSize: 14.5,
    color: '#00C853',
  },
  miniMetaActive: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  miniTaskTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 14.5,
    color: '#0A0A0A',
  },

  // Slide 2 Dark Bento Telemetry
  previewEyebrowDark: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: '#9CA3AF',
  },
  previewTitleDark: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: '#FFFFFF',
    marginTop: 1,
  },
  darkRingWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkRingText: {
    position: 'absolute',
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
    color: '#FFFFFF',
  },
  darkMetricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  darkMetricBox: {
    flex: 1,
    backgroundColor: '#171717',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#262626',
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  darkMetricVal: {
    fontFamily: fonts.headingBold,
    fontSize: 18,
    color: '#FFFFFF',
  },
  darkMetricLbl: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },

  // Slide 3 Conversational Card
  aiHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  aiMiniBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceBarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  voiceBar: {
    width: 3,
    borderRadius: 1.5,
    backgroundColor: '#0A0A0A',
  },
  chatUserBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#0A0A0A',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 14,
    borderBottomRightRadius: 4,
  },
  chatUserText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontFamily: fonts.cardSemiBold,
  },
  chatAiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    gap: 8,
  },
  chatAiText: {
    color: '#0A0A0A',
    fontSize: 12.5,
    fontFamily: fonts.bodyRegular,
    lineHeight: 18,
  },
  proposalMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#00C853',
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  proposalMiniText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    color: '#047857',
  },

  // Copy Section
  copyBlock: {
    gap: 8,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepIndex: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: '#0A0A0A',
  },
  tagDivider: {
    width: 14,
    height: 1.5,
    backgroundColor: '#D1D5DB',
  },
  tagText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.textSecondary,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.7,
    color: '#0A0A0A',
  },
  body: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14.5,
    lineHeight: 21,
    color: colors.textSecondary,
  },

  // Feature Card
  pointsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  pointRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  pointIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointText: {
    flex: 1,
    fontSize: 13,
    fontFamily: fonts.cardSemiBold,
    color: '#0A0A0A',
    lineHeight: 18,
  },

  // Footer
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    paddingTop: spacing.xs,
    gap: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 3.5,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#0A0A0A',
    borderRadius: 16,
    shadowColor: '#0A0A0A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtnText: {
    fontSize: 15.5,
    fontFamily: fonts.cardSemiBold,
    color: '#FFFFFF',
  },
  ctaArrowBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.88 },
});
