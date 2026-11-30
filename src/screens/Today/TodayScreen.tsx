import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HealthLogModal } from '@/components/HealthLogModal';
import { ProposalCard } from '@/components/ProposalCard';
import { ShaperMascot } from '@/components/ShaperMascot';
import { TaskEditorModal } from '@/components/TaskEditorModal';
import { CATEGORIES, CATEGORY_ORDER, colors, fonts, radius, spacing, typography } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';
import type { Category, HealthLogType, ISODate, Task, TaskStatus } from '@/types';
import { addDays, addMinutes, formatDuration, nowHHMM, parseISODate, toMinutes, today } from '@/utils/date';

// Curated palette inspired directly by the Structured habit timeline design
const TIMELINE_PALETTE = {
  coral: '#EB9486',
  steelBlue: '#6384A6',
  deepNavy: '#2B4C6F',
  plumBerry: '#8C4A67',
  sageGreen: '#8CB86E',
  goldenAmber: '#F5B81C',
} as const;

interface QuickHabitBubble {
  id: string;
  title: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
  actionType?: 'toggle' | 'review' | 'water' | 'ai_plan';
}

const DEFAULT_HABIT_BUBBLES: QuickHabitBubble[] = [
  {
    id: 'habit-call-mum',
    title: 'Call Mum',
    color: TIMELINE_PALETTE.sageGreen,
    icon: 'call',
    actionType: 'toggle',
  },
  {
    id: 'habit-structure-tomorrow',
    title: 'Structure\nTomorrow',
    color: TIMELINE_PALETTE.coral,
    icon: 'checkmark-circle-outline',
    actionType: 'ai_plan',
  },
  {
    id: 'habit-book-vacation',
    title: 'Book\nVacation',
    color: TIMELINE_PALETTE.goldenAmber,
    icon: 'sunny',
    actionType: 'toggle',
  },
  {
    id: 'habit-hydrate',
    title: 'Hydrate\n+250ml',
    color: TIMELINE_PALETTE.steelBlue,
    icon: 'water',
    actionType: 'water',
  },
  {
    id: 'habit-daily-review',
    title: 'Daily\nReview',
    color: TIMELINE_PALETTE.deepNavy,
    icon: 'moon',
    actionType: 'review',
  },
];

interface TimelineDisplayItem {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
  status: TaskStatus;
  category: Category;
  activeRemainingLabel?: string;
   activeMidTime?: string;
  isDemo?: boolean;
  rawTask?: Task;
}

const STARTER_TIMELINE_ITEMS: TimelineDisplayItem[] = [
  {
    id: 'demo-rise-and-shine',
    title: 'Rise and Shine',
    startTime: '08:30',
    endTime: '08:45',
    durationMin: 15,
    color: TIMELINE_PALETTE.coral,
    icon: 'alarm-outline',
    status: 'pending',
    category: 'habits',
    isDemo: true,
  },
  {
    id: 'demo-yoga-workout',
    title: 'Yoga Workout',
    startTime: '09:00',
    endTime: '10:00',
    durationMin: 60,
    color: TIMELINE_PALETTE.steelBlue,
    icon: 'body-outline',
    status: 'pending',
    category: 'health',
    activeRemainingLabel: '19m remaining',
    activeMidTime: '09:41',
    isDemo: true,
  },
  {
    id: 'demo-take-a-shower',
    title: 'Take a Shower',
    startTime: '10:00',
    endTime: '10:15',
    durationMin: 15,
    color: TIMELINE_PALETTE.deepNavy,
    icon: 'water-outline',
    status: 'pending',
    category: 'habits',
    isDemo: true,
  },
  {
    id: 'demo-have-a-coffee',
    title: 'Have a Coffee',
    startTime: '10:15',
    endTime: '10:30',
    durationMin: 15,
    color: TIMELINE_PALETTE.plumBerry,
    icon: 'cafe-outline',
    status: 'pending',
    category: 'habits',
    isDemo: true,
  },
  {
    id: 'demo-bike-to-office',
    title: 'Bike to Office',
    startTime: '10:30',
    endTime: '11:00',
    durationMin: 30,
    color: TIMELINE_PALETTE.sageGreen,
    icon: 'bicycle-outline',
    status: 'pending',
    category: 'work',
    isDemo: true,
  },
];

