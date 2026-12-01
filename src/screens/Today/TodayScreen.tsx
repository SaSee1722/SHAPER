import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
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
import Svg, { Circle, ClipPath, Defs, Path, Rect } from 'react-native-svg';
import { listTasksInRange } from '@/database/repositories';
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
import { TaskEditorModal } from '@/components/TaskEditorModal';
import { useAppStore } from '@/store/useAppStore';
import type { Category, HHMM, HealthLogType, ISODate, Task, TaskStatus } from '@/types';
import {
  addDays,
  addMinutes,
  formatDuration,
  fromMinutes,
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

const COLOR_WHITE = '#FFFFFF';
const COLOR_BLACK_INK = '#0A0A0A';
const COLOR_GREEN_DONE = '#00C853';
const COLOR_RED_MISSED = '#EF4444';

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

function getWeekDaysAround(centerIso: ISODate): {
  iso: ISODate;
  dayNum: number;
  shortDay: string;
  isToday: boolean;
}[] {
  const d = parseISODate(centerIso);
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

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Exact radial distance from capsule center to the rounded outer border along angle theta. */
function getCapsuleEdgeRadius(theta: number, halfW: number, halfH: number): number {
  const sCenter = Math.max(0, halfH - halfW);
  if (sCenter <= 0.01) return halfW;

  const ux = Math.cos(theta);
  const uy = Math.sin(theta);

  if (Math.abs(ux) > 1e-4) {
    const tSide = halfW / Math.abs(ux);
    if (Math.abs(uy) * tSide <= sCenter) {
      return tSide;
    }
  }

  const yc = (uy >= 0 ? 1 : -1) * sCenter;
  const dot = uy * yc;
  const disc = Math.max(0, dot * dot - (yc * yc - halfW * halfW));
  return dot + Math.sqrt(disc);
}

/**
 * Builds a smooth closed spline representing the shrinking white inner void
 * as liquid ink creeps inward from the entire 360-degree outer edge toward the center.
 */
function buildVenomCenterPath(
  w: number,
  height: number,
  progress: number,
  animPhase: number
): string {
  const cx = w / 2;
  const cy = height / 2;
  const halfW = w / 2 - 1;
  const halfH = height / 2 - 1;
  const steps = 28;
  const baseScale = 1 - progress;
  const envelope = Math.sin(Math.PI * progress);

  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const edgeR = getCapsuleEdgeRadius(theta, halfW, halfH);
    const ripple =
      0.065 * Math.sin(3 * theta + animPhase) +
      0.042 * Math.cos(5 * theta - 1.35 * animPhase) +
      0.024 * Math.sin(7 * theta + 0.8 * animPhase);
    const r = edgeR * clamp01(baseScale + envelope * ripple);
    pts.push({
      x: cx + Math.cos(theta) * r,
      y: cy + Math.sin(theta) * r,
    });
  }

  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  const firstMid = mid(pts[steps - 1], pts[0]);
  let d = `M ${firstMid.x.toFixed(2)} ${firstMid.y.toFixed(2)}`;
  for (let i = 0; i < steps; i++) {
    const p = pts[i];
    const nextMid = mid(p, pts[(i + 1) % steps]);
    d += ` Q ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${nextMid.x.toFixed(2)} ${nextMid.y.toFixed(2)}`;
  }
  return `${d} Z`;
}

/**
 * Renders a previous date's completion status as a static partially-filled
 * circle matching that day's completed-task percentage (not the upcoming icon cluster).
 */
function PastDayStatusCircle({
  clipId,
  total,
  completed,
}: {
  clipId: string;
  total: number;
  completed: number;
}) {
  const size = 18;
  const center = size / 2;
  const r = 7.4;

  if (total <= 0) {
    return (
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={center}
          cy={center}
          r={r}
          fill="#F9FAFB"
          stroke="#D1D5DB"
          strokeWidth="1.4"
        />
      </Svg>
    );
  }

  const pct = clamp01(completed / total);
  if (pct >= 1) {
    return (
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={center}
          cy={center}
          r={r}
          fill={COLOR_GREEN_DONE}
          stroke={COLOR_GREEN_DONE}
          strokeWidth="1.4"
        />
        <Path
          d="M 5.4 9.3 L 7.8 11.6 L 12.6 6.6"
          fill="none"
          stroke={COLOR_WHITE}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  const innerDiameter = r * 2;
  const topY = center - r;
  const fillH = innerDiameter * pct;
  const fillY = topY + (innerDiameter - fillH);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <ClipPath id={clipId}>
          <Circle cx={center} cy={center} r={r} />
        </ClipPath>
      </Defs>

      {/* Incomplete portion background */}
      <Circle cx={center} cy={center} r={r} fill="#FEE2E2" />

      {/* Completed percentage static fill from bottom up */}
      {pct > 0 ? (
        <Rect
          x={center - r}
          y={fillY}
          width={innerDiameter}
          height={fillH}
          fill={COLOR_GREEN_DONE}
          clipPath={`url(#${clipId})`}
        />
      ) : null}

      <Circle
        cx={center}
        cy={center}
        r={r}
        fill="none"
        stroke={COLOR_RED_MISSED}
        strokeWidth="1.5"
      />
    </Svg>
  );
}

/**
 * Renders the proportional capsule/circle node that starts white (#FFFFFF),
 * animates subtle liquid ink creeping inward from the entire outer perimeter
 * toward the center like smoothly spreading venom during the scheduled window,
 * turns emerald green (#00C853) when checked off, and turns red (#EF4444) at
 * the end of the day if uncompleted. Keeps the white icon visible at all times.
 */
function LiquidCapsuleNode({
  clipId,
  height,
  fillProgress,
  isDone,
  isIncompleteRed,
  iconName,
  onPress,
}: {
  clipId: string;
  height: number;
  fillProgress: number;
  isDone: boolean;
  isIncompleteRed: boolean;
  iconName: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  const w = 48;
  const rx = 24;

  // Determine active liquid color and progress
  let liquidColor = COLOR_BLACK_INK;
  let effectiveProgress = clamp01(fillProgress);

  if (isDone) {
    liquidColor = COLOR_GREEN_DONE;
    effectiveProgress = 1;
  } else if (isIncompleteRed) {
    liquidColor = COLOR_RED_MISSED;
    effectiveProgress = 1;
  }

  const isAnimatingVenom =
    !isDone && !isIncompleteRed && effectiveProgress > 0.001 && effectiveProgress < 0.999;

  const [venomPhase, setVenomPhase] = useState(0);

  useEffect(() => {
    if (!isAnimatingVenom) return;
    const id = setInterval(() => {
      setVenomPhase((prev) => (prev + 0.14) % (Math.PI * 200));
    }, 42);
    return () => clearInterval(id);
  }, [isAnimatingVenom]);

  const borderColor = isDone
    ? COLOR_GREEN_DONE
    : isIncompleteRed
      ? COLOR_RED_MISSED
      : COLOR_BLACK_INK;

  const centerVoidPath = isAnimatingVenom
    ? buildVenomCenterPath(w, height, effectiveProgress, venomPhase)
    : '';

  const showIconOutline = !isDone && !isIncompleteRed && effectiveProgress < 0.98;

  return (
    <Pressable
      onPress={onPress}
      style={[styles.capsulePressable, { width: w, height }]}
    >
      <Svg width={w} height={height} viewBox={`0 0 ${w} ${height}`}>
        <Defs>
          <ClipPath id={clipId}>
            <Rect x="1" y="1" width={w - 2} height={height - 2} rx={rx - 1} ry={rx - 1} />
          </ClipPath>
        </Defs>

        {effectiveProgress <= 0.001 ? (
          /* Pure White Base before start time */
          <Rect
            x="1"
            y="1"
            width={w - 2}
            height={height - 2}
            rx={rx - 1}
            ry={rx - 1}
            fill={COLOR_WHITE}
          />
        ) : (
          /* Outer Liquid Venom Fill converging inward from entire outer edge */
          <Rect
            x="1"
            y="1"
            width={w - 2}
            height={height - 2}
            rx={rx - 1}
            ry={rx - 1}
            fill={liquidColor}
          />
        )}

        {/* Shrinking white inner center void leaving perimeter-to-center liquid fill */}
        {centerVoidPath ? (
          <Path
            d={centerVoidPath}
            fill={COLOR_WHITE}
            stroke={liquidColor}
            strokeOpacity={0.25}
            strokeWidth="2.8"
            clipPath={`url(#${clipId})`}
          />
        ) : null}

        {/* Crisp Capsule Outer Border */}
        <Rect
          x="1"
          y="1"
          width={w - 2}
          height={height - 2}
          rx={rx - 1}
          ry={rx - 1}
          fill="none"
          stroke={borderColor}
          strokeWidth="2"
        />
      </Svg>

      {/* Always-visible centered white icon above the liquid animation */}
      <View style={styles.capsuleIconOverlay} pointerEvents="none">
        {showIconOutline ? (
          <>
            <Ionicons
              name={iconName}
              size={22}
              color={COLOR_BLACK_INK}
              style={[styles.iconStrokeLayer, { transform: [{ translateX: -1.1 }, { translateY: 0 }] }]}
            />
            <Ionicons
              name={iconName}
              size={22}
              color={COLOR_BLACK_INK}
              style={[styles.iconStrokeLayer, { transform: [{ translateX: 1.1 }, { translateY: 0 }] }]}
            />
            <Ionicons
              name={iconName}
              size={22}
              color={COLOR_BLACK_INK}
              style={[styles.iconStrokeLayer, { transform: [{ translateX: 0 }, { translateY: -1.1 }] }]}
            />
            <Ionicons
              name={iconName}
              size={22}
              color={COLOR_BLACK_INK}
              style={[styles.iconStrokeLayer, { transform: [{ translateX: 0 }, { translateY: 1.1 }] }]}
            />
          </>
        ) : null}
        <Ionicons name={iconName} size={22} color={COLOR_WHITE} />
      </View>
    </Pressable>
  );
}

export function TodayScreen() {
  const {
    user,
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
  const [weekTasksByDate, setWeekTasksByDate] = useState<Record<ISODate, Task[]>>({});

  // Clock updated every 15s for static elapsed fill level & time marker
  const [nowState, setNowState] = useState(() => {
    const d = new Date();
    return {
      minutesFloat: d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60,
      hhmm: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` as HHMM,
    };
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const d = new Date();
      setNowState({
        minutesFloat: d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60,
        hhmm: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` as HHMM,
      });
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const activeDate = selectedDate || today();
  const todayIso = today();
  const isPastDate = activeDate < todayIso;
  const isFutureDate = activeDate > todayIso;
  const isViewingToday = activeDate === todayIso;

  const parsedDate = useMemo(() => parseISODate(activeDate), [activeDate]);
  const dayMonthLabel = useMemo(() => {
    const day = parsedDate.getDate();
    const month = parsedDate.toLocaleDateString('en-US', { month: 'long' });
    return `${day}. ${month}`;
  }, [parsedDate]);
  const yearLabel = useMemo(() => `${parsedDate.getFullYear()} ›`, [parsedDate]);

  const weekDays = useMemo(() => getWeekDaysAround(activeDate), [activeDate]);
  const weekStartIso = weekDays[0]?.iso ?? activeDate;
  const weekEndIso = weekDays[weekDays.length - 1]?.iso ?? activeDate;

  // Fetch tasks across the displayed 7-day strip so past dates show real completion percentages
  useEffect(() => {
    let cancelled = false;
    void listTasksInRange(weekStartIso, weekEndIso)
      .then((rangeTasks) => {
        if (cancelled) return;
        const grouped: Record<ISODate, Task[]> = {};
        for (const t of rangeTasks) {
          if (!grouped[t.date]) grouped[t.date] = [];
          grouped[t.date].push(t);
        }
        setWeekTasksByDate(grouped);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [weekStartIso, weekEndIso, tasks]);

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

  // Build ordered timeline schedule with deterministic start/end minutes for every task
  const resolvedTimeline = useMemo(() => {
    const sorted = [...filteredTasks].sort((a, b) => {
      const ta = a.startTime ? toMinutes(a.startTime) : 540;
      const tb = b.startTime ? toMinutes(b.startTime) : 540;
      return ta - tb;
    });

    const acc = sorted.reduce<{
      nextDefaultStart: number;
      items: {
        task: Task;
        startM: number;
        endM: number;
        startHHMM: HHMM;
        endHHMM: HHMM;
      }[];
    }>(
      (state, task) => {
        const startM = task.startTime ? toMinutes(task.startTime) : state.nextDefaultStart;
        const endM = startM + Math.max(5, task.durationMin);
        const startHHMM = fromMinutes(startM);
        const endHHMM = addMinutes(startHHMM, task.durationMin);
        return {
          nextDefaultStart: Math.max(state.nextDefaultStart, endM + 15),
          items: [
            ...state.items,
            {
              task,
              startM,
              endM,
              startHHMM,
              endHHMM,
            },
          ],
        };
      },
      { nextDefaultStart: 540, items: [] }
    );

    return acc.items;
  }, [filteredTasks]);

  // End-of-day cutoff: user's sleepTime (default 22:00 / 21:30) or after the last task of the day has finished
  const endOfDayCutoffMin = useMemo(() => {
    const sleepMin = user?.sleepTime ? toMinutes(user.sleepTime) : 22 * 60;
    const lastTaskEnd =
      resolvedTimeline.length > 0
        ? Math.max(...resolvedTimeline.map((item) => item.endM))
        : sleepMin;
    return Math.min(sleepMin > 12 * 60 ? sleepMin : 22 * 60, Math.max(21 * 60, lastTaskEnd));
  }, [user, resolvedTimeline]);

  const isEndOfDayReached =
    isPastDate || (isViewingToday && nowState.minutesFloat >= endOfDayCutoffMin);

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

        {/* 7-Day Week Strip: Past Dates show Completion % Circles, Today/Upcoming show Mini Habit Icons */}
        <View style={styles.weekStripRow}>
          {weekDays.map((wd, dayIdx) => {
            const isSelected = wd.iso === activeDate;
            const isPastWeekDay = wd.iso < todayIso;
            const dayTasks = wd.iso === activeDate ? tasks : (weekTasksByDate[wd.iso] ?? []);
            const dayCompletedCount = dayTasks.filter((t) => t.status === 'completed').length;
            const miniIcons =
              dayTasks.length > 0
                ? dayTasks.slice(0, 4).map((t) => getSmartTaskIcon(t))
                : DAY_MINI_ICONS[dayIdx % DAY_MINI_ICONS.length];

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

                {isPastWeekDay ? (
                  <View style={styles.pastDayCircleSlot}>
                    <PastDayStatusCircle
                      clipId={`pastDayClip-${wd.iso}`}
                      total={dayTasks.length}
                      completed={dayCompletedCount}
                    />
                  </View>
                ) : (
                  <View style={styles.miniIconCluster}>
                    {miniIcons.map((ic, i) => (
                      <View
                        key={i}
                        style={[
                          styles.miniIconDot,
                          {
                            backgroundColor: isSelected ? COLOR_BLACK_INK : COLOR_WHITE,
                            borderColor: COLOR_BLACK_INK,
                            marginLeft: i === 0 ? 0 : -4,
                          },
                        ]}
                      >
                        <Ionicons
                          name={ic}
                          size={7.5}
                          color={isSelected ? COLOR_WHITE : COLOR_BLACK_INK}
                        />
                      </View>
                    ))}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* =================================================================== */}
      {/* ELEVATED WHITE DAILY SHEET: CIRCULAR HABIT DOCK + LIQUID TIMELINE   */}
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
          {/* HORIZONTAL CIRCULAR HABITS & QUICK ACTIONS BUBBLE DOCK          */}
          {/* =============================================================== */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.bubbleDockRow}
          >
            {/* 1. New Activity */}
            <Pressable
              onPress={() => {
                triggerHaptic();
                setEditingTask(null);
                setEditorVisible(true);
              }}
              style={styles.habitBubbleItem}
            >
              <View style={[styles.habitBubbleCircle, styles.habitBubbleCircleWhite]}>
                <Ionicons name="add" size={23} color={COLOR_BLACK_INK} />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {'New\nActivity'}
              </Text>
            </Pressable>

            {/* 2. Hydrate */}
            <Pressable
              onPress={() => {
                triggerHaptic();
                void recordWater(0.25);
              }}
              onLongPress={() => setHealthModalVisible(true)}
              style={styles.habitBubbleItem}
            >
              <View
                style={[
                  styles.habitBubbleCircle,
                  waterLiters >= waterTarget
                    ? styles.habitBubbleCircleGreen
                    : styles.habitBubbleCircleWhite,
                ]}
              >
                <Ionicons
                  name="water-outline"
                  size={22}
                  color={waterLiters >= waterTarget ? COLOR_WHITE : COLOR_BLACK_INK}
                />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {`Hydrate\n${waterLiters}/${waterTarget}L`}
              </Text>
            </Pressable>

            {/* 3. Log Health */}
            <Pressable
              onPress={() => {
                triggerHaptic();
                setHealthModalVisible(true);
              }}
              style={styles.habitBubbleItem}
            >
              <View style={[styles.habitBubbleCircle, styles.habitBubbleCircleWhite]}>
                <Ionicons name="pulse-outline" size={21} color={COLOR_BLACK_INK} />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {'Log\nHealth'}
              </Text>
            </Pressable>

            {/* 4. Evening Review */}
            <Pressable
              onPress={handleStartReview}
              style={styles.habitBubbleItem}
            >
              <View
                style={[
                  styles.habitBubbleCircle,
                  todayReview?.status === 'completed'
                    ? styles.habitBubbleCircleGreen
                    : styles.habitBubbleCircleWhite,
                ]}
              >
                <Ionicons
                  name="moon-outline"
                  size={21}
                  color={
                    todayReview?.status === 'completed' ? COLOR_WHITE : COLOR_BLACK_INK
                  }
                />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {todayReview?.status === 'completed' ? 'Review\nComplete' : 'Evening\nReview'}
              </Text>
            </Pressable>

            {/* 5. Structure Tomorrow */}
            <Pressable
              onPress={handleStructureTomorrow}
              style={styles.habitBubbleItem}
            >
              <View style={[styles.habitBubbleCircle, styles.habitBubbleCircleWhite]}>
                <Ionicons name="checkmark-circle-outline" size={22} color={COLOR_BLACK_INK} />
              </View>
              <Text numberOfLines={2} style={styles.habitBubbleLabel}>
                {'Structure\nTomorrow'}
              </Text>
            </Pressable>
          </ScrollView>

          {/* Compact Daily Progress Bar */}
          <View style={styles.companionBar}>
            <View
              style={[
                styles.companionIconBadge,
                stats.total > 0 && stats.pct === 100 && { backgroundColor: COLOR_GREEN_DONE },
              ]}
            >
              <Ionicons
                name={stats.total > 0 && stats.pct === 100 ? 'checkmark' : 'layers-outline'}
                size={18}
                color="#FFFFFF"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.companionTitle}>
                {stats.total === 0
                  ? 'Ready to structure your day'
                  : `${stats.completed} of ${stats.total} completed (${stats.pct}%)`}
              </Text>
              <Text style={styles.companionSub}>
                {stats.total > 0
                  ? `${formatDuration(stats.doneMin)} logged · ${stats.upcoming} remaining`
                  : 'White capsules fill with black ink as time flows'}
              </Text>
            </View>
            {missedTasks.length > 0 ? (
              <View style={styles.missedPill}>
                <Text style={styles.missedPillText}>{missedTasks.length} incomplete</Text>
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
          {/* LIQUID BLACK-INK CAPSULE TIMELINE STREAM                        */}
          {/* =============================================================== */}
          <View style={styles.timelineSection}>
            {resolvedTimeline.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="calendar-outline" size={30} color="#0A0A0A" />
                <Text style={styles.emptyTitle}>No timeline activities yet</Text>
                <Text style={styles.emptySub}>
                  Add your daily activities or load a sample structured timeline to watch the liquid time-stream in action.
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
              resolvedTimeline.map((entry, idx) => {
                const { task, startM, endM, startHHMM, endHHMM } = entry;
                const nextEntry =
                  idx < resolvedTimeline.length - 1 ? resolvedTimeline[idx + 1] : null;
                const isLast = idx === resolvedTimeline.length - 1;

                const isDone = task.status === 'completed';
                const nowM = nowState.minutesFloat;

                // 1. Compute Black Liquid Fill Progress inside this Capsule (0.0 -> 1.0)
                let fillProgress = 0;
                if (isPastDate) {
                  fillProgress = 1;
                } else if (isFutureDate) {
                  fillProgress = 0;
                } else {
                  // Viewing Today: starts at 0% before startM, fills 0..100% between startM and endM, 100% after endM
                  if (nowM <= startM) {
                    fillProgress = 0;
                  } else if (nowM >= endM) {
                    fillProgress = 1;
                  } else {
                    fillProgress = clamp01((nowM - startM) / Math.max(1, endM - startM));
                  }
                }

                // 2. Compute Black Liquid Flow Progress down the Connector Line to the Next Habit (0.0 -> 1.0)
                let connectorFillProgress = 0;
                if (nextEntry) {
                  if (isPastDate) {
                    connectorFillProgress = 1;
                  } else if (isFutureDate) {
                    connectorFillProgress = 0;
                  } else if (nowM > endM) {
                    const gapMin = Math.max(0.5, nextEntry.startM - endM);
                    connectorFillProgress = clamp01((nowM - endM) / gapMin);
                  }
                }

                // 3. Determine if task is currently filling right now
                const isCurrentlyFilling =
                  isViewingToday && !isDone && nowM >= startM && nowM < endM;
                const remainingMin = isCurrentlyFilling
                  ? Math.max(1, Math.ceil(endM - nowM))
                  : 0;
                const fillPctText = isCurrentlyFilling
                  ? `${Math.round(fillProgress * 100)}%`
                  : null;

                // 4. Determine if task should turn RED (incomplete at end of day / past day / flagged missed)
                const isIncompleteRed =
                  !isDone &&
                  (task.status === 'missed' ||
                    (isEndOfDayReached && (isPastDate || nowM >= endM)));

                const capsuleHeight = getCapsuleHeight(task.durationMin);
                const iconName = getSmartTaskIcon(task);

                const prevEntry = idx > 0 ? resolvedTimeline[idx - 1] : null;
                const showStartLabel = prevEntry?.endHHMM !== startHHMM;

                return (
                  <View key={task.id} style={styles.timelineRow}>
                    {/* 1. LEFT TIME GUTTER (pinned to capsule height) */}
                    <View style={[styles.timeGutter, { height: capsuleHeight }]}>
                      {showStartLabel ? (
                        <Text style={styles.timeText}>{startHHMM}</Text>
                      ) : (
                        <View style={{ height: 14 }} />
                      )}
                      {isCurrentlyFilling ? (
                        <Text style={styles.timeTextCurrent}>{nowState.hhmm}</Text>
                      ) : null}
                      <Text style={styles.timeText}>{endHHMM}</Text>
                    </View>

                    {/* 2. CENTER LIQUID CAPSULE NODE & FULL-HEIGHT CONNECTING PIPE */}
                    <View style={styles.spineCol}>
                      <LiquidCapsuleNode
                        clipId={`capsuleClip-${task.id}`}
                        height={capsuleHeight}
                        fillProgress={fillProgress}
                        isDone={isDone}
                        isIncompleteRed={isIncompleteRed}
                        iconName={iconName}
                        onPress={() => {
                          setEditingTask(task);
                          setEditorVisible(true);
                        }}
                      />

                      {!isLast ? (
                        <View style={styles.spineConnectorTrack}>
                          <View
                            style={[
                              styles.spineConnectorFill,
                              {
                                height: `${Math.round(connectorFillProgress * 100)}%`,
                                backgroundColor: COLOR_BLACK_INK,
                              },
                            ]}
                          />
                        </View>
                      ) : null}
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
                          isCurrentlyFilling && styles.taskRangeMetaCurrent,
                          isDone && styles.taskRangeMetaDone,
                          isIncompleteRed && styles.taskRangeMetaRed,
                        ]}
                      >
                        {isDone
                          ? `Completed · ${startHHMM}–${endHHMM}`
                          : isIncompleteRed
                            ? `Not completed · ${startHHMM}–${endHHMM}`
                            : isCurrentlyFilling
                              ? `${remainingMin}m remaining · ${fillPctText}`
                              : `${startHHMM}–${endHHMM} (${formatDuration(task.durationMin)})`}
                      </Text>

                      <Text
                        numberOfLines={2}
                        style={[
                          styles.taskMainTitle,
                          isDone && styles.taskMainTitleDone,
                          isIncompleteRed && styles.taskMainTitleRed,
                        ]}
                      >
                        {task.title}
                      </Text>

                      {task.notes ? (
                        <Text numberOfLines={1} style={styles.taskNoteSub}>
                          {task.notes}
                        </Text>
                      ) : null}

                      {isIncompleteRed ? (
                        <Pressable
                          onPress={() => handleAskReschedule(task)}
                          style={styles.rescheduleChipRed}
                        >
                          <Ionicons name="sparkles-outline" size={12} color={COLOR_RED_MISSED} />
                          <Text style={styles.rescheduleChipRedText}>Reschedule with AI</Text>
                        </Pressable>
                      ) : null}
                    </Pressable>

                    {/* 4. RIGHT CIRCULAR COMPLETION RADIO RING (GREEN WHEN DONE, RED WHEN INCOMPLETE) */}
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
                        isIncompleteRed && styles.radioCircleRed,
                      ]}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isDone }}
                      accessibilityLabel={`Mark ${task.title} as ${isDone ? 'pending' : 'completed'}`}
                    >
                      {isDone ? (
                        <Ionicons name="checkmark" size={15} color={COLOR_WHITE} />
                      ) : isIncompleteRed ? (
                        <Ionicons name="close" size={14} color={COLOR_RED_MISSED} />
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
    height: 18,
    marginTop: 1,
  },
  pastDayCircleSlot: {
    height: 18,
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

  // Horizontal Circular Habit & Quick Actions Bubble Dock
  bubbleDockRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexGrow: 1,
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 2,
    marginBottom: 8,
  },
  habitBubbleItem: {
    width: 62,
    alignItems: 'center',
    gap: 6,
  },
  habitBubbleCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitBubbleCircleWhite: {
    backgroundColor: COLOR_WHITE,
    borderWidth: 2,
    borderColor: COLOR_BLACK_INK,
  },
  habitBubbleCircleGreen: {
    backgroundColor: COLOR_GREEN_DONE,
    borderWidth: 2,
    borderColor: COLOR_GREEN_DONE,
  },
  habitBubbleLabel: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    lineHeight: 14,
    color: '#0A0A0A',
    textAlign: 'center',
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
    paddingVertical: 10,
    marginBottom: 12,
  },
  companionIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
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
    backgroundColor: COLOR_RED_MISSED,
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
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

  // Liquid Black-Ink Capsule Timeline Stream
  timelineSection: {
    marginTop: 2,
    paddingBottom: 16,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  timeGutter: {
    width: 46,
    justifyContent: 'space-between',
    paddingTop: 2,
    paddingBottom: 2,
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
    alignSelf: 'stretch',
  },
  capsulePressable: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  capsuleIconOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconStrokeLayer: {
    position: 'absolute',
  },
  // Vertical Connector Pipe stretched across the entire gap between adjacent habit capsules
  spineConnectorTrack: {
    width: 3.5,
    flex: 1,
    minHeight: 22,
    marginVertical: -1,
    zIndex: 1,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
  spineConnectorFill: {
    width: '100%',
  },
  taskBodyCol: {
    flex: 1,
    paddingLeft: 12,
    paddingRight: 10,
    paddingTop: 6,
    paddingBottom: 18,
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
    color: COLOR_BLACK_INK,
  },
  taskRangeMetaDone: {
    fontFamily: fonts.cardSemiBold,
    color: COLOR_GREEN_DONE,
  },
  taskRangeMetaRed: {
    fontFamily: fonts.cardSemiBold,
    color: COLOR_RED_MISSED,
  },
  taskMainTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17.5,
    color: '#0A0A0A',
    letterSpacing: -0.3,
  },
  taskMainTitleDone: {
    color: COLOR_GREEN_DONE,
  },
  taskMainTitleRed: {
    color: COLOR_RED_MISSED,
  },
  taskNoteSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  rescheduleChipRed: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: COLOR_RED_MISSED,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginTop: 6,
  },
  rescheduleChipRedText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    color: COLOR_RED_MISSED,
  },
  radioCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.2,
    borderColor: COLOR_BLACK_INK,
    backgroundColor: COLOR_WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
    marginTop: 11,
  },
  radioCircleDone: {
    backgroundColor: COLOR_GREEN_DONE,
    borderColor: COLOR_GREEN_DONE,
  },
  radioCircleRed: {
    backgroundColor: '#FEF2F2',
    borderColor: COLOR_RED_MISSED,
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
