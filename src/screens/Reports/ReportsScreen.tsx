import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Dimensions, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CATEGORIES, cardStyle, colors, radius, spacing, typography } from '@/constants/theme';
import { HealthLogModal } from '@/components/HealthLogModal';
import { ProgressRing } from '@/components/ProgressRing';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ShaperMascot } from '@/components/ShaperMascot';
import { useAppStore } from '@/store/useAppStore';
import type { HealthLogType } from '@/types';
import { formatDuration } from '@/utils/date';

type ReportSection = 'all' | 'health' | 'education' | 'work' | 'habits' | 'overall';

export function ReportsScreen() {
  const {
    reports,
    healthGuidance,
    roadmaps,
    refreshAll,
    recordWater,
    recordSleep,
    recordExercise,
    recordMeal,
    recordWeight,
    setPendingAssistantPrompt,
  } = useAppStore();

  const [section, setSection] = useState<ReportSection>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [healthModal, setHealthModal] = useState(false);

  const chartWidth = Math.max(220, Dimensions.get('window').width - 104);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const askAiForAnalysis = () => {
    setPendingAssistantPrompt({
      mode: 'chat',
      text: 'Analyze my recorded progress across health, study, work, and habits, and tell me what to focus on next.',
      autoSend: true,
    });
    router.push('/(tabs)/assistant');
  };

  const handleHealthLog = async (type: HealthLogType, primary: string, secondary?: string) => {
    const num = Number(primary);
    switch (type) {
      case 'water': if (num > 0) await recordWater(num); break;
      case 'sleep': if (num > 0) await recordSleep(num); break;
      case 'exercise': if (num > 0) await recordExercise(num, secondary || 'Exercise'); break;
      case 'meal': await recordMeal(primary); break;
      case 'weight': if (num > 0) await recordWeight(num); break;
    }
  };

  const show = (key: Exclude<ReportSection, 'all'>) => section === 'all' || section === key;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        subtitle="Your progress & daily stats"
        title="Reports"
        secondaryRightIcon="sparkles-outline"
        onSecondaryRightPress={askAiForAnalysis}
        rightIcon="settings-outline"
        onRightPress={() => router.push('/settings')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
          {[
            { key: 'all', label: 'All Sections' },
            { key: 'overall', label: 'Overall' },
            { key: 'health', label: 'Health' },
            { key: 'education', label: 'Education' },
            { key: 'work', label: 'Work' },
            { key: 'habits', label: 'Habits' },
          ].map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setSection(item.key as ReportSection)}
              style={[styles.tabPill, section === item.key && styles.tabPillActive]}
            >
              <Text style={[styles.tabText, section === item.key && styles.tabTextActive]}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {!reports ? (
          <View style={[cardStyle, styles.emptyCoachCard]}>
            <ShaperMascot size={64} isThinking />
            <Text style={styles.muted}>No recorded data yet.</Text>
          </View>
        ) : (
          <>
            {/* SHAPER Superhero AI Coach Insights Banner */}
            <View style={[cardStyle, styles.coachCard]}>
              <ShaperMascot
                size={58}
                celebrate={reports.overall.weeklyRate >= 75}
                isThinking={section === 'education'}
                workout={section === 'health'}
                motivate={section === 'work' || section === 'habits'}
                isSad={reports.overall.missedCount7d >= 4 && reports.overall.weeklyRate < 40}
                isHappy={reports.overall.dailyRate >= 50}
              />
              <View style={styles.coachBody}>
                <Text style={styles.coachBadge}>APEX · AI PROGRESS COACH</Text>
                <Text style={styles.coachText}>
                  {reports.overall.weeklyRate >= 75
                    ? `Strong momentum! You completed ${reports.overall.weeklyRate}% of your 7-day plan.`
                    : reports.overall.totalRecordedTasks > 0
                      ? `7-day completion is at ${reports.overall.weeklyRate}%. Tap below for an AI breakdown.`
                      : 'Complete your daily tasks or log health stats to unlock full progress trends.'}
                </Text>
              </View>
            </View>

            {/* E. OVERALL PERFORMANCE */}
            {show('overall') ? (
              <View style={[cardStyle, styles.cardGap]}>
                <SectionTitle icon="analytics-outline" color={colors.text} title="Overall Progress" />
                <View style={styles.ringRow}>
                  <MetricRing label="Today" pct={reports.overall.dailyRate} color={colors.text} />
                  <MetricRing label="7 Days" pct={reports.overall.weeklyRate} color={colors.text} />
                  <MetricRing label="30 Days" pct={reports.overall.monthlyRate} color={colors.textSecondary} />
                </View>

                {reports.overall.totalRecordedTasks > 0 ? (
                  <View style={styles.chartWrap}>
                    <Text style={styles.chartTitle}>7-Day Completion Rate (%)</Text>
                    <LineChart
                      data={reports.overall.dailySeries.map((d) => ({ value: d.value, label: d.label }))}
                      width={chartWidth}
                      height={120}
                      maxValue={100}
                      noOfSections={4}
                      color={colors.accent}
                      thickness={2.5}
                      dataPointsColor={colors.accent}
                      yAxisTextStyle={styles.axisText}
                      xAxisLabelTextStyle={styles.axisText}
                      rulesColor={colors.surfaceMuted}
                      yAxisColor="transparent"
                      xAxisColor={colors.border}
                      curved
                    />
                  </View>
                ) : (
                  <Text style={styles.muted}>Complete or track activities for a few days to see your trend line.</Text>
                )}

                <View style={styles.statGrid}>
                  <StatTile label="Active Goals" value={String(reports.overall.goalStats.active)} />
                  <StatTile label="Goals Done" value={String(reports.overall.goalStats.completed)} />
                  <StatTile label="Missed (7d)" value={String(reports.overall.missedCount7d)} />
                </View>

                {reports.overall.strengths.length > 0 ? (
                  <View style={styles.listBlock}>
                    <Text style={styles.blockLabel}>Strengths (from your data)</Text>
                    {reports.overall.strengths.map((s, i) => (
                      <Bullet key={i} text={s} color={colors.success} />
                    ))}
                  </View>
                ) : null}

                {reports.overall.weaknesses.length > 0 ? (
                  <View style={styles.listBlock}>
                    <Text style={styles.blockLabel}>Areas Needing Attention</Text>
                    {reports.overall.weaknesses.map((w, i) => (
                      <Bullet key={i} text={w} color={colors.warning} />
                    ))}
                  </View>
                ) : null}

                <Pressable onPress={askAiForAnalysis} style={styles.aiButton}>
                  <Ionicons name="sparkles-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.aiButtonText}>Ask AI to explain my progress</Text>
                </Pressable>
              </View>
            ) : null}

            {/* A. HEALTH ANALYSIS */}
            {show('health') ? (
              <View style={[cardStyle, styles.cardGap]}>
                <View style={styles.sectionHeaderRow}>
                  <SectionTitle icon="heart-outline" color={CATEGORIES.health.color} title="Health Analysis" />
                  <Pressable onPress={() => setHealthModal(true)} style={styles.inlineLink}>
                    <Text style={styles.inlineLinkText}>+ Log</Text>
                  </Pressable>
                </View>

                <View style={styles.statGrid}>
                  <StatTile label="Exercise (7d)" value={`${reports.health.exerciseSessions7d} days`} />
                  <StatTile label="Activity Min" value={`${reports.health.exerciseMinutes7d}m`} />
                  <StatTile
                    label="Avg Sleep"
                    value={reports.health.avgSleepHours7d != null ? `${reports.health.avgSleepHours7d}h` : '—'}
                  />
                </View>

                <View style={styles.statGrid}>
                  <StatTile
                    label="Water Avg"
                    value={
                      reports.health.avgWaterLiters7d != null
                        ? `${reports.health.avgWaterLiters7d}L`
                        : '—'
                    }
                  />
                  <StatTile label="Meals Logged" value={`${reports.health.mealsLogged7d} (7d)`} />
                  <StatTile
                    label="Weight"
                    value={reports.health.latestWeightKg != null ? `${reports.health.latestWeightKg} kg` : '—'}
                  />
                </View>

                {reports.health.sleepSeries.some((s) => s.value > 0) ? (
                  <View style={styles.chartWrap}>
                    <Text style={styles.chartTitle}>Sleep Hours (Last 7 Days)</Text>
                    <BarChart
                      data={reports.health.sleepSeries.map((s) => ({
                        value: s.value,
                        label: s.label,
                        frontColor: CATEGORIES.health.color,
                      }))}
                      width={chartWidth}
                      height={110}
                      maxValue={10}
                      noOfSections={5}
                      barWidth={18}
                      barBorderRadius={5}
                      yAxisTextStyle={styles.axisText}
                      xAxisLabelTextStyle={styles.axisText}
                      rulesColor={colors.surfaceMuted}
                      yAxisColor="transparent"
                      xAxisColor={colors.border}
                    />
                  </View>
                ) : (
                  <Text style={styles.muted}>Log sleep duration to visualize your sleep consistency.</Text>
                )}

                {healthGuidance ? (
                  <View style={styles.listBlock}>
                    <Text style={styles.blockLabel}>
                      Nutrition & Wellness Notes{healthGuidance.bmi ? ` · BMI ${healthGuidance.bmi}` : ''}
                    </Text>
                    {healthGuidance.nutritionGuidance.map((tip, i) => (
                      <Bullet key={i} text={tip} color={CATEGORIES.health.color} />
                    ))}
                    <Text style={styles.disclaimer}>{healthGuidance.disclaimer}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* B. EDUCATION ANALYSIS */}
            {show('education') ? (
              <View style={[cardStyle, styles.cardGap]}>
                <SectionTitle icon="book-outline" color={CATEGORIES.education.color} title="Education & Learning" />
                <View style={styles.statGrid}>
                  <StatTile label="Study (7d)" value={formatDuration(reports.education.studyMinutes7d)} />
                  <StatTile label="Study (30d)" value={formatDuration(reports.education.studyMinutes30d)} />
                  <StatTile label="Consistency" value={`${reports.education.studyConsistencyPct}%`} />
                </View>

                {reports.education.subjectsBreakdown.length > 0 ? (
                  <View style={styles.listBlock}>
                    <Text style={styles.blockLabel}>Subjects Studied (30d)</Text>
                    {reports.education.subjectsBreakdown.map((sub) => (
                      <View key={sub.subject} style={styles.barRow}>
                        <Text style={styles.barLabel}>{sub.subject}</Text>
                        <Text style={styles.barValue}>
                          {formatDuration(sub.minutes)} · {sub.completed} sessions
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {roadmaps.length > 0 ? (
                  <View style={styles.listBlock}>
                    <Text style={styles.blockLabel}>Skill Roadmaps</Text>
                    {reports.education.roadmaps.map((rm) => {
                      const pct = rm.totalItems ? Math.round((rm.completedItems / rm.totalItems) * 100) : 0;
                      return (
                        <View key={rm.id} style={styles.roadmapCard}>
                          <View style={styles.barRow}>
                            <Text style={styles.roadmapTitle}>
                              {rm.skill} ({rm.level})
                            </Text>
                            <Text style={styles.barValue}>
                              {rm.completedItems}/{rm.totalItems} ({pct}%)
                            </Text>
                          </View>
                          <View style={styles.progressTrack}>
                            <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: CATEGORIES.education.color }]} />
                          </View>
                          {rm.avgUnderstanding != null ? (
                            <Text style={styles.mutedSmall}>Avg understanding: {rm.avgUnderstanding} / 5</Text>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={styles.muted}>
                    Ask SHAPER in Assistant to build a structured learning roadmap (e.g., Python beginner to advanced).
                  </Text>
                )}
              </View>
            ) : null}

            {/* C. WORK ANALYSIS */}
            {show('work') ? (
              <View style={[cardStyle, styles.cardGap]}>
                <SectionTitle icon="briefcase-outline" color={CATEGORIES.work.color} title="Work & Productivity" />
                <View style={styles.statGrid}>
                  <StatTile label="Work Done (7d)" value={formatDuration(reports.work.workMinutes7d)} />
                  <StatTile
                    label="Tasks Done"
                    value={`${reports.work.completedWorkTasks7d}/${reports.work.totalWorkTasks7d}`}
                  />
                  <StatTile label="Free Today" value={formatDuration(reports.work.avgFreeMinutesToday)} />
                </View>
                <Text style={styles.muted}>
                  {reports.work.productiveHourLabel
                    ? `Peak completion window: ${reports.work.productiveHourLabel}.`
                    : 'Keep completing scheduled blocks to identify your peak productivity window.'}
                </Text>
              </View>
            ) : null}

            {/* D. HABIT ANALYSIS */}
            {show('habits') ? (
              <View style={[cardStyle, styles.cardGap]}>
                <SectionTitle icon="repeat-outline" color={CATEGORIES.habits.color} title="Habits & Routines" />
                <View style={styles.statGrid}>
                  <StatTile label="Consistency" value={`${reports.habits.habitCompletionPct7d}%`} />
                  <StatTile label="Wake Target" value={reports.habits.wakeTimeTarget || '—'} />
                  <StatTile label="Sleep Target" value={reports.habits.sleepTimeTarget || '—'} />
                </View>

                {reports.habits.byHabit.length > 0 ? (
                  <View style={styles.listBlock}>
                    {reports.habits.byHabit.map((h) => (
                      <View key={h.title} style={{ marginBottom: 8 }}>
                        <View style={styles.barRow}>
                          <Text style={styles.barLabel}>{h.title}</Text>
                          <Text style={styles.barValue}>
                            {h.completed}/{h.total} ({h.rate}%)
                          </Text>
                        </View>
                        <View style={styles.progressTrack}>
                          <View style={[styles.progressFill, { width: `${h.rate}%`, backgroundColor: CATEGORIES.habits.color }]} />
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.muted}>No habit blocks recorded over the past 7 days yet.</Text>
                )}

                {reports.habits.positivePatterns.map((p, i) => (
                  <Bullet key={`pos-${i}`} text={`Consistent: ${p}`} color={colors.success} />
                ))}
                {reports.habits.negativePatterns.map((p, i) => (
                  <Bullet key={`neg-${i}`} text={`Struggling: ${p}`} color={colors.warning} />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <HealthLogModal visible={healthModal} onClose={() => setHealthModal(false)} onLog={handleHealthLog} />
    </SafeAreaView>
  );
}

function SectionTitle({ icon, color, title }: { icon: keyof typeof Ionicons.glyphMap; color: string; title: string }) {
  return (
    <View style={styles.secTitleRow}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.secTitle}>{title}</Text>
    </View>
  );
}

function MetricRing({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <View style={styles.ringCol}>
      <ProgressRing percent={pct} size={64} strokeWidth={6} color={color} />
      <Text style={styles.ringLabel}>{label}</Text>
    </View>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLbl}>{label}</Text>
    </View>
  );
}

function Bullet({ text, color }: { text: string; color: string }) {
  return (
    <View style={styles.bulletRow}>
      <View style={[styles.bulletDot, { backgroundColor: color }]} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: 32 },
  tabRow: { gap: spacing.sm, paddingBottom: spacing.md },
  tabPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabPillActive: { backgroundColor: colors.text, borderColor: colors.text },
  tabText: { fontSize: 13, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500', color: colors.textSecondary },
  tabTextActive: { color: '#FFFFFF' },
  cardGap: { marginBottom: spacing.lg, gap: spacing.md },
  emptyCoachCard: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  coachCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  coachBody: { flex: 1, gap: 3 },
  coachBadge: {
    ...typography.micro,
    color: colors.textSecondary,
    letterSpacing: 0.8,
  },
  coachText: {
    ...typography.caption,
    color: colors.text,
    lineHeight: 18,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500',
  },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  secTitle: { ...typography.title, fontSize: 17, color: colors.text },
  inlineLink: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  inlineLinkText: { fontSize: 12, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.accent },
  ringRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: spacing.xs },
  ringCol: { alignItems: 'center', gap: 6 },
  ringLabel: { ...typography.caption, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.textSecondary },
  chartWrap: { paddingTop: spacing.xs, overflow: 'hidden' },
  chartTitle: { ...typography.caption, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.textSecondary, marginBottom: spacing.sm },
  axisText: { fontSize: 10, color: colors.textTertiary },
  statGrid: { flexDirection: 'row', gap: spacing.sm },
  statTile: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
  },
  statVal: { fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold', fontWeight: '700', color: colors.text },
  statLbl: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  listBlock: { gap: 6 },
  blockLabel: { fontSize: 12, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.textSecondary, marginBottom: 2 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bulletDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  bulletText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },
  disclaimer: { fontSize: 11, color: colors.textTertiary, marginTop: 4 },
  barRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  barLabel: { fontSize: 13, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500', color: colors.text, flex: 1, paddingRight: 8 },
  barValue: { fontSize: 12, color: colors.textSecondary },
  roadmapCard: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 6,
  },
  roadmapTitle: { fontSize: 14, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.text },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: { height: 6, borderRadius: 3 },
  muted: { ...typography.caption, color: colors.textSecondary },
  mutedSmall: { fontSize: 11, color: colors.textSecondary },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.text,
    paddingVertical: 11,
    borderRadius: radius.md,
  },
  aiButtonText: { fontSize: 13, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: '#FFFFFF' },
});