const WEEK_MINI_DOTS: { color: string; icon: keyof typeof Ionicons.glyphMap }[][] = [
  [
    { color: TIMELINE_PALETTE.sageGreen, icon: 'leaf' },
    { color: TIMELINE_PALETTE.coral, icon: 'walk' },
    { color: TIMELINE_PALETTE.coral, icon: 'alarm' },
    { color: TIMELINE_PALETTE.steelBlue, icon: 'restaurant' },
  ],
  [
    { color: TIMELINE_PALETTE.steelBlue, icon: 'moon' },
    { color: TIMELINE_PALETTE.steelBlue, icon: 'water' },
    { color: TIMELINE_PALETTE.steelBlue, icon: 'barbell' },
    { color: TIMELINE_PALETTE.deepNavy, icon: 'moon' },
  ],
  [
    { color: TIMELINE_PALETTE.steelBlue, icon: 'moon' },
    { color: TIMELINE_PALETTE.steelBlue, icon: 'water' },
    { color: TIMELINE_PALETTE.steelBlue, icon: 'book' },
    { color: TIMELINE_PALETTE.steelBlue, icon: 'moon' },
  ],
  [
    { color: TIMELINE_PALETTE.goldenAmber, icon: 'sunny' },
    { color: TIMELINE_PALETTE.coral, icon: 'alarm' },
    { color: TIMELINE_PALETTE.steelBlue, icon: 'body' },
    { color: TIMELINE_PALETTE.deepNavy, icon: 'water' },
    { color: TIMELINE_PALETTE.plumBerry, icon: 'cafe' },
  ],
  [
    { color: TIMELINE_PALETTE.coral, icon: 'alarm' },
    { color: TIMELINE_PALETTE.coral, icon: 'book' },
    { color: TIMELINE_PALETTE.coral, icon: 'heart' },
    { color: TIMELINE_PALETTE.sageGreen, icon: 'bicycle' },
  ],
  [
    { color: TIMELINE_PALETTE.coral, icon: 'alarm' },
    { color: TIMELINE_PALETTE.coral, icon: 'walk' },
    { color: TIMELINE_PALETTE.coral, icon: 'sunny' },
    { color: TIMELINE_PALETTE.sageGreen, icon: 'leaf' },
  ],
  [
    { color: TIMELINE_PALETTE.sageGreen, icon: 'leaf' },
    { color: TIMELINE_PALETTE.coral, icon: 'heart' },
    { color: TIMELINE_PALETTE.coral, icon: 'sunny' },
    { color: TIMELINE_PALETTE.steelBlue, icon: 'moon' },
  ],
];

