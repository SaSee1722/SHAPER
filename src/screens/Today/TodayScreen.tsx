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
import {
  CATEGORIES,
  CATEGORY_ORDER,
  colors,
  fonts,
  radius,
  spacing,
  typography,
} from '@/constants/theme';
import { HealthLogModal } from '@/components/HealthLogModal';
import { ProposalCard } from '@/components/ProposalCard';
import { ShaperMascot } from '@/components/ShaperMascot';
import { TaskEditorModal } from '@/components/TaskEditorModal';
import { useAppStore } from '@/store/useAppStore';
import type { Category, HHMM, HealthLogType, ISODate, Task, TaskStatus } from '@/types';
import {
  addDays,
  addMinutes,
  formatDuration,
  nowHHMM,
  parseISODate,
  toMinutes,
  today,
} from '@/utils/date';

const SHORT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_MINI_ICONS: (keyof typeof Ionicons.glyphMap)[][] = [
  ['alarm-outline', 'barbell-outline', 'restaurant-outline'],
  ['moon-outline', 'water-outline', 'book-outline', 'moon-outline'],
  ['moon-outline', 'code-slash-outline', 'walk-outline', 'moon-outline'],
  ['sunny-outline', 'body-outline', 'water-outline', 'cafe-outline'],
  ['alarm-outline', 'briefcase-outline', 'bicycle-outline'],
  ['sunny-outline', 'fitness-outline', 'leaf-outline'],
  ['book-outline', 'heart-outline', 'moon-outline'],
];

const MINI_SHADES = ['#0A0A0A', '#2E2E2E', '#525252', '#737373'];

function getSmartTaskIcon(task: Task): keyof typeof Ionicons.glyphMap {
  const t = task.title.toLowerCase();
  if (t.includes('wake') || t.includes('rise') || t.includes('morning') || t.includes('alarm')) {
    return 'alarm-outline';
  }
  if (t.includes('yoga') || t.includes('stretch') || t.includes('mobility')) {
    return 'body-outline';
  }
  if (t.includes('workout') || t.includes('gym') || t.includes('lift') || t.includes('train') || t.includes('hiit')) {
    return 'barbell-outline';
  }
  if (t.includes('shower') || t.includes('bath') || t.includes('wash')) {
    return 'water-outline';
  }
  if (t.includes('coffee') || t.includes('tea') || t.includes('cafe')) {
    return 'cafe-outline';
  }
  if (t.includes('breakfast') || t.includes('lunch') || t.includes('dinner') || t.includes('meal') || t.includes('eat')) {
    return 'restaurant-outline';
  }
  if (t.includes('bike') || t.includes('cycle') || t.includes('commute')) {
    return 'bicycle-outline';
  }
  if (t.includes('run') || t.includes('walk') || t.includes('steps') || t.includes('jog')) {
    return 'walk-outline';
  }
  if (t.includes('call') || t.includes('phone') || t.includes('mum') || t.includes('family')) {
    return 'call-outline';
  }
  if (t.includes('study') || t.includes('read') || t.includes('learn') || t.includes('course') || t.includes('book')) {
    return 'book-outline';
  }
  if (t.includes('code') || t.includes('dev') || t.includes('build') || t.includes('python')) {
    return 'code-slash-outline';
  }
  if (t.includes('sleep') || t.includes('bed') || t.includes('night') || t.includes('wind')) {
    return 'moon-outline';
  }
  switch (task.category) {
    case 'health':
      return 'fitness-outline';
    case 'education':
      return 'book-outline';
    case 'work':
      return 'briefcase-outline';
    case 'habits':
      return 'repeat-outline';
    case 'goals':
    default:
      return 'flag-outline';
  }
}

function getCapsuleHeight(durationMin: number): number {
  if (durationMin <= 20) return 48;
  if (durationMin <= 35) return 72;
  if (durationMin <= 50) return 96;
  return 118;
}

function getCapsuleShade(task: Task, isCurrent: boolean): string {
  if (task.status === 'completed') return '#EFEFEF';
  if (isCurrent) return '#0A0A0A';
  switch (task.category) {
    case 'health':
      return '#171717';
    case 'work':
      return '#2B2B2B';
    case 'education':
      return '#3B3B3B';
    case 'habits':
      return '#222222';
    case 'goals':
    default:
      return '#333333';
  }
}

