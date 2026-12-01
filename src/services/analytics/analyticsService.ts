import {
  getEducationProfile,
  getHealthProfile,
  getSetting,
  getUserProfile,
  getWorkProfile,
  listGoals,
  listHabits,
  listHealthLogsInRange,
  listRoadmapItems,
  listRoadmaps,
  listTasksByDate,
  listTasksInRange,
  saveDailyReport,
  setSetting,
  upsertInsightByDedupeKey,
} from '@/database/repositories';
import { computeFreeSlots } from '@/services/scheduling/planner';
import type {
  AIInsight,
  Category,
  DailyReport,
  Goal,
  ISODate,
  Task,
} from '@/types';
import {
  addDays,
  dateRange,
  formatShortDate,
  parseISODate,
  periodOf,
  today,
  weekdayShort,
} from '@/utils/date';
import { nowISO, round, safeJsonParse } from '@/utils/misc';

export interface ReportsBundle {
  rangeDays: number;
  health: {
    exerciseSessions7d: number;
    exerciseMinutes7d: number;
    exerciseConsistencyPct: number;
    avgSleepHours7d: number | null;
    sleepSeries: { label: string; value: number }[];
    avgWaterLiters7d: number | null;
    waterTargetLiters: number;
    mealsLogged7d: number;
    latestWeightKg: number | null;
    healthTaskCompletionPct: number;
  };
  education: {
    studyMinutes7d: number;
    studyMinutes30d: number;
    studyConsistencyPct: number;
    subjectsBreakdown: { subject: string; minutes: number; completed: number }[];
    roadmaps: {
      id: string;
      skill: string;
      level: string;
      completedItems: number;
      totalItems: number;
      avgUnderstanding: number | null;
    }[];
  };
  work: {
    workMinutes7d: number;
    completedWorkTasks7d: number;
    totalWorkTasks7d: number;
    productiveHourLabel: string | null;
    avgFreeMinutesToday: number;
    workDaysConfigured: number;
  };
  habits: {
    habitCompletionPct7d: number;
    totalHabitInstances7d: number;
    completedHabitInstances7d: number;
    byHabit: { title: string; completed: number; total: number; rate: number }[];
    wakeTimeTarget: string | null;
    sleepTimeTarget: string | null;
    positivePatterns: string[];
    negativePatterns: string[];
  };
  overall: {
    dailyRate: number;
    weeklyRate: number;
    monthlyRate: number;
    dailySeries: { label: string; value: number; planned: number; completed: number }[];
    goalStats: { active: number; completed: number; list: Goal[] };
    missedCount7d: number;
    mostMissedCategory: Category | null;
    strengths: string[];
    weaknesses: string[];
    totalRecordedTasks: number;
  };
}

export async function recomputeDailyReport(date: ISODate = today()): Promise<DailyReport> {
  const tasks = await listTasksByDate(date);
  const planned = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const skipped = tasks.filter((t) => t.status === 'skipped').length;
  const missed = tasks.filter((t) => t.status === 'missed').length;
  const postponed = tasks.filter((t) => t.status === 'postponed').length;
  const completionRate = planned > 0 ? round((completed / planned) * 100, 1) : 0;

  const minutesByCategory: Partial<Record<Category, number>> = {};
  for (const t of tasks) {
    if (t.status === 'completed') {
      minutesByCategory[t.category] = (minutesByCategory[t.category] ?? 0) + t.durationMin;
    }
  }

  const report: DailyReport = {
    date,
    planned,
    completed,
    skipped,
    missed,
    postponed,
    completionRate,
    minutesByCategory,
    summary: planned > 0 ? `${completed}/${planned} activities completed (${completionRate}%)` : null,
    createdAt: nowISO(),
  };
  await saveDailyReport(report);
  return report;
}