function resolveVisualStyleForTask(task: Task, idx: number): {
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
} {
  const lower = task.title.toLowerCase();
  if (lower.includes('wake') || lower.includes('rise') || lower.includes('morning') || lower.includes('alarm')) {
    return { color: TIMELINE_PALETTE.coral, icon: 'alarm-outline' };
  }
  if (
    lower.includes('yoga') ||
    lower.includes('workout') ||
    lower.includes('gym') ||
    lower.includes('run') ||
    lower.includes('exercise')
  ) {
    return { color: TIMELINE_PALETTE.steelBlue, icon: 'body-outline' };
  }
  if (lower.includes('shower') || lower.includes('bath') || lower.includes('wash') || lower.includes('water')) {
    return { color: TIMELINE_PALETTE.deepNavy, icon: 'water-outline' };
  }
  if (
    lower.includes('coffee') ||
    lower.includes('tea') ||
    lower.includes('breakfast') ||
    lower.includes('lunch') ||
    lower.includes('dinner') ||
    lower.includes('meal')
  ) {
    return { color: TIMELINE_PALETTE.plumBerry, icon: 'cafe-outline' };
  }
  if (lower.includes('bike') || lower.includes('commute') || lower.includes('walk') || lower.includes('office')) {
    return { color: TIMELINE_PALETTE.sageGreen, icon: 'bicycle-outline' };
  }
  if (task.category === 'health') return { color: TIMELINE_PALETTE.steelBlue, icon: 'fitness-outline' };
  if (task.category === 'education') return { color: TIMELINE_PALETTE.deepNavy, icon: 'book-outline' };
  if (task.category === 'work') return { color: TIMELINE_PALETTE.sageGreen, icon: 'briefcase-outline' };
  if (task.category === 'goals') return { color: TIMELINE_PALETTE.goldenAmber, icon: 'flag-outline' };

  const fallbackColors = [
    TIMELINE_PALETTE.coral,
    TIMELINE_PALETTE.steelBlue,
    TIMELINE_PALETTE.deepNavy,
    TIMELINE_PALETTE.plumBerry,
    TIMELINE_PALETTE.sageGreen,
    TIMELINE_PALETTE.goldenAmber,
  ];
  return {
    color: fallbackColors[idx % fallbackColors.length],
    icon: 'checkmark-circle-outline',
  };
}

function getMondayOfWeek(dateIso: ISODate): ISODate {
  const d = parseISODate(dateIso);
  const day = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  return addDays(dateIso, diffToMon);
}

