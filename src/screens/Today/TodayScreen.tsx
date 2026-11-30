import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CATEGORIES, CATEGORY_ORDER, cardStyle, colors, radius, spacing, typography } from '@/constants/theme';
import { HealthLogModal } from '@/components/HealthLogModal';
import { ProgressRing } from '@/components/ProgressRing';
import { ProposalCard } from '@/components/ProposalCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ShaperMascot } from '@/components/ShaperMascot';
import { TaskCard } from '@/components/TaskCard';
import { TaskEditorModal } from '@/components/TaskEditorModal';
import { useAppStore } from '@/store/useAppStore';
import type { Category, HealthLogType, Task, TaskStatus } from '@/types';
import { formatDuration, formatLongDate, greetingFor, today } from '@/utils/date';

export function TodayScreen() {
  const {
    user,
    tasks,
    missedTasks,
    insights,
    pendingProposals,
    healthGuidance,
    todayReview,
    loading,
    error,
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

  const curDate = today();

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
    const totalMin = tasks.reduce((s, t) => s + t.durationMin, 0);
    return { total, completed, upcoming, pct, doneMin, totalMin };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (filterCategory === 'all') return tasks;
    return tasks.filter((t) => t.category === filterCategory);
  }, [tasks, filterCategory]);

  const upcomingTimed = useMemo(
    () => filteredTasks.filter((t) => t.status === 'pending' && t.startTime),
    [filteredTasks]
  );
  const flexiblePending = useMemo(
    () => filteredTasks.filter((t) => t.status === 'pending' && !t.startTime),
    [filteredTasks]
  );
  const finishedOrDeferred = useMemo(
    () => filteredTasks.filter((t) => t.status !== 'pending'),
    [filteredTasks]
  );

  const handleStatusChange = async (id: string, status: TaskStatus) => {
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

  const handleStartOnboarding = () => {
    setPendingAssistantPrompt({
      mode: 'onboarding',
      text: 'Start my personalized lifestyle setup.',
      autoSend: true,
      hidden: true,
    });
    router.push('/(tabs)/assistant');
  };

  const handleStartReview = () => {
    setPendingAssistantPrompt({
      mode: 'review',
      text: 'Let us do my daily evening review.',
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
      <ScreenHeader
        subtitle={formatLongDate(curDate)}
        title={user?.name ? `${greetingFor()}, ${user.name}` : greetingFor()}
        secondaryRightIcon="add"
        onSecondaryRightPress={() => {
          setEditingTask(null);
          setEditorVisible(true);
        }}
        rightIcon="settings-outline"
        onRightPress={() => router.push('/settings')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Guided Onboarding Entry on Today (non-blocking) */}
        {user && !user.onboardingCompleted ? (
          <View style={[cardStyle, styles.setupCard]}>
            <View style={styles.setupTop}>
              <ShaperMascot size={50} mood="happy" />
              <View style={{ flex: 1 }}>
                <Text style={styles.setupTitle}>Set up your daily plan with AI</Text>
                <Text style={styles.setupBody}>
                  Tell SHAPER about your daily routine, sleep, study, or work in a quick chat to build your schedule.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={handleStartOnboarding}
              style={({ pressed }) => [styles.setupBtn, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.setupBtnText}>
                {user.onboardingPhase !== 'basic' ? 'Continue Setup Chat' : 'Start Setup Chat'}
              </Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : null}

        {/* Daily Progress Summary Card */}
        <View style={[cardStyle, styles.summaryCard]}>
          <View style={styles.summaryTop}>
            <ProgressRing percent={stats.pct} size={68} strokeWidth={6} />
            <View style={styles.summaryBody}>
              <Text style={styles.summaryTitle}>
                {stats.total === 0
                  ? 'No activities scheduled yet'
                  : `${stats.completed} of ${stats.total} completed`}
              </Text>
              <Text style={styles.summarySub}>
                {stats.total > 0
                  ? `${formatDuration(stats.doneMin)} done · ${stats.upcoming} remaining`
                  : 'Add an activity or ask SHAPER to plan today'}
              </Text>
              {healthGuidance ? (
                <Text style={styles.summaryMeta}>
                  Water: {healthGuidance.todayWaterLiters} / {healthGuidance.recommendedWaterLiters} L
                </Text>
              ) : null}
            </View>
            <ShaperMascot
              size={58}
              celebrate={stats.total > 0 && stats.pct === 100}
              motivate={stats.pct >= 50 && stats.pct < 100}
              isSad={missedTasks.length > 0 && stats.completed === 0}
              isHappy={stats.completed > 0}
            />
          </View>

          <View style={styles.quickActions}>
            <QuickAction
              icon="add-circle-outline"
              label="Add Activity"
              onPress={() => {
                setEditingTask(null);
                setEditorVisible(true);
              }}
            />
            <QuickAction
              icon="water-outline"
              label="Log Health"
              onPress={() => setHealthModalVisible(true)}
            />
            <QuickAction
              icon="moon-outline"
              label={todayReview?.status === 'completed' ? 'Review Done' : 'Daily Review'}
              onPress={handleStartReview}
              accent={todayReview?.status !== 'completed'}
            />
          </View>
        </View>

        {/* Pending Approvals */}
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

        {/* AI Recommendations */}
        {insights.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Daily Suggestions</Text>
            {insights.slice(0, 2).map((ins) => (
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

        {/* Missed & Unresolved Tasks */}
        {missedTasks.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Missed Tasks</Text>
              <Text style={styles.countBadge}>{missedTasks.length}</Text>
            </View>
            {missedTasks.slice(0, 4).map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                onStatusChange={handleStatusChange}
                onPress={(task) => {
                  setEditingTask(task);
                  setEditorVisible(true);
                }}
                onAskReschedule={handleAskReschedule}
              />
            ))}
          </View>
        ) : null}

        {/* Category Filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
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

        {/* Daily Schedule & Timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today&apos;s Plan</Text>
          {filteredTasks.length === 0 ? (
            <View style={[cardStyle, styles.emptyCard]}>
              <ShaperMascot size={52} mood="calm" />
              <Text style={styles.emptyTitle}>No tasks here yet</Text>
              <Text style={styles.emptySub}>
                Tap + to add a task, or open the Assistant tab to plan your day.
              </Text>
            </View>
          ) : (
            <>
              {upcomingTimed.length > 0 ? (
                <>
                  <Text style={styles.subLabel}>SCHEDULED</Text>
                  {upcomingTimed.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      onStatusChange={handleStatusChange}
                      onPress={(task) => {
                        setEditingTask(task);
                        setEditorVisible(true);
                      }}
                      onAskReschedule={handleAskReschedule}
                    />
                  ))}
                </>
              ) : null}

              {flexiblePending.length > 0 ? (
                <>
                  <Text style={styles.subLabel}>ANYTIME TODAY</Text>
                  {flexiblePending.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      onStatusChange={handleStatusChange}
                      onPress={(task) => {
                        setEditingTask(task);
                        setEditorVisible(true);
                      }}
                      onAskReschedule={handleAskReschedule}
                    />
                  ))}
                </>
              ) : null}

              {finishedOrDeferred.length > 0 ? (
                <>
                  <Text style={styles.subLabel}>COMPLETED & UPDATED</Text>
                  {finishedOrDeferred.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      onStatusChange={handleStatusChange}
                      onPress={(task) => {
                        setEditingTask(task);
                        setEditorVisible(true);
                      }}
                      onAskReschedule={handleAskReschedule}
                    />
                  ))}
                </>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <TaskEditorModal
        visible={editorVisible}
        initialTask={editingTask}
        defaultDate={curDate}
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

function QuickAction({
  icon,
  label,
  onPress,
  accent,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  accent?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.quickBtn, accent && styles.quickBtnAccent, pressed && { opacity: 0.75 }]}
    >
      <Ionicons name={icon} size={15} color={accent ? colors.accent : colors.text} />
      <Text style={[styles.quickBtnText, accent && { color: colors.accent }]}>{label}</Text>
    </Pressable>
  );
}

function FilterPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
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
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  loadingText: { ...typography.body, color: colors.textSecondary },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: 112 },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { fontSize: 13, color: colors.danger },
  setupCard: {
    marginBottom: spacing.lg,
    borderColor: colors.text,
    gap: spacing.md,
  },
  setupTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  setupIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  setupTitle: { ...typography.heading, fontSize: 15, color: colors.text },
  setupBody: { ...typography.caption, color: colors.textSecondary, lineHeight: 18, marginTop: 3 },
  setupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 11,
  },
  setupBtnText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  summaryCard: { marginBottom: spacing.lg },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  summaryBody: { flex: 1 },
  summaryTitle: { ...typography.heading, color: colors.text },
  summarySub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  summaryMeta: { ...typography.caption, color: colors.success, fontWeight: '600', marginTop: 4 },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  quickBtnAccent: { backgroundColor: colors.accentSoft },
  quickBtnText: { fontSize: 12, fontWeight: '600', color: colors.text },
  section: { marginBottom: spacing.lg },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  sectionTitle: { ...typography.heading, color: colors.text, marginBottom: spacing.sm },
  countBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    marginBottom: spacing.sm,
  },
  insightCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    marginBottom: spacing.sm,
  },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  insightTitle: { ...typography.heading, fontSize: 14, color: colors.text, flex: 1 },
  insightBody: { ...typography.caption, color: colors.textSecondary, lineHeight: 19 },
  filterRow: { gap: spacing.sm, paddingBottom: spacing.md },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: { backgroundColor: colors.text, borderColor: colors.text },
  filterText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  filterTextActive: { color: '#FFFFFF' },
  subLabel: {
    ...typography.micro,
    color: colors.textTertiary,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  emptyCard: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyTitle: { ...typography.heading, color: colors.text },
  emptySub: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
});