export async function computeReportsBundle(): Promise<ReportsBundle> {
  const end = today();
  const start7 = addDays(end, -6);
  const start30 = addDays(end, -29);

  const [
    user,
    healthProfile,
    eduProfile,
    workProfile,
    tasks30,
    healthLogs7,
    roadmaps,
    habits,
    goals,
  ] = await Promise.all([
    getUserProfile(),
    getHealthProfile(),
    getEducationProfile(),
    getWorkProfile(),
    listTasksInRange(start30, end),
    listHealthLogsInRange(start7, end),
    listRoadmaps(),
    listHabits(true),
    listGoals(),
  ]);

  const tasks7 = tasks30.filter((t) => t.date >= start7);
  const tasksToday = tasks7.filter((t) => t.date === end);
  const days7 = dateRange(start7, end);

  // ---------------- HEALTH ----------------
  const healthTasks7 = tasks7.filter((t) => t.category === 'health');
  const exerciseLogs = healthLogs7.filter((l) => l.type === 'exercise');
  const completedExerciseTasks = healthTasks7.filter(
    (t) => t.status === 'completed' && /exercise|workout|run|walk|gym|yoga|fitness/i.test(t.title)
  );
  const exerciseDays = new Set<string>([
    ...exerciseLogs.map((l) => l.date),
    ...completedExerciseTasks.map((t) => t.date),
  ]);
  const exerciseMinutes7d =
    exerciseLogs.reduce((s, l) => s + l.value, 0) +
    completedExerciseTasks
      .filter((t) => !exerciseLogs.some((l) => l.date === t.date))
      .reduce((s, t) => s + t.durationMin, 0);

  const sleepLogs = healthLogs7.filter((l) => l.type === 'sleep');
  const sleepByDay = new Map<string, number>();
  for (const l of sleepLogs) sleepByDay.set(l.date, l.value);
  const sleepSeries = days7.map((d) => ({
    label: weekdayShort(d).slice(0, 2),
    value: sleepByDay.get(d) ?? 0,
  }));
  const avgSleepHours7d = sleepLogs.length
    ? round(sleepLogs.reduce((s, l) => s + l.value, 0) / sleepLogs.length, 1)
    : null;

  const waterLogs = healthLogs7.filter((l) => l.type === 'water');
  const waterDays = new Map<string, number>();
  for (const l of waterLogs) waterDays.set(l.date, (waterDays.get(l.date) ?? 0) + l.value);
  const avgWaterLiters7d = waterDays.size
    ? round(Array.from(waterDays.values()).reduce((a, b) => a + b, 0) / waterDays.size, 2)
    : null;

  const mealsLogged7d = healthLogs7.filter((l) => l.type === 'meal').length;
  const weightLogs = healthLogs7.filter((l) => l.type === 'weight');
  const latestWeightKg = weightLogs.length ? weightLogs[weightLogs.length - 1].value : user.weightKg;

  // ---------------- EDUCATION ----------------
  const eduTasks30 = tasks30.filter((t) => t.category === 'education');
  const eduTasks7 = tasks7.filter((t) => t.category === 'education');
  const completedEdu7 = eduTasks7.filter((t) => t.status === 'completed');
  const completedEdu30 = eduTasks30.filter((t) => t.status === 'completed');
  const studyDays7 = new Set(completedEdu7.map((t) => t.date)).size;

  const subjectMap = new Map<string, { minutes: number; completed: number }>();
  for (const t of completedEdu30) {
    const key = t.subject || eduProfile.subjects[0] || t.title;
    const prev = subjectMap.get(key) ?? { minutes: 0, completed: 0 };
    subjectMap.set(key, { minutes: prev.minutes + t.durationMin, completed: prev.completed + 1 });
  }
  const subjectsBreakdown = Array.from(subjectMap.entries())
    .map(([subject, v]) => ({ subject, ...v }))
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 6);

  const roadmapSummaries = [];
  for (const rm of roadmaps) {
    const items = await listRoadmapItems(rm.id);
    const done = items.filter((i) => i.status === 'completed');
    const rated = done.filter((i) => i.understanding != null);
    roadmapSummaries.push({
      id: rm.id,
      skill: rm.skill,
      level: rm.currentLevel,
      completedItems: done.length,
      totalItems: items.length,
      avgUnderstanding: rated.length
        ? round(rated.reduce((s, i) => s + (i.understanding ?? 0), 0) / rated.length, 1)
        : null,
    });
  }

  // ---------------- WORK ----------------
  const workTasks7 = tasks7.filter((t) => t.category === 'work');
  const completedWork7 = workTasks7.filter((t) => t.status === 'completed');
  const workMinutes7d = completedWork7.reduce((s, t) => s + t.durationMin, 0);

  const productiveHourLabel = detectMostProductivePeriod(tasks30);
  const freeToday = computeFreeSlots(tasksToday, user.wakeTime, user.sleepTime, 15);
  const avgFreeMinutesToday = freeToday.reduce((s, x) => s + x.minutes, 0);

  // ---------------- HABITS ----------------
  const habitTasks7 = tasks7.filter((t) => t.category === 'habits');
  const completedHabitTasks7 = habitTasks7.filter((t) => t.status === 'completed');
  const byHabitMap = new Map<string, { completed: number; total: number }>();
  for (const t of habitTasks7) {
    const cur = byHabitMap.get(t.title) ?? { completed: 0, total: 0 };
    cur.total += 1;
    if (t.status === 'completed') cur.completed += 1;
    byHabitMap.set(t.title, cur);
  }
  for (const h of habits) {
    if (!byHabitMap.has(h.title)) byHabitMap.set(h.title, { completed: 0, total: 0 });
  }
  const byHabit = Array.from(byHabitMap.entries()).map(([title, v]) => ({
    title,
    completed: v.completed,
    total: v.total,
    rate: v.total ? Math.round((v.completed / v.total) * 100) : 0,
  }));
  const positivePatterns = byHabit
    .filter((h) => h.total >= 2 && h.rate >= 70)
    .map((h) => `${h.title} (${h.rate}% consistency)`);
  const negativePatterns = byHabit
    .filter((h) => h.total >= 2 && h.rate < 50)
    .map((h) => `${h.title} (${h.completed}/${h.total} completed)`);

  // ---------------- OVERALL ----------------
  const rateOf = (list: Task[]) =>
    list.length ? Math.round((list.filter((t) => t.status === 'completed').length / list.length) * 100) : 0;

  const dailySeries = days7.map((d) => {
    const list = tasks7.filter((t) => t.date === d);
    const comp = list.filter((t) => t.status === 'completed').length;
    return {
      label: weekdayShort(d).slice(0, 2),
      value: list.length ? Math.round((comp / list.length) * 100) : 0,
      planned: list.length,
      completed: comp,
    };
  });

  const missed7 = tasks7.filter((t) => t.status === 'missed');
  const missedByCat = new Map<Category, number>();
  for (const t of missed7) missedByCat.set(t.category, (missedByCat.get(t.category) ?? 0) + 1);
  let mostMissedCategory: Category | null = null;
  let maxMissed = 0;
  for (const [cat, count] of missedByCat.entries()) {
    if (count > maxMissed) {
      maxMissed = count;
      mostMissedCategory = cat;
    }
  }

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  const categories: Category[] = ['health', 'education', 'work', 'habits', 'goals'];
  for (const cat of categories) {
    const list = tasks7.filter((t) => t.category === cat);
    if (list.length < 2) continue;
    const r = rateOf(list);
    if (r >= 75) strengths.push(`${catLabel(cat)}: ${r}% completion (${list.filter((t) => t.status === 'completed').length}/${list.length})`);
    else if (r < 50) weaknesses.push(`${catLabel(cat)}: ${r}% completion (${list.filter((t) => t.status === 'missed').length} missed)`);
  }
  if (productiveHourLabel) strengths.push(`Highest follow-through during ${productiveHourLabel}`);
  if (avgSleepHours7d != null && healthProfile.targetSleepHours && avgSleepHours7d < healthProfile.targetSleepHours - 1) {
    weaknesses.push(`Sleep averaging ${avgSleepHours7d}h vs ${healthProfile.targetSleepHours}h target`);
  }

  return {
    rangeDays: 7,
    health: {
      exerciseSessions7d: exerciseDays.size,
      exerciseMinutes7d: Math.round(exerciseMinutes7d),
      exerciseConsistencyPct: Math.round((exerciseDays.size / 7) * 100),
      avgSleepHours7d,
      sleepSeries,
      avgWaterLiters7d,
      waterTargetLiters: healthProfile.targetWaterLiters ?? 2.5,
      mealsLogged7d,
      latestWeightKg,
      healthTaskCompletionPct: rateOf(healthTasks7),
    },
    education: {
      studyMinutes7d: completedEdu7.reduce((s, t) => s + t.durationMin, 0),
      studyMinutes30d: completedEdu30.reduce((s, t) => s + t.durationMin, 0),
      studyConsistencyPct: Math.round((studyDays7 / 7) * 100),
      subjectsBreakdown,
      roadmaps: roadmapSummaries,
    },
    work: {
      workMinutes7d,
      completedWorkTasks7d: completedWork7.length,
      totalWorkTasks7d: workTasks7.length,
      productiveHourLabel,
      avgFreeMinutesToday,
      workDaysConfigured: workProfile.workDays.length,
    },
    habits: {
      habitCompletionPct7d: rateOf(habitTasks7),
      totalHabitInstances7d: habitTasks7.length,
      completedHabitInstances7d: completedHabitTasks7.length,
      byHabit,
      wakeTimeTarget: user.wakeTime,
      sleepTimeTarget: user.sleepTime,
      positivePatterns,
      negativePatterns,
    },
    overall: {
      dailyRate: rateOf(tasksToday),
      weeklyRate: rateOf(tasks7),
      monthlyRate: rateOf(tasks30),
      dailySeries,
      goalStats: {
        active: goals.filter((g) => g.status === 'active').length,
        completed: goals.filter((g) => g.status === 'completed').length,
        list: goals,
      },
      missedCount7d: missed7.length,
      mostMissedCategory,
      strengths,
      weaknesses,
      totalRecordedTasks: tasks30.length,
    },
  };
}