export function TodayScreen() {
  const {
    tasks,
    missedTasks,
    insights,
    pendingProposals,
    healthGuidance,
    loading,
    error,
    selectedDate,
    setSelectedDate,
    refreshAll,
    addTask,
    editTask,
    changeTaskStatus,
    dismissInsight,
    recordWater,
    recordSleep,
    recordExercise,
    recordMeal,
    recordWeight,
    approveProposal,
    rejectProposal,
    setPendingAssistantPrompt,
  } = useAppStore();

  const [refreshing, setRefreshing] = useState(false);
  const [filterCategory, setFilterCategory] = useState<Category | 'all'>('all');
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [healthModalVisible, setHealthModalVisible] = useState(false);

  // Interactive completion state for starter demo habits & top circular bubbles
  const [completedBubbleIds, setCompletedBubbleIds] = useState<Record<string, boolean>>({});
  const [completedDemoTimelineIds, setCompletedDemoTimelineIds] = useState<Record<string, boolean>>({});

  const activeDate = selectedDate || today();

  const headerDateParts = useMemo(() => {
    const d = parseISODate(activeDate);
    const dayNum = d.getDate();
    const monthName = d.toLocaleDateString('en-US', { month: 'long' });
    const yearNum = d.getFullYear();
    return { dayNum, monthName, yearNum };
  }, [activeDate]);

  const weekDays = useMemo(() => {
    const mon = getMondayOfWeek(activeDate);
    const shortLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return shortLabels.map((label, idx) => {
      const iso = addDays(mon, idx);
      const dayNumber = parseISODate(iso).getDate();
      return {
        label,
        iso,
        dayNumber,
        isSelected: iso === activeDate,
        isToday: iso === today(),
        dots: WEEK_MINI_DOTS[idx % WEEK_MINI_DOTS.length],
      };
    });
  }, [activeDate]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  // Top circular anytime habits: combine unscheduled SQLite tasks + default quick habit bubbles
  const anytimeTasks = useMemo(
    () => tasks.filter((t) => !t.startTime && (filterCategory === 'all' || t.category === filterCategory)),
    [tasks, filterCategory]
  );

  // Timeline items: use real scheduled SQLite tasks if present; otherwise display the interactive starter timeline
  const timelineItems: TimelineDisplayItem[] = useMemo(() => {
    const timed = tasks
      .filter((t) => Boolean(t.startTime))
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

    const sourceList: TimelineDisplayItem[] =
      timed.length > 0
        ? timed.map((t, idx) => {
            const start = t.startTime || '09:00';
            const end = addMinutes(start, t.durationMin || 30);
            const vis = resolveVisualStyleForTask(t, idx);
            const curMin = toMinutes(nowHHMM());
            const sMin = toMinutes(start);
            const eMin = toMinutes(end);
            const isNow = activeDate === today() && t.status === 'pending' && curMin >= sMin && curMin < eMin;

            return {
              id: t.id,
              title: t.title,
              startTime: start,
              endTime: end,
              durationMin: t.durationMin || 30,
              color: vis.color,
              icon: vis.icon,
              status: t.status,
              category: t.category,
              activeRemainingLabel: isNow ? `${Math.max(1, eMin - curMin)}m remaining` : undefined,
              activeMidTime: isNow ? nowHHMM() : undefined,
              isDemo: false,
              rawTask: t,
            };
          })
        : STARTER_TIMELINE_ITEMS.map((item) => ({
            ...item,
            status: completedDemoTimelineIds[item.id] ? ('completed' as TaskStatus) : ('pending' as TaskStatus),
          }));

    if (filterCategory === 'all') return sourceList;
    return sourceList.filter((item) => item.category === filterCategory);
  }, [tasks, filterCategory, activeDate, completedDemoTimelineIds]);

  const completedCount = useMemo(
    () => timelineItems.filter((item) => item.status === 'completed').length,
    [timelineItems]
  );

  const handleToggleTimelineItem = async (item: TimelineDisplayItem) => {
    triggerHaptic();
    if (item.isDemo) {
      setCompletedDemoTimelineIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
      return;
    }
    const nextStatus: TaskStatus = item.status === 'completed' ? 'pending' : 'completed';
    await changeTaskStatus(item.id, nextStatus);
  };

  const handlePressBubble = async (bubble: QuickHabitBubble) => {
    triggerHaptic();
    if (bubble.actionType === 'water') {
      await recordWater(0.25);
      setCompletedBubbleIds((prev) => ({ ...prev, [bubble.id]: true }));
      return;
    }
    if (bubble.actionType === 'review') {
      setPendingAssistantPrompt({
        mode: 'review',
        text: 'Let us do my daily evening review.',
        autoSend: true,
      });
      router.push('/(tabs)/assistant');
      return;
    }
    if (bubble.actionType === 'ai_plan') {
      setCompletedBubbleIds((prev) => ({ ...prev, [bubble.id]: !prev[bubble.id] }));
      return;
    }
    setCompletedBubbleIds((prev) => ({ ...prev, [bubble.id]: !prev[bubble.id] }));
  };

  const handleAskReschedule = (task: Task) => {
    setPendingAssistantPrompt({
      mode: 'chat',
      text: `I missed "${task.title}" (${task.date}, ${task.durationMin} min). Can you help me reschedule it?`,
      autoSend: true,
    });
    router.push('/(tabs)/assistant');
  };

  const handleHealthLog = async (type: HealthLogType, primary: string, secondary?: string) => {
    const num = Number(primary);
    switch (type) {
      case 'water':
        if (num > 0) await recordWater(num);
        break;
      case 'sleep':
        if (num > 0) await recordSleep(num);
        break;
      case 'exercise':
        if (num > 0) await recordExercise(num, secondary || 'Exercise');
        break;
      case 'meal':
        await recordMeal(primary);
        break;
      case 'weight':
        if (num > 0) await recordWeight(num);
        break;
    }
  };

  if (loading && !tasks.length) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <ShaperMascot size={72} isThinking interactive={false} />
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={styles.loadingText}>Preparing your day…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* =================================================================== */}
      {/* TOP CALENDAR HEADER ("30. November 2026 ›" + 7-DAY WEEK STRIP)      */}
      {/* =================================================================== */}
      <View style={styles.calendarHeader}>
        <View style={styles.topTitleRow}>
          <Pressable
            onPress={() => {
              triggerHaptic();
              void setSelectedDate(today());
            }}
            style={styles.dateTitlePressable}
          >
            <Text style={styles.dateTitleDark}>
              {headerDateParts.dayNum}. {headerDateParts.monthName}{' '}
            </Text>
            <Text style={styles.dateTitleCoral}>{headerDateParts.yearNum} ›</Text>
          </Pressable>

          <View style={styles.headerActions}>
            <ShaperMascot
              size={38}
              celebrate={timelineItems.length > 0 && completedCount === timelineItems.length}
              isHappy={completedCount > 0}
            />
            <Pressable
              onPress={() => {
                triggerHaptic();
                setEditingTask(null);
                setEditorVisible(true);
              }}
              style={({ pressed }) => [styles.headerIconBtn, pressed && { opacity: 0.7 }]}
              accessibilityLabel="Add activity"
            >
              <Ionicons name="add" size={21} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/settings')}
              style={({ pressed }) => [styles.headerIconBtn, pressed && { opacity: 0.7 }]}
              accessibilityLabel="Settings"
            >
              <Ionicons name="settings-outline" size={19} color={colors.text} />
            </Pressable>
          </View>
        </View>

        {/* 7-Day Weekly Calendar Strip with Overlapping Mini Activity Icons */}
        <View style={styles.weekStripRow}>
          {weekDays.map((day) => (
            <Pressable
              key={day.iso}
              onPress={() => {
                triggerHaptic();
                void setSelectedDate(day.iso);
              }}
              style={styles.weekDayCol}
            >
              <Text style={[styles.weekDayLabel, day.isSelected && styles.weekDayLabelSelected]}>
                {day.label}
              </Text>
              <View style={[styles.weekDayNumCircle, day.isSelected && styles.weekDayNumCircleSelected]}>
                <Text style={[styles.weekDayNumText, day.isSelected && styles.weekDayNumTextSelected]}>
                  {day.dayNumber}
                </Text>
              </View>

              {/* Overlapping mini colored activity icon dots under each day */}
              <View style={styles.weekDotsRow}>
                {day.dots.map((dot, dIdx) => (
                  <View
                    key={`${day.iso}-dot-${dIdx}`}
                    style={[
                      styles.weekMiniDot,
                      {
                        backgroundColor: dot.color,
                        marginLeft: dIdx === 0 ? 0 : -4,
                        zIndex: 10 - dIdx,
                      },
                    ]}
                  >
                    <Ionicons name={dot.icon} size={7.5} color="#FFFFFF" />
                  </View>
                ))}
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      {/* =================================================================== */}
      {/* WHITE ROUNDED BOTTOM SHEET: HABIT BUBBLES + VERTICAL TIMELINE       */}
      {/* =================================================================== */}
      <View style={styles.sheetContainer}>
        <View style={styles.sheetHandleWrap}>
          <View style={styles.sheetHandle} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* 1. HORIZONTAL CIRCULAR ANYTIME HABITS & QUICK ROUTINES ROW */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.bubblesRow}
          >
            {anytimeTasks.map((task, idx) => {
              const vis = resolveVisualStyleForTask(task, idx);
              const isDone = task.status === 'completed';
              return (
                <Pressable
                  key={task.id}
                  onPress={() => void changeTaskStatus(task.id, isDone ? 'pending' : 'completed')}
                  onLongPress={() => {
                    setEditingTask(task);
                    setEditorVisible(true);
                  }}
                  style={styles.bubbleItem}
                >
                  <View style={[styles.bubbleCircle, { backgroundColor: vis.color }, isDone && styles.bubbleDone]}>
                    <Ionicons name={isDone ? 'checkmark' : vis.icon} size={26} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.bubbleLabel, isDone && styles.bubbleLabelDone]} numberOfLines={2}>
                    {task.title}
                  </Text>
                </Pressable>
              );
            })}

            {DEFAULT_HABIT_BUBBLES.map((bubble) => {
              const isDone = Boolean(completedBubbleIds[bubble.id]);
              const subtitle =
                bubble.id === 'habit-hydrate' && healthGuidance
                  ? `Hydrate\n${healthGuidance.todayWaterLiters}/${healthGuidance.recommendedWaterLiters}L`
                  : bubble.title;
              return (
                <Pressable
                  key={bubble.id}
                  onPress={() => void handlePressBubble(bubble)}
                  onLongPress={() => {
                    if (bubble.actionType === 'water') setHealthModalVisible(true);
                  }}
                  style={styles.bubbleItem}
                >
                  <View style={[styles.bubbleCircle, { backgroundColor: bubble.color }, isDone && styles.bubbleDone]}>
                    <Ionicons name={isDone ? 'checkmark' : bubble.icon} size={26} color="#FFFFFF" />
                    {isDone ? (
                      <View style={styles.bubbleCheckBadge}>
                        <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.bubbleLabel, isDone && styles.bubbleLabelDone]} numberOfLines={2}>
                    {subtitle}
                  </Text>
                </Pressable>
              );
            })}

            {/* Add New Habit / Task Bubble */}
            <Pressable
              onPress={() => {
                triggerHaptic();
                setEditingTask(null);
                setEditorVisible(true);
              }}
              style={styles.bubbleItem}
            >
              <View style={styles.bubbleAddCircle}>
                <Ionicons name="add" size={26} color={colors.textSecondary} />
              </View>
              <Text style={styles.bubbleLabel} numberOfLines={2}>
                {'New\nActivity'}
              </Text>
            </Pressable>
          </ScrollView>

          {/* Compact Filter & Quick Health Bar */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <FilterPill
              label="All"
              active={filterCategory === 'all'}
              onPress={() => setFilterCategory('all')}
            />
            {CATEGORY_ORDER.map((cat) => (
              <FilterPill
                key={cat}
                label={CATEGORIES[cat].label}
                active={filterCategory === cat}
                onPress={() => setFilterCategory(cat)}
              />
            ))}
            <Pressable
              onPress={() => setHealthModalVisible(true)}
              style={styles.healthChip}
            >
              <Ionicons name="water-outline" size={13} color={TIMELINE_PALETTE.steelBlue} />
              <Text style={styles.healthChipText}>Log Health</Text>
            </Pressable>
          </ScrollView>

          {/* Pending AI Proposals (if any) */}
          {pendingProposals.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Needs Your Approval</Text>
              {pendingProposals.map((p) => (
                <ProposalCard
                  key={p.id}
                  proposal={p}
                  onApprove={async (id) => {
                    await approveProposal(id);
                  }}
                  onReject={rejectProposal}
                />
              ))}
            </View>
          ) : null}

          {/* Missed Tasks Banner (if any) */}
          {missedTasks.length > 0 ? (
            <View style={styles.missedBanner}>
              <View style={styles.missedLeft}>
                <Ionicons name="alert-circle" size={18} color={TIMELINE_PALETTE.coral} />
                <Text style={styles.missedText}>
                  {missedTasks.length} missed {missedTasks.length === 1 ? 'activity' : 'activities'} need rescheduling
                </Text>
              </View>
              <Pressable
                onPress={() => handleAskReschedule(missedTasks[0])}
                style={styles.missedBtn}
              >
                <Text style={styles.missedBtnText}>Fix with AI</Text>
              </Pressable>
            </View>
          ) : null}

          {/* AI Insights (if any) */}
          {insights.length > 0 ? (
            <View style={styles.insightBanner}>
              <Ionicons name="sparkles-outline" size={16} color={TIMELINE_PALETTE.deepNavy} />
              <Text style={styles.insightBannerText} numberOfLines={2}>
                {insights[0].title}: {insights[0].body}
              </Text>
              <Pressable onPress={() => dismissInsight(insights[0].id)} hitSlop={8}>
                <Ionicons name="close" size={16} color={colors.textTertiary} />
              </Pressable>
            </View>
          ) : null}

          {/* =============================================================== */}
          {/* 2. VERTICAL PROPORTIONAL TIME-BLOCKED HABIT & ACTIVITY TIMELINE */}
          {/* =============================================================== */}
          <View style={styles.timelineList}>
            {timelineItems.map((item, idx) => {
              const isDone = item.status === 'completed';
              const isLast = idx === timelineItems.length - 1;
              const nextItem = !isLast ? timelineItems[idx + 1] : null;
              const showBottomEndTime = isLast || (nextItem && nextItem.startTime !== item.endTime);

              // Proportional pill height matching the reference screenshot:
              // 15m -> 56px circle; 30m -> 84px capsule; 45-60m+ -> 134px tall capsule
              const nodeHeight =
                item.durationMin <= 15
                  ? 56
                  : item.durationMin <= 30
                    ? 84
                    : Math.min(156, Math.max(126, item.durationMin * 2.2));

              const timeRangeSubtitle = item.activeRemainingLabel
                ? item.activeRemainingLabel
                : `${item.startTime}–${item.endTime} (${formatDuration(item.durationMin)})`;

              return (
                <View key={item.id} style={styles.timelineRow}>
                  {/* LEFT TIME GUTTER */}
                  <View style={[styles.timeGutter, { minHeight: nodeHeight + 18 }]}>
                    <Text style={styles.timeText}>{item.startTime}</Text>
                    {item.activeMidTime ? (
                      <Text style={styles.timeTextActiveNow}>{item.activeMidTime}</Text>
                    ) : null}
                    {showBottomEndTime ? (
                      <Text style={styles.timeTextBottom}>{item.endTime}</Text>
                    ) : null}
                  </View>

                  {/* CENTER VERTICAL TRACK & PROPORTIONAL CAPSULE / CIRCLE NODE */}
                  <View style={[styles.nodeCol, { minHeight: nodeHeight + 18 }]}>
                    {/* Continuous vertical connector line behind nodes */}
                    {!isLast ? <View style={styles.verticalConnectorLine} /> : null}

                    <Pressable
                      onPress={() => {
                        if (item.rawTask) {
                          setEditingTask(item.rawTask);
                          setEditorVisible(true);
                        } else {
                          void handleToggleTimelineItem(item);
                        }
                      }}
                      style={[
                        styles.timelineNode,
                        {
                          height: nodeHeight,
                          backgroundColor: item.color,
                        },
                        isDone && styles.timelineNodeDone,
                      ]}
                    >
                      <Ionicons name={item.icon} size={24} color="#FFFFFF" />
                    </Pressable>
                  </View>

                  {/* CENTER-RIGHT ACTIVITY DETAILS */}
                  <Pressable
                    onPress={() => {
                      if (item.rawTask) {
                        setEditingTask(item.rawTask);
                        setEditorVisible(true);
                      } else {
                        void handleToggleTimelineItem(item);
                      }
                    }}
                    style={styles.detailsCol}
                  >
                    <Text style={styles.timelineMetaText}>{timeRangeSubtitle}</Text>
                    <Text
                      style={[
                        styles.timelineTitleText,
                        isDone && styles.timelineTitleTextDone,
                      ]}
                      numberOfLines={2}
                    >
                      {item.title}
                    </Text>
                  </Pressable>

                  {/* RIGHT COLORED CIRCULAR COMPLETION RADIO RING */}
                  <Pressable
                    onPress={() => void handleToggleTimelineItem(item)}
                    hitSlop={12}
                    style={[
                      styles.radioCircle,
                      {
                        borderColor: item.color,
                        backgroundColor: isDone ? item.color : 'transparent',
                      },
                    ]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isDone }}
                    accessibilityLabel={`Mark ${item.title} as ${isDone ? 'pending' : 'completed'}`}
                  >
                    {isDone ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
                  </Pressable>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>

      <TaskEditorModal
        visible={editorVisible}
        initialTask={editingTask}
        defaultDate={activeDate}
        onClose={() => setEditorVisible(false)}
        onSave={async (data, existingId) => {
          if (existingId) {
            await editTask(existingId, data);
          } else {
            await addTask(data);
          }
        }}
      />

      <HealthLogModal
        visible={healthModalVisible}
        onClose={() => setHealthModalVisible(false)}
        onLog={handleHealthLog}
      />
    </SafeAreaView>
  );
}

function FilterPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.filterPill, active && styles.filterPillActive]}
    >
      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F3F2EE',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
  },

  // Top Warm Off-White Calendar Header
  calendarHeader: {
    backgroundColor: '#F3F2EE',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  topTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  dateTitlePressable: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexShrink: 1,
  },
  dateTitleDark: {
    fontFamily: fonts.headingBold,
    fontSize: 25,
    color: '#0A0A0A',
    letterSpacing: -0.6,
  },
  dateTitleCoral: {
    fontFamily: fonts.headingBold,
    fontSize: 25,
    color: TIMELINE_PALETTE.coral,
    letterSpacing: -0.4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E3DC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 7-Day Weekly Strip
  weekStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  weekDayCol: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  weekDayLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: '#8C8881',
  },
  weekDayLabelSelected: {
    fontFamily: fonts.cardSemiBold,
    color: '#57534E',
  },
  weekDayNumCircle: {
    width: 33,
    height: 33,
    borderRadius: 16.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDayNumCircleSelected: {
    backgroundColor: TIMELINE_PALETTE.coral,
  },
  weekDayNumText: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: '#0A0A0A',
  },
  weekDayNumTextSelected: {
    color: '#FFFFFF',
  },
  weekDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    height: 15,
  },
  weekMiniDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: '#F3F2EE',
  },

  // White Rounded Bottom Sheet
  sheetContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
  },
  sheetHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  sheetHandle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#DDDAD3',
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 32,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.danger,
  },

  // Top Circular Anytime Habit Bubbles Row
  bubblesRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 22,
    paddingVertical: spacing.sm,
    paddingHorizontal: 4,
  },
  bubbleItem: {
    alignItems: 'center',
    width: 72,
    gap: 7,
  },
  bubbleCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  bubbleDone: {
    opacity: 0.78,
  },
  bubbleCheckBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#0A0A0A',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleAddCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#F5F4F0',
    borderWidth: 1.5,
    borderColor: '#E2E0D8',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleLabel: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12.5,
    lineHeight: 16,
    color: '#18181B',
    textAlign: 'center',
  },
  bubbleLabelDone: {
    textDecorationLine: 'line-through',
    color: '#8C8881',
  },

  // Compact Filter Pills Row
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 6,
    paddingBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#F5F4F0',
  },
  filterPillActive: {
    backgroundColor: '#18181B',
  },
  filterText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12.5,
    color: '#71717A',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  healthChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#EFF4F8',
  },
  healthChipText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12.5,
    color: TIMELINE_PALETTE.deepNavy,
  },

  // Banners
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  missedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FDF3F1',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  missedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  missedText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: '#44403C',
    flex: 1,
  },
  missedBtn: {
    backgroundColor: TIMELINE_PALETTE.coral,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  missedBtnText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  insightBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F4F6F9',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  insightBannerText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12.5,
    color: '#334155',
    flex: 1,
    lineHeight: 17,
  },

  // Vertical Proportional Timeline
  timelineList: {
    paddingTop: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeGutter: {
    width: 48,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    paddingVertical: 2,
    paddingRight: 6,
  },
  timeText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: '#78716C',
  },
  timeTextActiveNow: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: '#0A0A0A',
  },
  timeTextBottom: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: '#78716C',
  },
  nodeCol: {
    width: 62,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 6,
  },
  verticalConnectorLine: {
    position: 'absolute',
    top: 28,
    bottom: -28,
    width: 2.5,
    backgroundColor: '#D6D3CD',
    zIndex: 0,
  },
  timelineNode: {
    width: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  timelineNodeDone: {
    opacity: 0.72,
  },
  detailsCol: {
    flex: 1,
    paddingLeft: 10,
    paddingRight: 10,
    justifyContent: 'center',
    gap: 2,
  },
  timelineMetaText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13.5,
    color: '#78716C',
  },
  timelineTitleText: {
    fontFamily: fonts.headingBold,
    fontSize: 18.5,
    color: '#0A0A0A',
    letterSpacing: -0.3,
  },
  timelineTitleTextDone: {
    textDecorationLine: 'line-through',
    color: '#A8A29E',
  },
  radioCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
});
