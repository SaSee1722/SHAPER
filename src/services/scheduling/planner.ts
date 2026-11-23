import {
  activateProposedSchedules,
  createTask,
  getEducationProfile,
  getGoal,
  getHealthProfile,
  getLifestyleProfile,
  getProposal,
  getTask,
  getUserProfile,
  getWorkProfile,
  listSchedules,
  listTasksByDate,
  listUnresolvedPastTasks,
  rescheduleTaskPreserveHistory,
  resolveProposalStatus,
  setTaskStatus,
  updateTaskFields,
  upsertGoal,
  upsertHabit,
  upsertScheduleBlock,
} from '@/database/repositories';
import {
  cancelNotification,
  scheduleTaskNotification,
} from '@/services/notifications/notifications';
import type {
  Category,
  ChangeOperation,
  EnergyPeriod,
  HHMM,
  ISODate,
  Proposal,
  Task,
  TimeSlot,
} from '@/types';
import {
  PERIOD_RANGES,
  addDays,
  formatShortDate,
  formatTime,
  fromMinutes,
  nowHHMM,
  periodOf,
  toMinutes,
  today,
  weekday,
} from '@/utils/date';

const BUFFER_MIN = 10;

/**
 * Computes free time slots on `date` between wake and sleep times, excluding
 * active/completed tasks on that day and leaving breathing room between blocks.
 */
