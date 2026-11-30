import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { cardStyle, colors, radius, spacing, typography } from '@/constants/theme';
import { ProgressRing } from '@/components/ProgressRing';
import { ScreenHeader } from '@/components/ScreenHeader';
import { type MascotMood, ShaperMascot } from '@/components/ShaperMascot';
import { useAppStore } from '@/store/useAppStore';

type AriseSection = 'dashboard' | 'workouts' | 'nutrition' | 'sleep';

type SetStatus = 'done' | 'active' | 'next' | 'locked';

interface WorkoutSetItem {
  id: string;
  exercise: string;
  prescription: string;
  rest: string;
  status: SetStatus;
}

interface MealItem {
  id: string;
  slot: string;
  title: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  logged: boolean;
}

const INITIAL_UPPER_SETS: WorkoutSetItem[] = [
  { id: 's1', exercise: 'Incline Dumbbell Press', prescription: '4 sets × 10 reps · 28 kg', rest: '90s rest', status: 'done' },
  { id: 's2', exercise: 'Weighted Pull-Ups', prescription: '4 sets × 8 reps · +10 kg', rest: '90s rest', status: 'done' },
  { id: 's3', exercise: 'Seated Cable Row', prescription: '3 sets × 12 reps · 55 kg', rest: '75s rest', status: 'done' },
  { id: 's4', exercise: 'Overhead Cable Tricep Extension', prescription: '3 sets × 15 reps · 24 kg', rest: '60s rest', status: 'active' },
];

const INITIAL_CIRCUIT: WorkoutSetItem[] = [
  { id: 'c1', exercise: 'Hanging Leg Raises', prescription: '3 sets × 15 reps · Core', rest: '45s rest', status: 'done' },
  { id: 'c2', exercise: 'Kettlebell Swings', prescription: '4 sets × 20 reps · 24 kg', rest: '60s rest', status: 'active' },
  { id: 'c3', exercise: 'Ab Wheel Rollouts', prescription: '3 sets × 12 reps · Core', rest: '60s rest', status: 'next' },
  { id: 'c4', exercise: 'Assault Bike Sprint Intervals', prescription: '5 rounds × 30s max effort', rest: '60s rest', status: 'locked' },
];

const INITIAL_MEALS: MealItem[] = [
  {
    id: 'm1',
    slot: 'Breakfast',
    title: 'Avocado Toast & Poached Eggs',
    kcal: 480,
    proteinG: 26,
    carbsG: 38,
    fatG: 24,
    fiberG: 9,
    logged: true,
  },
  {
    id: 'm2',
    slot: 'Lunch',
    title: 'Quinoa, Grilled Chicken & Kale Bowl',
    kcal: 640,
    proteinG: 48,
    carbsG: 56,
    fatG: 22,
    fiberG: 12,
    logged: true,
  },
  {
    id: 'm3',
    slot: 'Afternoon Fuel',
    title: 'Greek Yogurt, Chia & Mixed Berries',
    kcal: 310,
    proteinG: 24,
    carbsG: 28,
    fatG: 9,
    fiberG: 6,
    logged: true,
  },
  {
    id: 'm4',
    slot: 'Dinner (Planned)',
    title: 'Wild Salmon, Roasted Sweet Potato & Greens',
    kcal: 590,
    proteinG: 44,
    carbsG: 42,
    fatG: 24,
    fiberG: 5,
    logged: false,
  },
];

const INITIAL_PRIMING = [
  { id: 'p1', title: 'Dim overhead lights & enable warm display', time: '60m before bed', done: true },
  { id: 'p2', title: 'Stop caffeine & heavy meals window', time: 'Completed', done: true },
  { id: 'p3', title: '10-minute thoracic & hip decompression stretch', time: '30m before bed', done: false },
  { id: 'p4', title: 'Set tomorrow morning training kit & water', time: '15m before bed', done: false },
];