function detectMostProductivePeriod(tasks: Task[]): string | null {
  const buckets: Record<string, { total: number; done: number }> = {};
  for (const t of tasks) {
    if (!t.startTime) continue;
    const p = periodOf(t.startTime);
    buckets[p] = buckets[p] ?? { total: 0, done: 0 };
    buckets[p].total += 1;
    if (t.status === 'completed') buckets[p].done += 1;
  }
  let best: { p: string; rate: number; done: number } | null = null;
  for (const [p, b] of Object.entries(buckets)) {
    if (b.total < 2) continue;
    const rate = b.done / b.total;
    if (!best || rate > best.rate || (rate === best.rate && b.done > best.done)) {
      best = { p, rate, done: b.done };
    }
  }
  return best ? `${best.p.replace('_', ' ')} (${Math.round(best.rate * 100)}%)` : null;
}

/**
 * Proactive AI Recommendation Engine (Module 5): generates insights strictly
 * grounded in real SQLite records without inventing observations.
 */
export async function refreshProactiveInsights(): Promise<AIInsight[]> {
  const end = today();
  const start7 = addDays(end, -6);
  const [bundle, tasksToday, user] = await Promise.all([
    computeReportsBundle(),
    listTasksByDate(end),
    getUserProfile(),
  ]);

  const created: AIInsight[] = [];
  const expiresTomorrow = addDays(end, 1) + 'T23:59:59.000Z';

  // 1. Overloaded schedule check for today
  const pendingMinutesToday = tasksToday
    .filter((t) => t.status === 'pending')
    .reduce((s, t) => s + t.durationMin, 0);
  const freeToday = computeFreeSlots(tasksToday, user.wakeTime, user.sleepTime, 15).reduce((s, x) => s + x.minutes, 0);
  if (tasksToday.length >= 6 && pendingMinutesToday > 480 && freeToday < 60) {
    created.push(
      await upsertInsightByDedupeKey({
        category: 'overall',
        type: 'warning',
        title: 'Today looks overloaded',
        body: `${Math.round(pendingMinutesToday / 60)}h of pending work with under 1h of free time left. Consider moving non-urgent items.`,
        evidence: { pendingMinutesToday, freeToday, taskCount: tasksToday.length },
        priority: 5,
        dedupeKey: `overload_${end}`,
        expiresAt: expiresTomorrow,
      })
    );
  }

  // 2. Available free block tomorrow/today
  const tomorrowTasks = await listTasksByDate(addDays(end, 1));
  const freeTomorrow = computeFreeSlots(tomorrowTasks, user.wakeTime, user.sleepTime, 45);
  if (freeTomorrow.length && tomorrowTasks.length > 0) {
    const longest = [...freeTomorrow].sort((a, b) => b.minutes - a.minutes)[0];
    if (longest.minutes >= 60) {
      created.push(
        await upsertInsightByDedupeKey({
          category: 'overall',
          type: 'recommendation',
          title: 'Open block tomorrow',
          body: `You have ${longest.minutes} min free tomorrow (${formatShortDate(addDays(end, 1))}) starting ${longest.start}. Good window for deep focus or catch-up.`,
          evidence: { slot: longest },
          priority: 2,
          dedupeKey: `free_tomorrow_${end}`,
          expiresAt: expiresTomorrow,
        })
      );
    }
  }

  // 3. Missed tasks awaiting attention
  const missedTodayOrWeek = bundle.overall.missedCount7d;
  if (missedTodayOrWeek >= 2) {
    created.push(
      await upsertInsightByDedupeKey({
        category: bundle.overall.mostMissedCategory ?? 'overall',
        type: 'pattern',
        title: `${missedTodayOrWeek} missed tasks this week`,
        body: `Most missed items were in ${catLabel(bundle.overall.mostMissedCategory ?? 'goals')}. Chat with SHAPER to reschedule or adjust durations.`,
        evidence: { missedCount7d: missedTodayOrWeek, category: bundle.overall.mostMissedCategory },
        priority: 4,
        dedupeKey: `missed_week_${start7}`,
        expiresAt: expiresTomorrow,
      })
    );
  }

  // 4. Productive hours insight
  if (bundle.work.productiveHourLabel) {
    created.push(
      await upsertInsightByDedupeKey({
        category: 'education',
        type: 'praise',
        title: 'Peak consistency window',
        body: `Your recorded completion rate is highest in the ${bundle.work.productiveHourLabel}. Keep demanding study or priority tasks there.`,
        evidence: { productiveHourLabel: bundle.work.productiveHourLabel },
        priority: 3,
        dedupeKey: `peak_window_${start7}`,
        expiresAt: expiresTomorrow,
      })
    );
  }

  // 5. Exercise regularity check (only if at least some activity history exists)
  if (bundle.overall.totalRecordedTasks >= 4 && bundle.health.exerciseSessions7d <= 1) {
    created.push(
      await upsertInsightByDedupeKey({
        category: 'health',
        type: 'recommendation',
        title: 'Exercise was light this week',
        body: `Only ${bundle.health.exerciseSessions7d} exercise session logged over the last 7 days. Even a 20-minute walk helps keep momentum.`,
        evidence: { exerciseSessions7d: bundle.health.exerciseSessions7d },
        priority: 3,
        dedupeKey: `exercise_light_${start7}`,
        expiresAt: expiresTomorrow,
      })
    );
  }

  return created;
}