export function computeFreeSlots(
  tasks: Task[],
  wakeTime: HHMM | null,
  sleepTime: HHMM | null,
  minDurationMin = 20,
  earliestHHMM: HHMM | null = null
): TimeSlot[] {
  const dayStart = toMinutes(wakeTime ?? '07:00');
  let dayEnd = toMinutes(sleepTime ?? '22:30');
  if (dayEnd <= dayStart) dayEnd = 22 * 60 + 30;
  const floor = earliestHHMM ? Math.max(dayStart, toMinutes(earliestHHMM)) : dayStart;

  const busy = tasks
    .filter((t) => t.startTime && (t.status === 'pending' || t.status === 'completed'))
    .map((t) => {
      const s = toMinutes(t.startTime!);
      return [Math.max(dayStart, s - BUFFER_MIN), Math.min(dayEnd, s + t.durationMin + BUFFER_MIN)] as [number, number];
    })
    .sort((a, b) => a[0] - b[0]);

  const merged: [number, number][] = [];
  for (const [s, e] of busy) {
    if (!merged.length || s > merged[merged.length - 1][1]) {
      merged.push([s, e]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
    }
  }

  const slots: TimeSlot[] = [];
  let cursor = floor;
  for (const [bs, be] of merged) {
    if (bs - cursor >= minDurationMin) {
      slots.push({ start: fromMinutes(cursor), end: fromMinutes(bs), minutes: bs - cursor });
    }
    cursor = Math.max(cursor, be);
  }
  if (dayEnd - cursor >= minDurationMin) {
    slots.push({ start: fromMinutes(cursor), end: fromMinutes(dayEnd), minutes: dayEnd - cursor });
  }
  return slots;
}

function scoreSlot(
  slot: TimeSlot,
  category: Category,
  preferredPeriod: EnergyPeriod | null,
  mostActive: EnergyPeriod | null,
  tired: EnergyPeriod | null
): number {
  const p = periodOf(slot.start);
  let score = 0;
  if (preferredPeriod && p === preferredPeriod) score += 30;
  if (mostActive && p === mostActive && (category === 'education' || category === 'work' || category === 'goals')) {
    score += 20;
  }
  if (tired && p === tired) score -= 25;
  if (category === 'health' && (p === 'early_morning' || p === 'morning' || p === 'evening')) score += 10;
  // Slightly prefer earlier slots so work isn't pushed right to bedtime.
  score -= toMinutes(slot.start) / 240;
  return score;
}

export async function findBestSlotForDate(
  date: ISODate,
  durationMin: number,
  category: Category,
  preferredPeriod: EnergyPeriod | null = null
): Promise<HHMM | null> {
  const [user, lifestyle, existing] = await Promise.all([
    getUserProfile(),
    getLifestyleProfile(),
    listTasksByDate(date),
  ]);
  const isToday = date === today();
  const earliest = isToday ? fromMinutes(toMinutes(nowHHMM()) + 15) : null;
  const slots = computeFreeSlots(existing, user.wakeTime, user.sleepTime, durationMin, earliest);
  if (!slots.length) return null;

  // If preferred period falls inside a long slot, propose starting inside that period.
  const candidates: { start: HHMM; score: number }[] = [];
  for (const slot of slots) {
    candidates.push({
      start: slot.start,
      score: scoreSlot(slot, category, preferredPeriod, lifestyle.mostActivePeriod, lifestyle.tiredPeriod),
    });
    if (preferredPeriod) {
      const [pStart, pEnd] = PERIOD_RANGES[preferredPeriod];
      const sMin = toMinutes(slot.start);
      const eMin = toMinutes(slot.end);
      const overlapStart = Math.max(sMin, pStart);
      if (overlapStart > sMin && Math.min(eMin, pEnd) - overlapStart >= durationMin) {
        const sub: TimeSlot = { start: fromMinutes(overlapStart), end: slot.end, minutes: eMin - overlapStart };
        candidates.push({
          start: sub.start,
          score: scoreSlot(sub, category, preferredPeriod, lifestyle.mostActivePeriod, lifestyle.tiredPeriod) + 5,
        });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.start ?? null;
}

export async function suggestAlternativeSlots(
  task: Pick<Task, 'durationMin' | 'category' | 'date'>,
  daysAhead = 3
): Promise<{ date: ISODate; startTime: HHMM; label: string }[]> {
  const results: { date: ISODate; startTime: HHMM; label: string }[] = [];
  const startDay = task.date >= today() ? task.date : today();
  for (let i = 0; i <= daysAhead && results.length < 4; i++) {
    const d = addDays(startDay, i);
    const startTime = await findBestSlotForDate(d, task.durationMin, task.category);
    if (startTime) {
      results.push({
        date: d,
        startTime,
        label: `${d === today() ? 'Today' : formatShortDate(d)} at ${formatTime(startTime)}`,
      });
    }
  }
  return results;
}

/**
 * Generates daily Task rows from active weekly ScheduleBlocks for `date`
 * without duplicating blocks already materialized on that day.
 */
export async function materializeScheduleForDate(date: ISODate): Promise<Task[]> {
  const dow = weekday(date);
  const [schedules, existing, user, lifestyle] = await Promise.all([
    listSchedules('active'),
    listTasksByDate(date),
    getUserProfile(),
    getLifestyleProfile(),
  ]);

  const created: Task[] = [];
  const alreadyIds = new Set(existing.map((t) => t.scheduleId).filter(Boolean));
  const currentTasks = [...existing];

  // Fixed blocks first so flexible blocks route around them.
  const todaysBlocks = schedules
    .filter((s) => s.days.includes(dow) && !alreadyIds.has(s.id))
    .sort((a, b) => (a.kind === 'fixed' ? 0 : 1) - (b.kind === 'fixed' ? 0 : 1));

  for (const block of todaysBlocks) {
    let startTime = block.startTime;
    if (!startTime || block.kind === 'flexible') {
      const slots = computeFreeSlots(currentTasks, user.wakeTime, user.sleepTime, block.durationMin);
      if (slots.length) {
        slots.sort(
          (a, b) =>
            scoreSlot(b, block.category, block.preferredPeriod, lifestyle.mostActivePeriod, lifestyle.tiredPeriod) -
            scoreSlot(a, block.category, block.preferredPeriod, lifestyle.mostActivePeriod, lifestyle.tiredPeriod)
        );
        startTime = slots[0].start;
      }
    }
    const t = await createTask(
      {
        title: block.title,
        category: block.category,
        date,
        startTime: startTime ?? null,
        durationMin: block.durationMin,
        priority: block.priority,
        notes: block.notes,
        isImportant: block.isImportant,
        isFixed: block.kind === 'fixed',
        source: 'plan',
        scheduleId: block.id,
        goalId: block.goalId,
        habitId: block.habitId,
      },
      'system'
    );
    currentTasks.push(t);
    created.push(t);
  }
  return created;
}

/**
 * Marks overdue unresolved tasks as 'missed' while preserving every record so
 * they surface for user/AI rescheduling instead of disappearing.
 */
export async function detectAndFlagMissedTasks(): Promise<Task[]> {
  const curDate = today();
  const flagged: Task[] = [];

  const pastPending = await listUnresolvedPastTasks(curDate);
  for (const t of pastPending) {
    if (t.status === 'pending') {
      const updated = await setTaskStatus(t.id, 'missed', 'system', 'Unfinished by end of day');
      if (updated) flagged.push(updated);
    } else {
      flagged.push(t);
    }
  }

  // Also check fixed-time tasks from earlier today that ended > 30 mins ago.
  const nowMin = toMinutes(nowHHMM());
  const todays = await listTasksByDate(curDate);
  for (const t of todays) {
    if (t.status === 'pending' && t.isFixed && t.startTime) {
      const endMin = toMinutes(t.startTime) + t.durationMin;
      if (nowMin - endMin > 30) {
        const updated = await setTaskStatus(t.id, 'missed', 'system', 'Scheduled window passed');
        if (updated) flagged.push(updated);
      }
    }
  }
  return flagged;
}

/**
 * Builds an initial weekly schedule + goals + habits proposal from onboarding profiles.
 */
export async function buildStarterWeeklyPlan(
  conversationId: string | null = null
): Promise<Proposal> {
  const [user, health, edu, work, lifestyle] = await Promise.all([
    getUserProfile(),
    getHealthProfile(),
    getEducationProfile(),
    getWorkProfile(),
    getLifestyleProfile(),
  ]);

  const operations: ChangeOperation[] = [];
  const diff: { label: string; before: string | null; after: string }[] = [];
  const wakeMin = toMinutes(user.wakeTime ?? '07:00');
  const sleepMin = toMinutes(user.sleepTime ?? '22:30');

  // 1. Work / Academic commitment block
  if (work.workStart && work.workEnd && (user.occupation === 'professional' || work.jobType)) {
    const dur = Math.max(60, toMinutes(work.workEnd) - toMinutes(work.workStart));
    operations.push({
      op: 'upsert_schedule_block',
      block: {
        title: work.jobType ? `Work: ${work.jobType}` : 'Work Block',
        category: 'work',
        kind: 'fixed',
        days: work.workDays.length ? work.workDays : [1, 2, 3, 4, 5],
        startTime: work.workStart,
        durationMin: Math.min(dur, 540),
        priority: 'high',
        isImportant: true,
        status: 'proposed',
        notes: work.responsibilities,
      },
    });
    diff.push({
      label: 'Work schedule',
      before: null,
      after: `${work.workStart}–${work.workEnd} on selected workdays`,
    });
  }

  // 2. Education / Skill learning block
  const studyMin = edu.studyMinutesPerDay ?? (edu.skillsToLearn.length || edu.subjects.length ? 45 : 0);
  if (studyMin > 0) {
    const studySubject = edu.skillsToLearn[0] || edu.subjects[0] || 'Focused Study';
    const prefPeriod = edu.preferredStudyTime || lifestyle.mostActivePeriod || 'evening';
    operations.push({
      op: 'upsert_schedule_block',
      block: {
        title: `Learn ${studySubject}`,
        category: 'education',
        kind: 'flexible',
        days: [1, 2, 3, 4, 5, 6],
        durationMin: Math.min(120, Math.max(25, studyMin)),
        priority: 'high',
        preferredPeriod: prefPeriod,
        isImportant: true,
        status: 'proposed',
      },
    });
    operations.push({
      op: 'upsert_goal',
      goal: {
        title: edu.learningGoals || `Build proficiency in ${studySubject}`,
        category: 'education',
        importance: 'major',
        metric: 'sessions',
        targetValue: 20,
      },
    });
    diff.push({
      label: 'Learning block',
      before: null,
      after: `${studyMin} min (${studySubject}) during ${prefPeriod.replace('_', ' ')}`,
    });
  }

  // 3. Health & Exercise
  const exName = health.exerciseTypes ? `Exercise: ${health.exerciseTypes}` : 'Daily Movement & Exercise';
  operations.push({
    op: 'upsert_schedule_block',
    block: {
      title: exName,
      category: 'health',
      kind: 'flexible',
      days: [1, 2, 4, 5, 6],
      durationMin: 40,
      priority: 'high',
      preferredPeriod: wakeMin <= 450 ? 'morning' : 'evening',
      isImportant: false,
      status: 'proposed',
    },
  });
  if (health.physicalGoals) {
    operations.push({
      op: 'upsert_goal',
      goal: {
        title: health.physicalGoals,
        category: 'health',
        importance: 'major',
      },
    });
  }
  diff.push({ label: 'Health & Exercise', before: null, after: `${exName} (40 min, 5 days/week)` });

  // 4. Morning hydration & wind-down habits
  operations.push({
    op: 'upsert_schedule_block',
    block: {
      title: 'Morning hydration & day check',
      category: 'habits',
      kind: 'fixed',
      days: [0, 1, 2, 3, 4, 5, 6],
      startTime: fromMinutes(wakeMin + 15),
      durationMin: 15,
      priority: 'medium',
      status: 'proposed',
    },
  });
  operations.push({
    op: 'upsert_schedule_block',
    block: {
      title: 'Evening wind-down & screen off',
      category: 'habits',
      kind: 'fixed',
      days: [0, 1, 2, 3, 4, 5, 6],
      startTime: fromMinutes(sleepMin - 30),
      durationMin: 25,
      priority: 'medium',
      status: 'proposed',
    },
  });
  diff.push({
    label: 'Daily anchor habits',
    before: null,
    after: `Morning check at ${fromMinutes(wakeMin + 15)} & wind-down at ${fromMinutes(sleepMin - 30)}`,
  });

  // 5. Personal goal block if provided
  if (lifestyle.personalGoals) {
    operations.push({
      op: 'upsert_goal',
      goal: { title: lifestyle.personalGoals, category: 'goals', importance: 'normal' },
    });
    operations.push({
      op: 'upsert_schedule_block',
      block: {
        title: lifestyle.personalGoals,
        category: 'goals',
        kind: 'flexible',
        days: [0, 3, 6],
        durationMin: 45,
        priority: 'medium',
        preferredPeriod: 'afternoon',
        status: 'proposed',
      },
    });
    diff.push({ label: 'Personal goal', before: null, after: lifestyle.personalGoals });
  }

  operations.push({ op: 'activate_plan', planId: 'initial' });

  // Save proposed blocks immediately as 'proposed' so they appear only once approved, or upsert on approval.
  const { createProposal } = await import('@/database/repositories');
  return createProposal({
    title: 'Activate Personalized Weekly Plan',
    reason: 'Based on your routine, energy peaks, health goals, and learning targets, with breaks and rest preserved.',
    operations,
    diff,
    conversationId,
  });
}

/**
 * Applies an approved Proposal transactionally and refreshes today's tasks & notifications.
 */
export async function approveAndApplyProposal(proposalId: string): Promise<{ appliedCount: number; summary: string[] }> {
  const proposal = await getProposal(proposalId);
  if (!proposal) throw new Error('Proposal not found');
  if (proposal.status !== 'pending') throw new Error(`Proposal is already ${proposal.status}`);

  const summary: string[] = [];
  for (const op of proposal.operations) {
    switch (op.op) {
      case 'reschedule_task': {
        const res = await rescheduleTaskPreserveHistory(op.taskId, op.newDate, op.newStartTime, op.reason ?? proposal.reason, 'ai');
        if (res) {
          await cancelNotification(res.original.notificationId);
          await scheduleTaskNotification(res.rescheduled);
          summary.push(`Rescheduled "${res.rescheduled.title}" to ${op.newDate} ${op.newStartTime ?? ''}`);
        }
        break;
      }
      case 'update_task': {
        const updated = await updateTaskFields(op.taskId, op.fields, 'ai', proposal.reason);
        if (updated) {
          await scheduleTaskNotification(updated);
          summary.push(`Updated "${updated.title}"`);
        }
        break;
      }
      case 'add_task': {
        const created = await createTask({ ...op.task, source: op.task.source ?? 'ai' }, 'ai');
        await scheduleTaskNotification(created);
        summary.push(`Added "${created.title}" on ${created.date}`);
        break;
      }
      case 'upsert_goal': {
        const g = await upsertGoal(op.goal);
        summary.push(`Goal saved: ${g.title}`);
        break;
      }
      case 'archive_goal': {
        const existing = await getGoal(op.goalId);
        if (existing) {
          await upsertGoal({ ...existing, status: 'archived' });
          summary.push(`Archived goal: ${existing.title}`);
        }
        break;
      }
      case 'upsert_schedule_block': {
        const block = await upsertScheduleBlock({ ...op.block, status: 'active' });
        if (block.category === 'habits') {
          await upsertHabit({
            title: block.title,
            category: 'habits',
            days: block.days,
            preferredTime: block.startTime,
            durationMin: block.durationMin,
          });
        }
        summary.push(`Weekly block active: ${block.title}`);
        break;
      }
      case 'archive_schedule_block': {
        const all = await listSchedules();
        const found = all.find((s) => s.id === op.blockId);
        if (found) {
          await upsertScheduleBlock({ ...found, status: 'archived' });
          summary.push(`Removed weekly block: ${found.title}`);
        }
        break;
      }
      case 'activate_plan': {
        await activateProposedSchedules();
        break;
      }
      case 'schedule_roadmap': {
        const { scheduleNextRoadmapItem } = await import('@/services/education/roadmapService');
        const t = await scheduleNextRoadmapItem(op.roadmapId, today());
        if (t) summary.push(`Scheduled next lesson: ${t.title}`);
        break;
      }
    }
  }

  await resolveProposalStatus(proposalId, 'approved');
  const created = await materializeScheduleForDate(today());
  for (const t of created) await scheduleTaskNotification(t);
  return { appliedCount: proposal.operations.length, summary };
}

export async function rejectProposal(proposalId: string): Promise<void> {
  await resolveProposalStatus(proposalId, 'rejected');
}

/** Checks whether a task modification affects an important deadline/commitment and thus requires approval. */
export async function requiresApprovalForTaskChange(taskId: string, newDate?: ISODate): Promise<boolean> {
  const t = await getTask(taskId);
  if (!t) return false;
  if (t.isImportant || t.priority === 'critical' || t.isFixed) return true;
  if (newDate && newDate !== t.date && t.priority === 'high') return true;
  return false;
}