export function AriseScreen() {
  const {
    user,
    healthGuidance,
    reports,
    recordWater,
    recordExercise,
    recordMeal,
    recordSleep,
    setPendingAssistantPrompt,
  } = useAppStore();

  const [section, setSection] = useState<AriseSection>('dashboard');
  const [upperSets, setUpperSets] = useState<WorkoutSetItem[]>(INITIAL_UPPER_SETS);
  const [circuitSets, setCircuitSets] = useState<WorkoutSetItem[]>(INITIAL_CIRCUIT);
  const [meals, setMeals] = useState<MealItem[]>(INITIAL_MEALS);
  const [customMealText, setCustomMealText] = useState('');
  const [showMealInput, setShowMealInput] = useState(false);
  const [primingList, setPrimingList] = useState(INITIAL_PRIMING);
  const [sleepFocusActive, setSleepFocusActive] = useState(false);
  const [stepsCount, setStepsCount] = useState(8420);

  const waterLiters = healthGuidance?.todayWaterLiters ?? 1.75;
  const waterTarget = healthGuidance?.recommendedWaterLiters ?? 2.5;
  const sleepHours = healthGuidance?.lastSleepHours ?? 7.8;

  const upperCompletedCount = upperSets.filter((s) => s.status === 'done').length;
  const circuitCompletedCount = circuitSets.filter((s) => s.status === 'done').length;

  const nutritionTotals = useMemo(() => {
    const loggedMeals = meals.filter((m) => m.logged);
    const kcal = loggedMeals.reduce((s, m) => s + m.kcal, 0);
    const protein = loggedMeals.reduce((s, m) => s + m.proteinG, 0);
    const carbs = loggedMeals.reduce((s, m) => s + m.carbsG, 0);
    const fat = loggedMeals.reduce((s, m) => s + m.fatG, 0);
    const fiber = loggedMeals.reduce((s, m) => s + m.fiberG, 0);
    const targetKcal = 2250;
    const activeBurn = 742 + circuitCompletedCount * 45 + (upperCompletedCount - 3) * 55;
    const remaining = Math.max(0, targetKcal - kcal);
    return { kcal, protein, carbs, fat, fiber, targetKcal, activeBurn, remaining };
  }, [meals, circuitCompletedCount, upperCompletedCount]);

  const hiitMinutes = 48 + (circuitCompletedCount - 1) * 6 + (upperCompletedCount - 3) * 6;
  const streakDays = Math.max(14, (reports?.health.exerciseSessions7d ?? 0) + 12);

  const mascotMood: MascotMood = useMemo(() => {
    if (section === 'sleep' && sleepFocusActive) return 'sleep';
    if (
      (section === 'dashboard' && upperCompletedCount === upperSets.length) ||
      (section === 'workouts' && circuitCompletedCount === circuitSets.length)
    ) {
      return 'happy';
    }
    if (section === 'workouts') return 'focus';
    return 'calm';
  }, [section, sleepFocusActive, upperCompletedCount, upperSets.length, circuitCompletedCount, circuitSets.length]);

  const pipMessage = useMemo(() => {
    if (section === 'dashboard') {
      return upperCompletedCount === upperSets.length
        ? 'Upper Body session crushed! Remember to sip 250ml of water to lock in recovery.'
        : `14-day streak active! You have ${upperSets.length - upperCompletedCount} set left in Upper Body Hypertrophy.`;
    }
    if (section === 'workouts') {
      return circuitCompletedCount === circuitSets.length
        ? 'High-Intensity circuit complete! Volume is up +14.2% this month.'
        : 'Tap "Continue Routine" or any active set to advance your circuit and log training time.';
    }
    if (section === 'nutrition') {
      return `You are at ${nutritionTotals.protein}g / 165g protein and ${nutritionTotals.fiber}g / 35g fiber today.`;
    }
    return sleepFocusActive
      ? 'Sleep Focus Mode is active. Notifications are quieted for your 10:45 PM wind-down.'
      : 'Your recovery score is 89 (Optimal). Aim for lights out by 10:45 PM for an 8.0h rest cycle.';
  }, [
    section,
    upperCompletedCount,
    upperSets.length,
    circuitCompletedCount,
    circuitSets.length,
    nutritionTotals.protein,
    nutritionTotals.fiber,
    sleepFocusActive,
  ]);

  const advanceSetList = async (
    list: WorkoutSetItem[],
    setter: React.Dispatch<React.SetStateAction<WorkoutSetItem[]>>,
    routineTitle: string
  ) => {
    const activeIdx = list.findIndex((s) => s.status === 'active');
    if (activeIdx === -1) return;
    const next = list.map((item, idx) => {
      if (idx === activeIdx) return { ...item, status: 'done' as SetStatus };
      if (idx === activeIdx + 1) return { ...item, status: 'active' as SetStatus };
      if (idx === activeIdx + 2 && item.status === 'locked') return { ...item, status: 'next' as SetStatus };
      return item;
    });
    setter(next);
    setStepsCount((s) => s + 180);
    await recordExercise(10, `${routineTitle}: ${list[activeIdx].exercise}`);
  };

  const toggleMealLogged = async (id: string) => {
    const target = meals.find((m) => m.id === id);
    if (!target) return;
    const willLog = !target.logged;
    setMeals((prev) => prev.map((m) => (m.id === id ? { ...m, logged: willLog } : m)));
    if (willLog) {
      await recordMeal(`${target.title} (${target.kcal} kcal, ${target.proteinG}g protein)`);
    }
  };

  const handleAddCustomMeal = async () => {
    const trimmed = customMealText.trim();
    if (!trimmed) return;
    const newMeal: MealItem = {
      id: `m_${Date.now()}`,
      slot: 'Logged Meal',
      title: trimmed,
      kcal: 420,
      proteinG: 30,
      carbsG: 36,
      fatG: 14,
      fiberG: 6,
      logged: true,
    };
    setMeals((prev) => [...prev, newMeal]);
    setCustomMealText('');
    setShowMealInput(false);
    await recordMeal(trimmed);
  };

  const togglePriming = (id: string) => {
    setPrimingList((prev) => prev.map((p) => (p.id === id ? { ...p, done: !p.done } : p)));
  };

  const chartWidth = Math.max(220, Dimensions.get('window').width - 104);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        subtitle={`${streakDays}-day consistency streak · Vitality & Performance`}
        title={`Arise${user?.name ? ` · ${user.name}` : ''}`}
        secondaryRightIcon="sparkles-outline"
        onSecondaryRightPress={() => {
          setPendingAssistantPrompt({
            mode: 'chat',
            text: 'Review my Arise workouts, protein intake, and sleep recovery for today.',
            autoSend: true,
          });
          router.push('/(tabs)/assistant');
        }}
        rightIcon="notifications-outline"
        onRightPress={() => router.push('/settings')}
        rightBadge
      />

      {/* Sub-navigation pills for the 4 Arise pillars */}
      <View style={styles.subNavWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subNav}>
          {[
            { key: 'dashboard', label: 'Dashboard', icon: 'grid-outline' },
            { key: 'workouts', label: 'Workouts', icon: 'barbell-outline' },
            { key: 'nutrition', label: 'Nutrition & Fuel', icon: 'nutrition-outline' },
            { key: 'sleep', label: 'Sleep & Recovery', icon: 'moon-outline' },
          ].map((tab) => {
            const active = section === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setSection(tab.key as AriseSection)}
                style={[styles.subPill, active && styles.subPillActive]}
              >
                <Ionicons
                  name={tab.icon as any}
                  size={14}
                  color={active ? '#FFFFFF' : colors.textSecondary}
                />
                <Text style={[styles.subPillText, active && styles.subPillTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Animated Pip Companion Card */}
        <View style={styles.pipCard}>
          <ShaperMascot
            size={56}
            mood={mascotMood}
            isSleeping={section === 'sleep' && sleepFocusActive}
            isHappy={
              (section === 'dashboard' && upperCompletedCount === upperSets.length) ||
              (section === 'workouts' && circuitCompletedCount === circuitSets.length)
            }
            celebrate={
              (section === 'dashboard' && upperCompletedCount === upperSets.length) ||
              (section === 'workouts' && circuitCompletedCount === circuitSets.length)
            }
            workout={section === 'workouts' && circuitCompletedCount < circuitSets.length}
          />
          <View style={styles.pipContent}>
            <View style={styles.pipHeaderRow}>
              <Text style={styles.pipName}>PIP · SHAPER COMPANION</Text>
              <View style={styles.streakBadge}>
                <Ionicons name="flame" size={11} color="#FFFFFF" />
                <Text style={styles.streakText}>{streakDays}d streak</Text>
              </View>
            </View>
            <Text style={styles.pipMessage}>{pipMessage}</Text>
          </View>
        </View>

        {/* ================================================================= */}
        {/* 1. FITNESS DASHBOARD                                              */}
        {/* ================================================================= */}
        {section === 'dashboard' ? (
          <>
            {/* Daily Vitality Load: Multi-Metric Concentric Rings */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardEyebrow}>DAILY VITALITY LOAD</Text>
                  <Text style={styles.cardTitle}>Multi-Metric Activity Rings</Text>
                </View>
                <View style={styles.tagPill}>
                  <Text style={styles.tagPillText}>Live</Text>
                </View>
              </View>

              <View style={styles.vitalityRow}>
                <ConcentricRings
                  outerPct={(nutritionTotals.activeBurn / 900) * 100}
                  midPct={(hiitMinutes / 60) * 100}
                  innerPct={(stepsCount / 10000) * 100}
                />
                <View style={styles.vitalityLegend}>
                  <VitalityMetric
                    label="Active Burn"
                    value={`${nutritionTotals.activeBurn} / 900 kcal`}
                    pct={Math.min(100, Math.round((nutritionTotals.activeBurn / 900) * 100))}
                    tone="dark"
                  />
                  <VitalityMetric
                    label="High Intensity"
                    value={`${hiitMinutes} / 60 min`}
                    pct={Math.min(100, Math.round((hiitMinutes / 60) * 100))}
                    tone="mid"
                  />
                  <VitalityMetric
                    label="Dynamic Steps"
                    value={`${stepsCount.toLocaleString()} / 10k`}
                    pct={Math.min(100, Math.round((stepsCount / 10000) * 100))}
                    tone="light"
                  />
                </View>
              </View>
            </View>

            {/* Core Pillar 1: Workouts */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.pillarTitleRow}>
                  <View style={styles.iconBox}>
                    <Ionicons name="barbell-outline" size={17} color={colors.text} />
                  </View>
                  <View>
                    <Text style={styles.cardTitle}>Upper Body Hypertrophy</Text>
                    <Text style={styles.cardSub}>
                      {upperCompletedCount} of {upperSets.length} exercise sets completed
                    </Text>
                  </View>
                </View>
                <Pressable onPress={() => setSection('workouts')} hitSlop={8}>
                  <Text style={styles.linkText}>Details</Text>
                </Pressable>
              </View>

              <View style={styles.segmentBarRow}>
                {upperSets.map((s) => (
                  <View
                    key={s.id}
                    style={[
                      styles.segmentBar,
                      s.status === 'done' && styles.segmentBarDone,
                      s.status === 'active' && styles.segmentBarActive,
                    ]}
                  />
                ))}
              </View>

              <Pressable
                onPress={() =>
                  upperCompletedCount < upperSets.length
                    ? void advanceSetList(upperSets, setUpperSets, 'Upper Body Hypertrophy')
                    : setSection('workouts')
                }
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              >
                <Ionicons
                  name={upperCompletedCount < upperSets.length ? 'play' : 'checkmark-circle'}
                  size={15}
                  color="#FFFFFF"
                />
                <Text style={styles.primaryBtnText}>
                  {upperCompletedCount < upperSets.length
                    ? 'Resume Session · Complete Final Set'
                    : 'Session Completed · View Tracker'}
                </Text>
              </Pressable>
            </View>

            {/* Core Pillar 2: Nutrition & Quick Hydration */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.pillarTitleRow}>
                  <View style={styles.iconBox}>
                    <Ionicons name="flame-outline" size={17} color={colors.text} />
                  </View>
                  <View>
                    <Text style={styles.cardTitle}>Nutrition & Hydration</Text>
                    <Text style={styles.cardSub}>
                      {nutritionTotals.kcal} / {nutritionTotals.targetKcal} kcal · {nutritionTotals.remaining} kcal left
                    </Text>
                  </View>
                </View>
                <Pressable onPress={() => setSection('nutrition')} hitSlop={8}>
                  <Text style={styles.linkText}>Fuel Plan</Text>
                </Pressable>
              </View>

              <View style={styles.macroStrip}>
                <MacroPill label="Protein" value={`${nutritionTotals.protein}g / 165g`} />
                <MacroPill label="Carbs" value={`${nutritionTotals.carbs}g / 220g`} />
                <MacroPill label="Fat" value={`${nutritionTotals.fat}g / 70g`} />
                <MacroPill label="Fiber" value={`${nutritionTotals.fiber}g / 35g`} />
              </View>

              <View style={styles.hydrationQuickRow}>
                <View>
                  <Text style={styles.hydrationLabel}>Hydration Logger</Text>
                  <Text style={styles.hydrationValue}>
                    {waterLiters} L / {waterTarget} L logged today
                  </Text>
                </View>
                <View style={styles.hydrationBtns}>
                  <Pressable
                    onPress={() => void recordWater(0.25)}
                    style={({ pressed }) => [styles.smallActionBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.smallActionText}>+250 ml</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void recordWater(0.5)}
                    style={({ pressed }) => [styles.smallActionBtnDark, pressed && styles.pressed]}
                  >
                    <Text style={styles.smallActionTextDark}>+500 ml</Text>
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Core Pillar 3: Sleep & Recovery + Personal Milestones */}
            <View style={styles.twoColCards}>
              <Pressable
                onPress={() => setSection('sleep')}
                style={[cardStyle, styles.halfCard]}
              >
                <View style={styles.cardHeaderRow}>
                  <Ionicons name="moon-outline" size={17} color={colors.text} />
                  <Text style={styles.badgeScore}>88% Optimal</Text>
                </View>
                <Text style={styles.halfCardVal}>{sleepHours}h Rest</Text>
                <Text style={styles.halfCardSub}>HRV 64 ms · RHR 52 bpm</Text>
                <Text style={styles.halfCardFooter}>Rest wave architecture →</Text>
              </Pressable>

              <Pressable
                onPress={() => setSection('workouts')}
                style={[cardStyle, styles.halfCard]}
              >
                <View style={styles.cardHeaderRow}>
                  <Ionicons name="trophy-outline" size={17} color={colors.text} />
                  <Text style={styles.badgeScore}>+14.2% Vol</Text>
                </View>
                <Text style={styles.halfCardVal}>18,450 kg</Text>
                <Text style={styles.halfCardSub}>Weekly volume PR milestone</Text>
                <Text style={styles.halfCardFooter}>92% to monthly goal →</Text>
              </Pressable>
            </View>
          </>
        ) : null}

        {/* ================================================================= */}
        {/* 2. WORKOUT TRACKER                                                */}
        {/* ================================================================= */}
        {section === 'workouts' ? (
          <>
            {/* Visual Progress Tracker */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardEyebrow}>VISUAL PROGRESS TRACKER</Text>
                  <Text style={styles.cardTitle}>Weekly Velocity & Volume</Text>
                </View>
                <ProgressRing percent={80} size={54} strokeWidth={5} color={colors.text} label="80%" />
              </View>

              {/* Weekly Velocity Strip */}
              <View style={styles.weekStrip}>
                {[
                  { day: 'M', done: true },
                  { day: 'T', done: true },
                  { day: 'W', done: true },
                  { day: 'T', done: false },
                  { day: 'F', done: true },
                  { day: 'S', done: true },
                  { day: 'S', done: false, active: true },
                ].map((d, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.dayBubble,
                      d.done && styles.dayBubbleDone,
                      d.active && styles.dayBubbleActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayBubbleText,
                        d.done && styles.dayBubbleTextDone,
                      ]}
                    >
                      {d.day}
                    </Text>
                    <Ionicons
                      name={d.done ? 'checkmark' : d.active ? 'barbell' : 'remove'}
                      size={11}
                      color={d.done ? '#FFFFFF' : colors.text}
                    />
                  </View>
                ))}
              </View>

              <View style={styles.chartSection}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.chartLabel}>Strength Volume Trajectory (kg)</Text>
                  <Text style={styles.trendHighlight}>+14.2% vs last month</Text>
                </View>
                <LineChart
                  data={[
                    { value: 14200, label: 'W1' },
                    { value: 15600, label: 'W2' },
                    { value: 16900, label: 'W3' },
                    { value: 18450, label: 'W4' },
                  ]}
                  width={chartWidth}
                  height={110}
                  maxValue={20000}
                  noOfSections={4}
                  color={colors.text}
                  thickness={2.5}
                  dataPointsColor={colors.text}
                  yAxisTextStyle={styles.axisText}
                  xAxisLabelTextStyle={styles.axisText}
                  rulesColor={colors.surfaceMuted}
                  yAxisColor="transparent"
                  xAxisColor={colors.border}
                  curved
                />
              </View>
            </View>

            {/* Current Active Routine */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardEyebrow}>CURRENT ACTIVE ROUTINE</Text>
                  <Text style={styles.cardTitle}>High-Intensity Core & Conditioning</Text>
                </View>
                <Text style={styles.badgeScore}>
                  {circuitCompletedCount}/{circuitSets.length} Sets
                </Text>
              </View>

              <View style={styles.setList}>
                {circuitSets.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.setRow,
                      item.status === 'active' && styles.setRowActive,
                      item.status === 'done' && styles.setRowDone,
                    ]}
                  >
                    <View
                      style={[
                        styles.setStatusCircle,
                        item.status === 'done' && styles.setStatusCircleDone,
                        item.status === 'active' && styles.setStatusCircleActive,
                      ]}
                    >
                      <Ionicons
                        name={
                          item.status === 'done'
                            ? 'checkmark'
                            : item.status === 'active'
                              ? 'play'
                              : item.status === 'next'
                                ? 'time-outline'
                                : 'lock-closed-outline'
                        }
                        size={12}
                        color={item.status === 'done' || item.status === 'active' ? '#FFFFFF' : colors.textSecondary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.setExerciseTitle,
                          item.status === 'done' && styles.setTextDone,
                        ]}
                      >
                        {item.exercise}
                      </Text>
                      <Text style={styles.setPrescription}>
                        {item.prescription} · {item.rest}
                      </Text>
                    </View>
                    <View style={styles.setBadge}>
                      <Text style={styles.setBadgeText}>
                        {item.status === 'done'
                          ? 'Done'
                          : item.status === 'active'
                            ? 'Active'
                            : item.status === 'next'
                              ? 'Up Next'
                              : 'Locked'}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              <Pressable
                onPress={() =>
                  void advanceSetList(circuitSets, setCircuitSets, 'High-Intensity Core & Conditioning')
                }
                disabled={circuitCompletedCount === circuitSets.length}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  circuitCompletedCount === circuitSets.length && styles.btnMuted,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={circuitCompletedCount === circuitSets.length ? 'checkmark-done' : 'flash'}
                  size={15}
                  color="#FFFFFF"
                />
                <Text style={styles.primaryBtnText}>
                  {circuitCompletedCount === circuitSets.length
                    ? 'Circuit Completed'
                    : 'Continue Routine · Complete Active Set'}
                </Text>
              </Pressable>
            </View>

            {/* Active Recovery & Future Planning */}
            <View style={[cardStyle, styles.card]}>
              <Text style={styles.cardEyebrow}>ACTIVE RECOVERY & UPCOMING</Text>
              <View style={styles.upcomingRow}>
                <View style={styles.iconBox}>
                  <Ionicons name="body-outline" size={18} color={colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.setExerciseTitle}>Evening Mobility & Spine Decompression</Text>
                  <Text style={styles.setPrescription}>15 min · Active Recovery Session</Text>
                </View>
                <Pressable
                  onPress={() => void recordExercise(15, 'Mobility & Spine Decompression')}
                  style={styles.smallActionBtn}
                >
                  <Text style={styles.smallActionText}>Log 15m</Text>
                </Pressable>
              </View>

              <View style={styles.divider} />

              <View style={styles.upcomingRow}>
                <View style={styles.iconBox}>
                  <Ionicons name="calendar-outline" size={18} color={colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.setExerciseTitle}>Tomorrow · Leg Day Power Focus</Text>
                  <Text style={styles.setPrescription}>
                    1RM PRs: Squat 140 kg · RDL 125 kg · Leg Press 240 kg
                  </Text>
                </View>
              </View>
            </View>
          </>
        ) : null}

        {/* ================================================================= */}
        {/* 3. NUTRITION & FUEL                                               */}
        {/* ================================================================= */}
        {section === 'nutrition' ? (
          <>
            {/* Metabolic Budget Widget */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardEyebrow}>METABOLIC BUDGET</Text>
                  <Text style={styles.cardTitle}>Caloric Balance Gauge</Text>
                </View>
                <ProgressRing
                  percent={(nutritionTotals.kcal / nutritionTotals.targetKcal) * 100}
                  size={56}
                  strokeWidth={5}
                  color={colors.text}
                />
              </View>

              <View style={styles.budgetGrid}>
                <View style={styles.budgetTile}>
                  <Text style={styles.budgetVal}>{nutritionTotals.kcal}</Text>
                  <Text style={styles.budgetLbl}>Logged kcal</Text>
                </View>
                <View style={styles.budgetTile}>
                  <Text style={styles.budgetVal}>{nutritionTotals.remaining}</Text>
                  <Text style={styles.budgetLbl}>Remaining</Text>
                </View>
                <View style={styles.budgetTile}>
                  <Text style={styles.budgetVal}>+{nutritionTotals.activeBurn}</Text>
                  <Text style={styles.budgetLbl}>Burn Offset</Text>
                </View>
              </View>
            </View>

            {/* Macro & Micronutrient Spectrum */}
            <View style={[cardStyle, styles.card]}>
              <Text style={styles.cardEyebrow}>MACRO & MICRONUTRIENT SPECTRUM</Text>
              <Text style={styles.cardTitle}>Daily Targets & Essential Minerals</Text>

              <NutrientBar
                label="Protein"
                current={nutritionTotals.protein}
                target={165}
                unit="g"
              />
              <NutrientBar
                label="Dietary Fiber"
                current={nutritionTotals.fiber}
                target={35}
                unit="g"
              />
              <NutrientBar
                label="Carbohydrates"
                current={nutritionTotals.carbs}
                target={220}
                unit="g"
              />

              <View style={styles.mineralGrid}>
                {[
                  { name: 'Iron', val: '15 / 18 mg', pct: 83 },
                  { name: 'Potassium', val: '3.1 / 3.5 g', pct: 88 },
                  { name: 'Magnesium', val: '360 / 400 mg', pct: 90 },
                  { name: 'Zinc', val: '10 / 11 mg', pct: 91 },
                ].map((m) => (
                  <View key={m.name} style={styles.mineralTile}>
                    <View style={styles.cardHeaderRow}>
                      <Text style={styles.mineralName}>{m.name}</Text>
                      <Text style={styles.mineralPct}>{m.pct}%</Text>
                    </View>
                    <Text style={styles.mineralVal}>{m.val}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Daily Meal Plan */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardEyebrow}>DAILY MEAL PLAN</Text>
                  <Text style={styles.cardTitle}>Itemized Fuel Log</Text>
                </View>
                <Pressable
                  onPress={() => setShowMealInput((v) => !v)}
                  style={styles.smallActionBtn}
                >
                  <Text style={styles.smallActionText}>+ Custom Meal</Text>
                </Pressable>
              </View>

              {showMealInput ? (
                <View style={styles.customMealRow}>
                  <TextInput
                    value={customMealText}
                    onChangeText={setCustomMealText}
                    placeholder="e.g. Grilled Salmon & Quinoa"
                    placeholderTextColor={colors.textTertiary}
                    style={styles.customMealInput}
                  />
                  <Pressable onPress={() => void handleAddCustomMeal()} style={styles.smallActionBtnDark}>
                    <Text style={styles.smallActionTextDark}>Add</Text>
                  </Pressable>
                </View>
              ) : null}

              {meals.map((meal) => (
                <Pressable
                  key={meal.id}
                  onPress={() => void toggleMealLogged(meal.id)}
                  style={[styles.mealRow, !meal.logged && styles.mealRowPlanned]}
                >
                  <View
                    style={[
                      styles.setStatusCircle,
                      meal.logged && styles.setStatusCircleDone,
                    ]}
                  >
                    {meal.logged ? <Ionicons name="checkmark" size={12} color="#FFFFFF" /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mealSlot}>
                      {meal.slot} · {meal.kcal} kcal
                    </Text>
                    <Text style={styles.setExerciseTitle}>{meal.title}</Text>
                    <Text style={styles.setPrescription}>
                      P {meal.proteinG}g · C {meal.carbsG}g · F {meal.fatG}g · Fiber {meal.fiberG}g
                    </Text>
                  </View>
                  <View style={meal.logged ? styles.setBadge : styles.smallActionBtnDark}>
                    <Text style={meal.logged ? styles.setBadgeText : styles.smallActionTextDark}>
                      {meal.logged ? 'Logged' : '+ Log Dinner'}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>

            {/* Hydration Tracker */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardEyebrow}>HYDRATION TRACKER</Text>
                  <Text style={styles.cardTitle}>
                    {waterLiters} L of {waterTarget} L Daily Target
                  </Text>
                </View>
                <Ionicons name="water-outline" size={20} color={colors.text} />
              </View>
              <NutrientBar
                label="Fluid Intake"
                current={waterLiters}
                target={waterTarget}
                unit="L"
              />
              <View style={styles.hydrationBtns}>
                {[0.25, 0.5, 0.75].map((amt) => (
                  <Pressable
                    key={amt}
                    onPress={() => void recordWater(amt)}
                    style={[styles.smallActionBtn, { flex: 1, alignItems: 'center' }]}
                  >
                    <Text style={styles.smallActionText}>+{amt * 1000} ml</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </>
        ) : null}

        {/* ================================================================= */}
        {/* 4. SLEEP & RECOVERY                                               */}
        {/* ================================================================= */}
        {section === 'sleep' ? (
          <>
            {/* Duration & Quality Overview */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardEyebrow}>DURATION & QUALITY OVERVIEW</Text>
                  <Text style={styles.cardTitle}>7h 48m In-Bed · Optimal Surge</Text>
                </View>
                <ProgressRing percent={89} size={56} strokeWidth={5} color={colors.text} label="89" />
              </View>

              <View style={styles.budgetGrid}>
                <View style={styles.budgetTile}>
                  <Text style={styles.budgetVal}>89 / 100</Text>
                  <Text style={styles.budgetLbl}>Recovery Index</Text>
                </View>
                <View style={styles.budgetTile}>
                  <Text style={styles.budgetVal}>64 ms</Text>
                  <Text style={styles.budgetLbl}>Overnight HRV</Text>
                </View>
                <View style={styles.budgetTile}>
                  <Text style={styles.budgetVal}>52 bpm</Text>
                  <Text style={styles.budgetLbl}>Resting HR</Text>
                </View>
              </View>
            </View>

            {/* Biometric Sleep Architecture */}
            <View style={[cardStyle, styles.card]}>
              <Text style={styles.cardEyebrow}>BIOMETRIC SLEEP ARCHITECTURE</Text>
              <Text style={styles.cardTitle}>Hypnogram Stage Breakdown</Text>

              {/* Segmented Hypnogram Bar */}
              <View style={styles.hypnoBar}>
                <View style={[styles.hypnoSeg, { flex: 22, backgroundColor: '#0A0A0A' }]} />
                <View style={[styles.hypnoSeg, { flex: 25, backgroundColor: '#404040' }]} />
                <View style={[styles.hypnoSeg, { flex: 48, backgroundColor: '#8E8E8E' }]} />
                <View style={[styles.hypnoSeg, { flex: 5, backgroundColor: '#D4D4D4' }]} />
              </View>

              <View style={styles.mineralGrid}>
                <View style={styles.mineralTile}>
                  <Text style={styles.mineralName}>Deep Sleep (22%)</Text>
                  <Text style={styles.mineralVal}>1h 43m · Physical repair</Text>
                </View>
                <View style={styles.mineralTile}>
                  <Text style={styles.mineralName}>REM Sleep (25%)</Text>
                  <Text style={styles.mineralVal}>1h 57m · Cognitive reset</Text>
                </View>
                <View style={styles.mineralTile}>
                  <Text style={styles.mineralName}>Light Sleep (48%)</Text>
                  <Text style={styles.mineralVal}>3h 44m · Baseline rest</Text>
                </View>
                <View style={styles.mineralTile}>
                  <Text style={styles.mineralName}>Awake (5%)</Text>
                  <Text style={styles.mineralVal}>24m · Brief transitions</Text>
                </View>
              </View>
            </View>

            {/* Adaptive Circadian Recommendation */}
            <View style={[cardStyle, styles.card]}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.pillarTitleRow}>
                  <View style={styles.iconBox}>
                    <Ionicons name="time-outline" size={18} color={colors.text} />
                  </View>
                  <View>
                    <Text style={styles.cardEyebrow}>CIRCADIAN TARGET</Text>
                    <Text style={styles.cardTitle}>Recommended Bedtime · 10:45 PM</Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => void recordSleep(8.0)}
                  style={styles.smallActionBtn}
                >
                  <Text style={styles.smallActionText}>Log 8h</Text>
                </Pressable>
              </View>
              <Text style={styles.cardSub}>
                Calculated for an 8.0h sleep window before your {user?.wakeTime || '06:45'} wake target and morning training session.
              </Text>
            </View>

            {/* Pre-Sleep Priming Protocol */}
            <View style={[cardStyle, styles.card]}>
              <Text style={styles.cardEyebrow}>PRE-SLEEP PRIMING PROTOCOL</Text>
              <Text style={styles.cardTitle}>Evening Wind-Down Checklist</Text>

              {primingList.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => togglePriming(item.id)}
                  style={styles.primingRow}
                >
                  <View
                    style={[
                      styles.setStatusCircle,
                      item.done && styles.setStatusCircleDone,
                    ]}
                  >
                    {item.done ? <Ionicons name="checkmark" size={12} color="#FFFFFF" /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.setExerciseTitle, item.done && styles.setTextDone]}>
                      {item.title}
                    </Text>
                    <Text style={styles.setPrescription}>{item.time}</Text>
                  </View>
                </Pressable>
              ))}

              <Pressable
                onPress={() => setSleepFocusActive((v) => !v)}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  sleepFocusActive && styles.primaryBtnOutline,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={sleepFocusActive ? 'moon' : 'moon-outline'}
                  size={15}
                  color={sleepFocusActive ? colors.text : '#FFFFFF'}
                />
                <Text
                  style={[
                    styles.primaryBtnText,
                    sleepFocusActive && { color: colors.text },
                  ]}
                >
                  {sleepFocusActive
                    ? 'Sleep Focus Mode Active (Tap to Turn Off)'
                    : 'Activate Sleep Focus Mode'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function ConcentricRings({
  outerPct,
  midPct,
  innerPct,
}: {
  outerPct: number;
  midPct: number;
  innerPct: number;
}) {
  const size = 124;
  const cx = size / 2;
  const cy = size / 2;
  const rings = [
    { r: 52, sw: 8, pct: outerPct, stroke: '#0A0A0A' },
    { r: 39, sw: 8, pct: midPct, stroke: '#474747' },
    { r: 26, sw: 8, pct: innerPct, stroke: '#828282' },
  ];

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        {rings.map((ring, i) => {
          const clamped = Math.max(0, Math.min(100, ring.pct));
          const c = 2 * Math.PI * ring.r;
          const offset = c - (c * clamped) / 100;
          return (
            <React.Fragment key={i}>
              <Circle
                cx={cx}
                cy={cy}
                r={ring.r}
                stroke={colors.surfaceMuted}
                strokeWidth={ring.sw}
                fill="none"
              />
              <Circle
                cx={cx}
                cy={cy}
                r={ring.r}
                stroke={ring.stroke}
                strokeWidth={ring.sw}
                fill="none"
                strokeDasharray={`${c} ${c}`}
                strokeDashoffset={offset}
                strokeLinecap="round"
                transform={`rotate(-90 ${cx} ${cy})`}
              />
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Ionicons name="flash" size={16} color={colors.text} />
      </View>
    </View>
  );
}

function VitalityMetric({
  label,
  value,
  pct,
  tone,
}: {
  label: string;
  value: string;
  pct: number;
  tone: 'dark' | 'mid' | 'light';
}) {
  const dotColor = tone === 'dark' ? '#0A0A0A' : tone === 'mid' ? '#474747' : '#828282';
  return (
    <View style={styles.vitalityItem}>
      <View style={styles.vitalityTop}>
        <View style={[styles.vitalityDot, { backgroundColor: dotColor }]} />
        <Text style={styles.vitalityLabel}>{label}</Text>
        <Text style={styles.vitalityPct}>{pct}%</Text>
      </View>
      <Text style={styles.vitalityVal}>{value}</Text>
    </View>
  );
}

function MacroPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.macroPill}>
      <Text style={styles.macroLbl}>{label}</Text>
      <Text style={styles.macroVal}>{value}</Text>
    </View>
  );
}

function NutrientBar({
  label,
  current,
  target,
  unit,
}: {
  label: string;
  current: number;
  target: number;
  unit: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round((current / target) * 100)));
  return (
    <View style={{ gap: 5 }}>
      <View style={styles.cardHeaderRow}>
        <Text style={styles.nutrientLbl}>{label}</Text>
        <Text style={styles.nutrientVal}>
          {current}
          {unit} / {target}
          {unit} ({pct}%)
        </Text>
      </View>
      <View style={styles.trackBar}>
        <View style={[styles.trackFill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  subNavWrap: { paddingBottom: spacing.sm },
  subNav: { paddingHorizontal: spacing.xl, gap: spacing.sm },
  subPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subPillActive: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  subPillText: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.textSecondary,
  },
  subPillTextActive: {
    color: '#FFFFFF',
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 32,
    gap: spacing.md + 2,
  },
  pipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.text,
    padding: spacing.md + 2,
  },
  pipAvatar: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pipEyesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pipEye: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  pipSmile: {
    width: 12,
    height: 5,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderWidth: 1.8,
    borderTopWidth: 0,
    borderColor: '#FFFFFF',
  },
  pipContent: { flex: 1, gap: 3 },
  pipHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pipName: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.text,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  streakText: {
    fontSize: 10,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: '#FFFFFF',
  },
  pipMessage: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500',
    color: colors.text,
    lineHeight: 18,
  },
  card: {
    gap: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardEyebrow: {
    ...typography.micro,
    color: colors.textTertiary,
    marginBottom: 2,
  },
  cardTitle: {
    ...typography.heading,
    fontSize: 16,
    color: colors.text,
  },
  cardSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 1,
  },
  tagPill: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  tagPillText: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
  },
  vitalityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  vitalityLegend: {
    flex: 1,
    gap: spacing.sm + 2,
  },
  vitalityItem: {
    gap: 2,
  },
  vitalityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vitalityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  vitalityLabel: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.textSecondary,
  },
  vitalityPct: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
  },
  vitalityVal: {
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
    paddingLeft: 14,
  },
  pillarTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
  },
  segmentBarRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segmentBar: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.surfaceMuted,
  },
  segmentBarDone: {
    backgroundColor: colors.text,
  },
  segmentBarActive: {
    backgroundColor: colors.textSecondary,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: colors.text,
    borderRadius: radius.md,
    paddingVertical: 12,
  },
  primaryBtnOutline: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.text,
  },
  btnMuted: {
    backgroundColor: colors.textSecondary,
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: '#FFFFFF',
  },
  macroStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  macroPill: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm + 2,
  },
  macroLbl: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  macroVal: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  hydrationQuickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  hydrationLabel: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
  },
  hydrationValue: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  hydrationBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  smallActionBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  smallActionText: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
  },
  smallActionBtnDark: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.text,
  },
  smallActionTextDark: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: '#FFFFFF',
  },
  twoColCards: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfCard: {
    flex: 1,
    gap: 6,
  },
  badgeScore: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  halfCardVal: {
    fontSize: 20,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  halfCardSub: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  halfCardFooter: {
    fontSize: 11.5,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
    marginTop: 4,
  },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayBubble: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  dayBubbleDone: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  dayBubbleActive: {
    borderColor: colors.text,
    borderWidth: 1.5,
  },
  dayBubbleText: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
  },
  dayBubbleTextDone: {
    color: '#FFFFFF',
  },
  chartSection: {
    gap: spacing.sm,
    overflow: 'hidden',
  },
  chartLabel: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.textSecondary,
  },
  trendHighlight: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
  },
  axisText: {
    fontSize: 10,
    color: colors.textTertiary,
  },
  setList: {
    gap: spacing.sm,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm + 3,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  setRowActive: {
    borderColor: colors.text,
    borderWidth: 1.5,
    backgroundColor: colors.surface,
  },
  setRowDone: {
    opacity: 0.72,
  },
  setStatusCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setStatusCircleDone: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  setStatusCircleActive: {
    backgroundColor: colors.textSecondary,
    borderColor: colors.textSecondary,
  },
  setExerciseTitle: {
    fontSize: 13.5,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
  },
  setTextDone: {
    textDecorationLine: 'line-through',
    color: colors.textSecondary,
  },
  setPrescription: {
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  setBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  setBadgeText: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  budgetGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  budgetTile: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm + 2,
  },
  budgetVal: {
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
  },
  budgetLbl: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  nutrientLbl: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
  },
  nutrientVal: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  trackBar: {
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  trackFill: {
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.text,
  },
  mineralGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 4,
  },
  mineralTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm + 2,
    gap: 2,
  },
  mineralName: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.text,
  },
  mineralPct: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700',
    color: colors.text,
  },
  mineralVal: {
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  customMealRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  customMealInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.text,
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm + 3,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mealRowPlanned: {
    borderStyle: 'dashed',
    borderColor: colors.text,
    backgroundColor: colors.surface,
  },
  mealSlot: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    color: colors.textSecondary,
  },
  hypnoBar: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    gap: 2,
  },
  hypnoSeg: {
    height: 14,
  },
  primingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.8,
  },
});