function getWeekDaysAround(centerIso: ISODate): { iso: ISODate; dayNum: number; shortDay: string; isToday: boolean }[] {
  const d = parseISODate(centerIso);
  // Find Monday of this week (getDay(): 0=Sun..6=Sat -> Monday offset)
  const jsDay = d.getDay();
  const diffToMon = jsDay === 0 ? -6 : 1 - jsDay;
  const monIso = addDays(centerIso, diffToMon);
  const todayIso = today();

  return SHORT_WEEKDAYS.map((shortDay, idx) => {
    const iso = addDays(monIso, idx);
    const parsed = parseISODate(iso);
    return {
      iso,
      dayNum: parsed.getDate(),
      shortDay,
      isToday: iso === todayIso,
    };
  });
}

export function TodayScreen() {
  const {
    tasks,
    missedTasks,
    insights,
    pendingProposals,
    healthGuidance,
    todayReview,
    selectedDate,
    loading,
    error,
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
  const [seedingRoutine, setSeedingRoutine] = useState(false);

  const activeDate = selectedDate || today();
  const parsedDate = useMemo(() => parseISODate(activeDate), [activeDate]);
  const dayMonthLabel = useMemo(() => {
    const day = parsedDate.getDate();
    const month = parsedDate.toLocaleDateString('en-US', { month: 'long' });
    return `${day}. ${month}`;
  }, [parsedDate]);
  const yearLabel = useMemo(() => `${parsedDate.getFullYear()} ›`, [parsedDate]);

  const weekDays = useMemo(() => getWeekDaysAround(activeDate), [activeDate]);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    const upcoming = tasks.filter((t) => t.status === 'pending').length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const doneMin = tasks.filter((t) => t.status === 'completed').reduce((s, t) => s + t.durationMin, 0);
    return { total, completed, upcoming, pct, doneMin };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (filterCategory === 'all') return tasks;
    return tasks.filter((t) => t.category === filterCategory);
  }, [tasks, filterCategory]);

  // Separate unscheduled/habit quick bubbles from timed timeline tasks
  const quickHabitTasks = useMemo(
    () => filteredTasks.filter((t) => !t.startTime || t.category === 'habits'),
    [filteredTasks]
  );

  // Timeline tasks sorted chronologically (timed tasks + fallback slot for any untimed tasks)
  const timelineTasks = useMemo(() => {
    const list = [...filteredTasks];
    return list.sort((a, b) => {
      const ta = a.startTime ? toMinutes(a.startTime) : 540;
      const tb = b.startTime ? toMinutes(b.startTime) : 540;
      return ta - tb;
    });
  }, [filteredTasks]);

  const currentMin = toMinutes(nowHHMM());
  const isViewingToday = activeDate === today();

  const handleStatusChange = async (id: string, status: TaskStatus) => {
    triggerHaptic();
    await changeTaskStatus(id, status);
  };

  const handleAskReschedule = (task: Task) => {
    setPendingAssistantPrompt({
      mode: 'chat',
      text: `I missed "${task.title}" (${task.date}, ${task.durationMin} min). Can you help me reschedule it?`,
      autoSend: true,
    });
    router.push('/(tabs)/assistant');
  };

  const handleStartReview = () => {
    triggerHaptic();
    setPendingAssistantPrompt({
      mode: 'review',
      text: 'Let us do my daily evening review.',
      autoSend: true,
    });
    router.push('/(tabs)/assistant');
  };

  const handleStructureTomorrow = () => {
    triggerHaptic();
    setPendingAssistantPrompt({
      mode: 'chat',
      text: 'Help me structure my schedule and habits for tomorrow.',
      autoSend: true,
    });
    router.push('/(tabs)/assistant');
  };

  const handleSeedSampleTimeline = async () => {
    if (seedingRoutine) return;
    triggerHaptic();
    setSeedingRoutine(true);
    try {
      const sample: {
        title: string;
        category: Category;
        startTime: HHMM;
        durationMin: number;
      }[] = [
        { title: 'Rise and Shine', category: 'habits', startTime: '08:30', durationMin: 15 },
        { title: 'Morning Mobility & Workout', category: 'health', startTime: '09:00', durationMin: 45 },
        { title: 'Take a Shower', category: 'habits', startTime: '10:00', durationMin: 15 },
        { title: 'Have a Coffee & Plan', category: 'habits', startTime: '10:15', durationMin: 15 },
        { title: 'Deep Work & Focus Block', category: 'work', startTime: '10:30', durationMin: 45 },
      ];
      for (const item of sample) {
        await addTask({
          title: item.title,
          category: item.category,
          date: activeDate,
          startTime: item.startTime,
          durationMin: item.durationMin,
          priority: 'medium',
        });
      }
    } finally {
      setSeedingRoutine(false);
    }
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

  const waterLiters = healthGuidance?.todayWaterLiters ?? 0;
  const waterTarget = healthGuidance?.recommendedWaterLiters ?? 2.5;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* =================================================================== */}
      {/* TOP CALENDAR HEADER & 7-DAY WEEK STRIP WITH MINI HABIT DOTS         */}
      {/* =================================================================== */}
      <View style={styles.calendarHeader}>
        <View style={styles.headerTopRow}>
          <Pressable
            onPress={() => {
              triggerHaptic();
              void setSelectedDate(today());
            }}
            style={styles.dateTitleRow}
          >
            <Text style={styles.dateHeroDayMonth}>{dayMonthLabel}</Text>
            <Text style={styles.dateHeroYear}>{yearLabel}</Text>
          </Pressable>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                triggerHaptic();
                setEditingTask(null);
                setEditorVisible(true);
              }}
              style={({ pressed }) => [styles.headerIconBtn, pressed && { opacity: 0.7 }]}
              accessibilityLabel="Add task or habit"
            >
              <Ionicons name="add" size={20} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={() => {
                triggerHaptic();
                router.push('/settings');
              }}
              style={({ pressed }) => [styles.headerIconBtn, pressed && { opacity: 0.7 }]}
              accessibilityLabel="Settings"
            >
              <Ionicons name="settings-outline" size={18} color={colors.text} />
            </Pressable>
          </View>
        </View>

        {/* 7-Day Week Strip with Stacked Mini Habit Icon Circles */}
        <View style={styles.weekStripRow}>
          {weekDays.map((wd, dayIdx) => {
            const isSelected = wd.iso === activeDate;
            const miniIcons = DAY_MINI_ICONS[dayIdx % DAY_MINI_ICONS.length];
            return (
              <Pressable
                key={wd.iso}
                onPress={() => {
                  triggerHaptic();
                  void setSelectedDate(wd.iso);
                }}
                style={styles.weekDayCol}
              >
                <Text
                  style={[
                    styles.weekDayLabel,
                    isSelected && styles.weekDayLabelActive,
                  ]}
                >
                  {wd.shortDay}
                </Text>

                <View
                  style={[
                    styles.weekDayCircle,
                    isSelected && styles.weekDayCircleActive,
                    !isSelected && wd.isToday && styles.weekDayCircleToday,
                  ]}
                >
                  <Text
                    style={[
                      styles.weekDayNum,
                      isSelected && styles.weekDayNumActive,
                    ]}
                  >
                    {wd.dayNum}
                  </Text>
                </View>

                {/* Overlapping Mini Activity/Habit Icon Cluster */}
                <View style={styles.miniIconCluster}>
                  {miniIcons.map((ic, i) => (
                    <View
                      key={i}
                      style={[
                        styles.miniIconDot,
                        {
                          backgroundColor: isSelected
                            ? '#0A0A0A'
                            : MINI_SHADES[i % MINI_SHADES.length],
                          marginLeft: i === 0 ? 0 : -4,
                        },
                      ]}
                    >
                      <Ionicons name={ic} size={7.5} color="#FFFFFF" />
                    </View>
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* =================================================================== */}
      {/* ELEVATED WHITE DAILY SHEET: CIRCULAR HABIT DOCK + CAPSULE TIMELINE  */}
      {/* =================================================================== */}
      <View style={styles.sheetContainer}>
        <View style={styles.sheetHandle} />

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

          {/* =============================================================== */}
          {/* HORIZONTAL CIRCULAR HABITS & ANYTIME TO-DO BUBBLE DOCK          */}
          {/* =============================================================== */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.bubbleDockRow}
          >
            {/* 1. User's Anytime To-Dos & Daily Habits */}
            {quickHabitTasks.map((ht) => {
              const done = ht.status === 'completed';
              return (
                <Pressable
                  key={ht.id}
                  onPress={() =>
                    void handleStatusChange(ht.id, done ? 'pending' : 'completed')
                  }
                  onLongPress={() => {
                    setEditingTask(ht);
                    setEditorVisible(true);
                  }}
                  style={styles.habitBubbleItem}
                >
                  <View
                    style={[
                      styles.habitBubbleCircle,
                      done ? styles.habitBubbleCircleDone : styles.habitBubbleCircleActive,
                    ]}
                  >
                    <Ionicons
                      name={done ? 'checkmark' : getSmartTaskIcon(ht)}
                      size={23}
                      color={done ? '#0A0A0A' : '#FFFFFF'}
                    />
                  </View>
                  <Text
                    numberOfLines={2}
                    style={[styles.habitBubbleLabel, done && styles.habitBubbleLabelDone]}
                  >
                    {ht.title}
                  </Text>
                </Pressable>
              );
            })}

            {/* 2. Quick Hydration Habit Bubble */}
            <Pressable
              onPress={() => {
                triggerHaptic();
                void recordWater(0.25);
              }}
              onLongPress={() => setHealthModalVisible(true)}
              style={styles.habitBubbleItem}
            >
              <View style={[styles.habitBubbleCircle, styles.habitBubbleCircleCharcoal]}>
                <Ionicons name="water-outline" size={23} color="#FFFFFF" />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {`Hydrate\n${waterLiters}/${waterTarget}L`}
              </Text>
            </Pressable>

            {/* 3. Structure Tomorrow AI Bubble */}
            <Pressable
              onPress={handleStructureTomorrow}
              style={styles.habitBubbleItem}
            >
              <View style={[styles.habitBubbleCircle, styles.habitBubbleCircleSlate]}>
                <Ionicons name="checkmark-circle-outline" size={23} color="#FFFFFF" />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {'Structure\nTomorrow'}
              </Text>
            </Pressable>

            {/* 4. Evening Daily Review Bubble */}
            <Pressable
              onPress={handleStartReview}
              style={styles.habitBubbleItem}
            >
              <View
                style={[
                  styles.habitBubbleCircle,
                  todayReview?.status === 'completed'
                    ? styles.habitBubbleCircleDone
                    : styles.habitBubbleCircleDark,
                ]}
              >
                <Ionicons
                  name="moon-outline"
                  size={22}
                  color={todayReview?.status === 'completed' ? '#0A0A0A' : '#FFFFFF'}
                />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {todayReview?.status === 'completed' ? 'Review\nComplete' : 'Evening\nReview'}
              </Text>
            </Pressable>

            {/* 5. Log Health Modal Bubble */}
            <Pressable
              onPress={() => {
                triggerHaptic();
                setHealthModalVisible(true);
              }}
              style={styles.habitBubbleItem}
            >
              <View style={[styles.habitBubbleCircle, styles.habitBubbleCircleOutline]}>
                <Ionicons name="pulse-outline" size={22} color="#0A0A0A" />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {'Log\nHealth'}
              </Text>
            </Pressable>

            {/* 6. New Task / Habit Bubble */}
            <Pressable
              onPress={() => {
                triggerHaptic();
                setEditingTask(null);
                setEditorVisible(true);
              }}
              style={styles.habitBubbleItem}
            >
              <View style={[styles.habitBubbleCircle, styles.habitBubbleCircleOutline]}>
                <Ionicons name="add" size={24} color="#0A0A0A" />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {'New\nActivity'}
              </Text>
            </Pressable>
          </ScrollView>

          {/* Compact Companion Status Bar + Category Filter */}
          <View style={styles.companionBar}>
            <ShaperMascot
              size={44}
              celebrate={stats.total > 0 && stats.pct === 100}
              motivate={stats.pct >= 50 && stats.pct < 100}
              isSad={missedTasks.length > 0 && stats.completed === 0}
              isHappy={stats.completed > 0}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.companionTitle}>
                {stats.total === 0
                  ? 'Ready to structure your day'
                  : `${stats.completed} of ${stats.total} completed (${stats.pct}%)`}
              </Text>
              <Text style={styles.companionSub}>
                {stats.total > 0
                  ? `${formatDuration(stats.doneMin)} logged · ${stats.upcoming} remaining`
                  : 'Tap a habit bubble above or build your timeline below'}
              </Text>
            </View>
            {missedTasks.length > 0 ? (
              <View style={styles.missedPill}>
                <Text style={styles.missedPillText}>{missedTasks.length} missed</Text>
              </View>
            ) : null}
          </View>

          {/* Category Filter Strip */}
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
          </ScrollView>

          {/* Pending AI Proposals */}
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

          {/* Proactive AI Insights */}
          {insights.length > 0 ? (
            <View style={styles.section}>
              {insights.slice(0, 1).map((ins) => (
                <View key={ins.id} style={styles.insightCard}>
                  <View style={styles.insightHeader}>
                    <Ionicons
                      name={ins.type === 'warning' ? 'alert-circle-outline' : 'bulb-outline'}
                      size={16}
                      color={colors.text}
                    />
                    <Text style={styles.insightTitle}>{ins.title}</Text>
                    <Pressable onPress={() => dismissInsight(ins.id)} hitSlop={8}>
                      <Ionicons name="close" size={16} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                  <Text style={styles.insightBody}>{ins.body}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* =============================================================== */}
          {/* PROPORTIONAL VERTICAL CAPSULE TIMELINE STREAM                   */}
          {/* =============================================================== */}
          <View style={styles.timelineSection}>
            {timelineTasks.length === 0 ? (
              <View style={styles.emptyCard}>
                <ShaperMascot size={58} mood="calm" />
                <Text style={styles.emptyTitle}>No timeline activities yet</Text>
                <Text style={styles.emptySub}>
                  Add your daily activities or load a sample structured timeline to see your day in action.
                </Text>
                <View style={styles.emptyActionsRow}>
                  <Pressable
                    onPress={() => {
                      setEditingTask(null);
                      setEditorVisible(true);
                    }}
                    style={({ pressed }) => [styles.primaryEmptyBtn, pressed && { opacity: 0.85 }]}
                  >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                    <Text style={styles.primaryEmptyBtnText}>Add Activity</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleSeedSampleTimeline}
                    disabled={seedingRoutine}
                    style={({ pressed }) => [styles.secondaryEmptyBtn, pressed && { opacity: 0.8 }]}
                  >
                    <Ionicons name="sparkles-outline" size={15} color="#0A0A0A" />
                    <Text style={styles.secondaryEmptyBtnText}>
                      {seedingRoutine ? 'Loading…' : 'Load Sample Day'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              timelineTasks.map((task, idx) => {
                const startHHMM: HHMM = task.startTime ?? '09:00';
                const endHHMM: HHMM = addMinutes(startHHMM, task.durationMin);
                const startM = toMinutes(startHHMM);
                const endM = startM + task.durationMin;
                const isDone = task.status === 'completed';
                const isMissed = task.status === 'missed';
                const isCurrent =
                  isViewingToday &&
                  !isDone &&
                  task.startTime != null &&
                  currentMin >= startM &&
                  currentMin < endM;
                const remainingMin = isCurrent ? Math.max(1, endM - currentMin) : 0;

                const capsuleHeight = getCapsuleHeight(task.durationMin);
                const capsuleColor = getCapsuleShade(task, isCurrent);
                const iconName = getSmartTaskIcon(task);
                const isLast = idx === timelineTasks.length - 1;

                // Check if previous task ended at the exact same timestamp to avoid duplicate label overlap
                const prevTask = idx > 0 ? timelineTasks[idx - 1] : null;
                const prevEndHHMM = prevTask
                  ? addMinutes(prevTask.startTime ?? '09:00', prevTask.durationMin)
                  : null;
                const showStartLabel = prevEndHHMM !== startHHMM;

                return (
                  <View key={task.id} style={styles.timelineRow}>
                    {/* 1. LEFT TIME GUTTER */}
                    <View style={[styles.timeGutter, { minHeight: capsuleHeight + 18 }]}>
                      {showStartLabel ? (
                        <Text style={styles.timeText}>{startHHMM}</Text>
                      ) : (
                        <View style={{ height: 14 }} />
                      )}
                      {isCurrent ? (
                        <Text style={styles.timeTextCurrent}>{nowHHMM()}</Text>
                      ) : null}
                      <Text style={styles.timeText}>{endHHMM}</Text>
                    </View>

                    {/* 2. CENTER PROPORTIONAL CAPSULE PILL & VERTICAL SPINE */}
                    <View style={styles.spineCol}>
                      <Pressable
                        onPress={() => {
                          setEditingTask(task);
                          setEditorVisible(true);
                        }}
                        style={[
                          styles.capsuleNode,
                          {
                            height: capsuleHeight,
                            backgroundColor: capsuleColor,
                            borderColor: isDone ? '#0A0A0A' : capsuleColor,
                            borderWidth: isDone ? 1.8 : 0,
                          },
                        ]}
                      >
                        <Ionicons
                          name={iconName}
                          size={22}
                          color={isDone ? '#0A0A0A' : '#FFFFFF'}
                        />
                      </Pressable>
                      {!isLast ? <View style={styles.spineConnector} /> : null}
                    </View>

                    {/* 3. TASK DETAILS COLUMN */}
                    <Pressable
                      onPress={() => {
                        setEditingTask(task);
                        setEditorVisible(true);
                      }}
                      style={styles.taskBodyCol}
                    >
                      <Text
                        style={[
                          styles.taskRangeMeta,
                          isCurrent && styles.taskRangeMetaCurrent,
                        ]}
                      >
                        {isCurrent
                          ? `${remainingMin}m remaining`
                          : task.startTime
                            ? `${startHHMM}–${endHHMM} (${formatDuration(task.durationMin)})`
                            : `Anytime (${formatDuration(task.durationMin)})`}
                      </Text>

                      <Text
                        numberOfLines={2}
                        style={[
                          styles.taskMainTitle,
                          isDone && styles.taskMainTitleDone,
                        ]}
                      >
                        {task.title}
                      </Text>

                      {task.notes ? (
                        <Text numberOfLines={1} style={styles.taskNoteSub}>
                          {task.notes}
                        </Text>
                      ) : null}

                      {isMissed ? (
                        <Pressable
                          onPress={() => handleAskReschedule(task)}
                          style={styles.rescheduleChip}
                        >
                          <Ionicons name="sparkles-outline" size={12} color="#0A0A0A" />
                          <Text style={styles.rescheduleChipText}>Reschedule with AI</Text>
                        </Pressable>
                      ) : null}
                    </Pressable>

                    {/* 4. RIGHT CIRCULAR COMPLETION RADIO RING */}
                    <Pressable
                      onPress={() =>
                        void handleStatusChange(
                          task.id,
                          isDone ? 'pending' : 'completed'
                        )
                      }
                      hitSlop={12}
                      style={[
                        styles.radioCircle,
                        isDone && styles.radioCircleDone,
                      ]}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isDone }}
                      accessibilityLabel={`Mark ${task.title} as ${isDone ? 'pending' : 'completed'}`}
                    >
                      {isDone ? (
                        <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                      ) : null}
                    </Pressable>
                  </View>
                );
              })
            )}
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
    backgroundColor: '#F3F4F6',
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
  // Top Calendar & 7-Day Week Strip
  calendarHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    backgroundColor: '#F3F4F6',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  dateTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  dateHeroDayMonth: {
    fontFamily: fonts.headingBold,
    fontSize: 27,
    color: '#0A0A0A',
    letterSpacing: -0.6,
  },
  dateHeroYear: {
    fontFamily: fonts.headingBold,
    fontSize: 25,
    color: '#9CA3AF',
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
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekDayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  weekDayLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: '#6B7280',
  },
  weekDayLabelActive: {
    fontFamily: fonts.cardSemiBold,
    color: '#0A0A0A',
  },
  weekDayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDayCircleActive: {
    backgroundColor: '#0A0A0A',
  },
  weekDayCircleToday: {
    borderWidth: 1.5,
    borderColor: '#0A0A0A',
  },
  weekDayNum: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: '#0A0A0A',
  },
  weekDayNumActive: {
    color: '#FFFFFF',
  },
  miniIconCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  miniIconDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: '#F3F4F6',
  },

  // Elevated White Daily Sheet
  sheetContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 8,
    shadowColor: '#0A0A0A',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    alignSelf: 'center',
    marginBottom: 10,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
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

  // Horizontal Circular Habit & To-Do Bubble Dock
  bubbleDockRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  habitBubbleItem: {
    width: 68,
    alignItems: 'center',
    gap: 7,
  },
  habitBubbleCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitBubbleCircleActive: {
    backgroundColor: '#0A0A0A',
  },
  habitBubbleCircleCharcoal: {
    backgroundColor: '#262626',
  },
  habitBubbleCircleSlate: {
    backgroundColor: '#3F3F46',
  },
  habitBubbleCircleDark: {
    backgroundColor: '#18181B',
  },
  habitBubbleCircleDone: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1.8,
    borderColor: '#0A0A0A',
  },
  habitBubbleCircleOutline: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
  },
  habitBubbleLabel: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11.5,
    lineHeight: 15,
    color: '#0A0A0A',
    textAlign: 'center',
  },
  habitBubbleLabelDone: {
    color: '#6B7280',
    textDecorationLine: 'line-through',
  },

  // Compact SHAPER Companion Bar
  companionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  companionTitle: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 13.5,
    color: '#0A0A0A',
  },
  companionSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: '#6B7280',
    marginTop: 1,
  },
  missedPill: {
    backgroundColor: '#0A0A0A',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  missedPillText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    color: '#FFFFFF',
  },

  // Category Filter Row
  filterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterPillActive: {
    backgroundColor: '#0A0A0A',
    borderColor: '#0A0A0A',
  },
  filterText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12.5,
    color: '#525252',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },

  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  insightCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 3,
  },
  insightTitle: {
    ...typography.heading,
    fontSize: 13.5,
    color: colors.text,
    flex: 1,
  },
  insightBody: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  // Proportional Vertical Capsule Timeline Stream
  timelineSection: {
    marginTop: 2,
    paddingBottom: 16,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeGutter: {
    width: 46,
    justifyContent: 'space-between',
    paddingVertical: 2,
    paddingRight: 6,
  },
  timeText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: '#6B7280',
  },
  timeTextCurrent: {
    fontFamily: fonts.headingBold,
    fontSize: 12.5,
    color: '#0A0A0A',
  },
  spineCol: {
    width: 54,
    alignItems: 'center',
  },
  capsuleNode: {
    width: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spineConnector: {
    width: 2.5,
    height: 18,
    backgroundColor: '#D1D5DB',
  },
  taskBodyCol: {
    flex: 1,
    paddingLeft: 12,
    paddingRight: 10,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  taskRangeMeta: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 2,
  },
  taskRangeMetaCurrent: {
    fontFamily: fonts.cardSemiBold,
    color: '#0A0A0A',
  },
  taskMainTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17.5,
    color: '#0A0A0A',
    letterSpacing: -0.3,
  },
  taskMainTitleDone: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  taskNoteSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  rescheduleChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#0A0A0A',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginTop: 6,
  },
  rescheduleChipText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    color: '#0A0A0A',
  },
  radioCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.2,
    borderColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  radioCircleDone: {
    backgroundColor: '#0A0A0A',
    borderColor: '#0A0A0A',
  },

  // Empty Timeline State
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: 6,
  },
  emptyTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: '#0A0A0A',
    marginTop: 6,
  },
  emptySub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    lineHeight: 19,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
  },
  emptyActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  primaryEmptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0A0A0A',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  primaryEmptyBtnText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  secondaryEmptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0A0A0A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  secondaryEmptyBtnText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 13,
    color: '#0A0A0A',
  },
});