function catLabel(c: Category): string {
  switch (c) {
    case 'health': return 'Health';
    case 'education': return 'Education';
    case 'work': return 'Work';
    case 'habits': return 'Personal Habits';
    case 'goals': return 'Personal Goals';
  }
}

export type StreakDayStatus = 'completed' | 'frozen' | 'partial' | 'missed' | 'today_open' | 'empty';

export interface StreakDayEntry {
  iso: ISODate;
  dayNum: number;
  shortDay: string;
  status: StreakDayStatus;
  completed: number;
  total: number;
  pct: number;
}

export interface StreakSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  status: 'protected_today' | 'at_risk' | 'broken';
  activeDays30d: number;
  todayCompleted: number;
  todayTotal: number;
  todayPct: number;
  freezesAvailable: number;
  frozenDates: ISODate[];
  canFreezeYesterday: boolean;
  last14Days: StreakDayEntry[];
}

const STREAK_FREEZE_SETTING_KEY = 'streak_freeze_dates_json';

async function getStoredFreezeDates(): Promise<ISODate[]> {
  const raw = await getSetting(STREAK_FREEZE_SETTING_KEY);
  const parsed = safeJsonParse<unknown>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((x): x is ISODate => typeof x === 'string');
}

/** Computes real 90-day streak maintenance metrics grounded in SQLite tasks and freezes. */
export async function computeStreakSummary(): Promise<StreakSummary> {
  const todayIso = today();
  const start90 = addDays(todayIso, -89);
  const [tasks90, frozenDates] = await Promise.all([
    listTasksInRange(start90, todayIso),
    getStoredFreezeDates(),
  ]);

  const byDate: Record<ISODate, { total: number; completed: number }> = {};
  for (const t of tasks90) {
    if (!byDate[t.date]) byDate[t.date] = { total: 0, completed: 0 };
    byDate[t.date].total += 1;
    if (t.status === 'completed') byDate[t.date].completed += 1;
  }

  const frozenSet = new Set(frozenDates);
  const isQualifying = (d: ISODate): boolean => {
    if (frozenSet.has(d)) return true;
    const stats = byDate[d];
    if (!stats || stats.total === 0) return false;
    return stats.completed >= 1 && stats.completed / stats.total >= 0.5;
  };

  // Walk all 90 days for longest streak & total qualifying days
  const all90 = dateRange(start90, todayIso);
  let longest = 0;
  let run = 0;
  let totalNaturalActiveDays = 0;
  let activeDays30d = 0;
  const start30 = addDays(todayIso, -29);

  for (const d of all90) {
    const stats = byDate[d];
    const naturalOk = Boolean(stats && stats.total > 0 && stats.completed >= 1 && stats.completed / stats.total >= 0.5);
    if (naturalOk) totalNaturalActiveDays += 1;
    if (isQualifying(d)) {
      run += 1;
      if (run > longest) longest = run;
      if (d >= start30) activeDays30d += 1;
    } else {
      run = 0;
    }
  }

  // Current streak: either includes today if already qualifying, or ends at yesterday (at_risk)
  const todayOk = isQualifying(todayIso);
  const yesterdayIso = addDays(todayIso, -1);
  const yesterdayOk = isQualifying(yesterdayIso);

  let currentStreakDays = 0;
  let status: StreakSummary['status'] = 'broken';

  if (todayOk) {
    status = 'protected_today';
    let cursor = todayIso;
    while (cursor >= start90 && isQualifying(cursor)) {
      currentStreakDays += 1;
      cursor = addDays(cursor, -1);
    }
  } else if (yesterdayOk) {
    status = 'at_risk';
    let cursor = yesterdayIso;
    while (cursor >= start90 && isQualifying(cursor)) {
      currentStreakDays += 1;
      cursor = addDays(cursor, -1);
    }
  }

  // User starts with 1 free shield and earns 1 additional shield per 7 natural qualifying days
  const earnedFreezes = 1 + Math.floor(totalNaturalActiveDays / 7);
  const freezesAvailable = Math.max(0, earnedFreezes - frozenDates.length);

  const yStats = byDate[yesterdayIso] ?? { total: 0, completed: 0 };
  const dayBeforeYesterdayOk = isQualifying(addDays(todayIso, -2));
  const canFreezeYesterday =
    freezesAvailable > 0 &&
    !yesterdayOk &&
    (yStats.total > 0 || dayBeforeYesterdayOk);

  const tStats = byDate[todayIso] ?? { total: 0, completed: 0 };
  const todayPct = tStats.total > 0 ? Math.round((tStats.completed / tStats.total) * 100) : 0;

  const last14 = dateRange(addDays(todayIso, -13), todayIso).map((iso): StreakDayEntry => {
    const st = byDate[iso] ?? { total: 0, completed: 0 };
    const pct = st.total > 0 ? Math.round((st.completed / st.total) * 100) : 0;
    const isFrozen = frozenSet.has(iso);
    const ok = st.total > 0 && st.completed >= 1 && st.completed / st.total >= 0.5;

    let dayStatus: StreakDayStatus;
    if (ok) {
      dayStatus = 'completed';
    } else if (isFrozen) {
      dayStatus = 'frozen';
    } else if (iso === todayIso) {
      dayStatus = 'today_open';
    } else if (st.total === 0) {
      dayStatus = 'empty';
    } else if (st.completed > 0) {
      dayStatus = 'partial';
    } else {
      dayStatus = 'missed';
    }

    return {
      iso,
      dayNum: parseISODate(iso).getDate(),
      shortDay: weekdayShort(iso),
      status: dayStatus,
      completed: st.completed,
      total: st.total,
      pct,
    };
  });

  return {
    currentStreakDays,
    longestStreakDays: longest,
    status,
    activeDays30d,
    todayCompleted: tStats.completed,
    todayTotal: tStats.total,
    todayPct,
    freezesAvailable,
    frozenDates,
    canFreezeYesterday,
    last14Days: last14,
  };
}

/** Applies a streak shield to a date (defaulting to yesterday) if a shield is available. */
export async function activateStreakFreeze(dateIso: ISODate = addDays(today(), -1)): Promise<boolean> {
  const summary = await computeStreakSummary();
  if (summary.freezesAvailable <= 0) return false;
  if (summary.frozenDates.includes(dateIso)) return true;
  const next = [...summary.frozenDates, dateIso];
  await setSetting(STREAK_FREEZE_SETTING_KEY, JSON.stringify(next));
  return true;
}
