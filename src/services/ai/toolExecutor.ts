import {
  createProposal,
  getTask,
  getUserProfile,
  listTasksByDate,
  rescheduleTaskPreserveHistory,
  saveMemory,
  setTaskStatus,
  updateEducationProfile,
  updateHealthProfile,
  updateLifestyleProfile,
  updateUserProfile,
  updateWorkProfile,
  upsertDailyReview,
  upsertGoal,
} from '@/database/repositories';
import { computeReportsBundle } from '@/services/analytics/analyticsService';
import { completeRoadmapItem, createLearningRoadmap, scheduleNextRoadmapItem } from '@/services/education/roadmapService';
import { logExercise, logMeal, logSleep, logWater, logWeight, lookupNutritionOnline } from '@/services/health/healthService';
import { cancelNotification, scheduleTaskNotification } from '@/services/notifications/notifications';
import {
  buildStarterWeeklyPlan,
  computeFreeSlots,
  findBestSlotForDate,
  materializeScheduleForDate,
  requiresApprovalForTaskChange,
  suggestAlternativeSlots,
} from '@/services/scheduling/planner';
import type { Category, ChangeOperation, OnboardingPhase, Priority, TaskStatus } from '@/types';
import { formatTime, isValidISODate, normalizeTime, nowHHMM, today } from '@/utils/date';

export interface ToolExecResult {
  output: Record<string, unknown>;
  createdProposalId?: string;
  mutatedData?: boolean;
  onboardingCompletedNow?: boolean;
}

const VALID_PHASES = new Set<OnboardingPhase>([
  'basic',
  'health',
  'education',
  'work',
  'lifestyle',
  'plan',
  'done',
]);

export async function executeToolCall(
  name: string,
  rawArgs: string,
  conversationId: string
): Promise<ToolExecResult> {
  let args: any = {};
  try {
    args = rawArgs ? JSON.parse(rawArgs) : {};
  } catch {
    return { output: { ok: false, error: 'Invalid JSON arguments for tool call.' } };
  }

  switch (name) {
    case 'save_onboarding_data': {
      const updates: string[] = [];
      if (args.user) {
        const u = { ...args.user };
        if (u.wakeTime) u.wakeTime = normalizeTime(u.wakeTime) ?? u.wakeTime;
        if (u.sleepTime) u.sleepTime = normalizeTime(u.sleepTime) ?? u.sleepTime;
        await updateUserProfile(u);
        updates.push('user_profile');
      }
      if (args.health) {
        await updateHealthProfile(args.health);
        updates.push('health_profile');
      }
      if (args.education) {
        await updateEducationProfile(args.education);
        updates.push('education_profile');
      }
      if (args.work) {
        const w = { ...args.work };
        if (w.workStart) w.workStart = normalizeTime(w.workStart) ?? w.workStart;
        if (w.workEnd) w.workEnd = normalizeTime(w.workEnd) ?? w.workEnd;
        await updateWorkProfile(w);
        updates.push('work_profile');
      }
      if (args.lifestyle) {
        await updateLifestyleProfile(args.lifestyle);
        updates.push('lifestyle_profile');
      }
      if (args.phase && VALID_PHASES.has(args.phase)) {
        await updateUserProfile({ onboardingPhase: args.phase as OnboardingPhase });
        updates.push(`phase=${args.phase}`);
      }
      return { output: { ok: true, saved: updates }, mutatedData: true };
    }

    case 'propose_initial_plan': {
      const proposal = await buildStarterWeeklyPlan(conversationId);
      await updateUserProfile({ onboardingPhase: 'plan' });
      return {
        output: {
          ok: true,
          proposalId: proposal.id,
          title: proposal.title,
          diff: proposal.diff,
          note: 'Proposal card created in chat. Ask the user to review and tap Approve & Activate.',
        },
        createdProposalId: proposal.id,
        mutatedData: true,
      };
    }

    case 'complete_onboarding': {
      await updateUserProfile({ onboardingCompleted: true, onboardingPhase: 'done' });
      const created = await materializeScheduleForDate(today());
      for (const t of created) await scheduleTaskNotification(t);
      return {
        output: { ok: true, onboardingCompleted: true, todayTasksCount: created.length },
        mutatedData: true,
        onboardingCompletedNow: true,
      };
    }

    case 'get_schedule_and_slots': {
      const date = isValidISODate(args.date) ? args.date : today();
      const [user, tasks] = await Promise.all([getUserProfile(), listTasksByDate(date)]);
      const earliest = date === today() ? nowHHMM() : null;
      const freeSlots = computeFreeSlots(tasks, user.wakeTime, user.sleepTime, args.minMinutes ?? 20, earliest);
      return {
        output: {
          ok: true,
          date,
          tasks: tasks.map((t) => ({
            id: t.id,
            title: t.title,
            category: t.category,
            startTime: t.startTime,
            durationMin: t.durationMin,
            status: t.status,
            priority: t.priority,
            isImportant: t.isImportant,
          })),
          freeSlots,
        },
      };
    }

    case 'add_task': {
      const date = isValidISODate(args.date) ? args.date : today();
      const category = (args.category as Category) || 'goals';
      const durationMin = Math.max(5, Math.round(Number(args.durationMin) || 30));
      let startTime = normalizeTime(args.startTime);
      if (!startTime && args.autoPlace !== false) {
        startTime = await findBestSlotForDate(date, durationMin, category);
      }

      if (args.isImportant || args.priority === 'critical') {
        const op: ChangeOperation = {
          op: 'add_task',
          task: {
            title: String(args.title),
            category,
            date,
            startTime,
            durationMin,
            priority: (args.priority as Priority) ?? 'high',
            notes: args.notes ?? null,
            isImportant: true,
            source: 'ai',
            subject: args.subject ?? null,
          },
        };
        const proposal = await createProposal({
          title: `Add important commitment: ${args.title}`,
          reason: 'Important commitments require your confirmation before adding to your schedule.',
          operations: [op],
          diff: [{ label: String(args.title), before: null, after: `${date} at ${formatTime(startTime)} (${durationMin}m)` }],
          conversationId,
        });
        return {
          output: { ok: true, requiresApproval: true, proposalId: proposal.id },
          createdProposalId: proposal.id,
          mutatedData: true,
        };
      }

      const { createTask } = await import('@/database/repositories');
      const task = await createTask(
        {
          title: String(args.title),
          category,
          date,
          startTime,
          durationMin,
          priority: (args.priority as Priority) ?? 'medium',
          notes: args.notes ?? null,
          isImportant: false,
          source: 'ai',
          subject: args.subject ?? null,
        },
        'ai'
      );
      await scheduleTaskNotification(task);
      return { output: { ok: true, task }, mutatedData: true };
    }

    case 'update_task_status': {
      const updated = await setTaskStatus(String(args.taskId), args.status as TaskStatus, 'ai', args.reason ?? null);
      if (!updated) return { output: { ok: false, error: 'Task not found' } };
      if (updated.status !== 'pending') {
        await cancelNotification(updated.notificationId);
      }
      return { output: { ok: true, task: updated }, mutatedData: true };
    }

    case 'reschedule_task': {
      const task = await getTask(String(args.taskId));
      if (!task) return { output: { ok: false, error: 'Task not found' } };
      const newDate = isValidISODate(args.newDate) ? args.newDate : today();
      let newStartTime = normalizeTime(args.newStartTime);
      if (!newStartTime) {
        newStartTime = await findBestSlotForDate(newDate, task.durationMin, task.category);
        if (!newStartTime) {
          const suggestions = await suggestAlternativeSlots(task);
          return {
            output: {
              ok: false,
              error: `No free ${task.durationMin}-minute slot left on ${newDate}.`,
              suggestions,
            },
          };
        }
      }

      const needsApproval = Boolean(args.requireApproval) || (await requiresApprovalForTaskChange(task.id, newDate));
      if (needsApproval) {
        const proposal = await createProposal({
          title: `Reschedule "${task.title}"`,
          reason: args.reason || 'Adjusting an important or high-priority scheduled block.',
          operations: [{ op: 'reschedule_task', taskId: task.id, newDate, newStartTime, reason: args.reason }],
          diff: [
            {
              label: task.title,
              before: `${task.date} at ${formatTime(task.startTime)}`,
              after: `${newDate} at ${formatTime(newStartTime)}`,
            },
          ],
          conversationId,
        });
        return {
          output: { ok: true, requiresApproval: true, proposalId: proposal.id, proposedSlot: { newDate, newStartTime } },
          createdProposalId: proposal.id,
          mutatedData: true,
        };
      }

      const res = await rescheduleTaskPreserveHistory(task.id, newDate, newStartTime, args.reason ?? 'Rescheduled via assistant', 'ai');
      if (res) {
        await cancelNotification(res.original.notificationId);
        await scheduleTaskNotification(res.rescheduled);
      }
      return {
        output: {
          ok: true,
          originalTaskId: res?.original.id,
          newTask: res?.rescheduled,
        },
        mutatedData: true,
      };
    }

    case 'propose_plan_changes': {
      const proposal = await createProposal({
        title: String(args.title || 'Proposed Schedule Update'),
        reason: String(args.reason || 'Suggested adjustment based on your schedule and goals.'),
        operations: Array.isArray(args.operations) ? args.operations : [],
        diff: Array.isArray(args.diff) ? args.diff : [],
        conversationId,
      });
      return {
        output: { ok: true, proposalId: proposal.id, requiresApproval: true },
        createdProposalId: proposal.id,
        mutatedData: true,
      };
    }

    case 'create_learning_roadmap': {
      const { roadmap, items } = await createLearningRoadmap({
        skill: String(args.skill),
        currentLevel: args.currentLevel ?? 'beginner',
        goal: args.goal ?? null,
        dailyMinutes: args.dailyMinutes ?? 45,
        items: Array.isArray(args.items) ? args.items : [],
      });
      let scheduledTask = null;
      if (args.scheduleFirstToday !== false && items.length > 0) {
        scheduledTask = await scheduleNextRoadmapItem(roadmap.id, today());
      }
      return {
        output: {
          ok: true,
          roadmapId: roadmap.id,
          skill: roadmap.skill,
          itemCount: items.length,
          firstScheduledTask: scheduledTask ? { id: scheduledTask.id, title: scheduledTask.title, startTime: scheduledTask.startTime } : null,
        },
        mutatedData: true,
      };
    }

    case 'complete_roadmap_lesson': {
      const res = await completeRoadmapItem(String(args.roadmapItemId), Number(args.understanding ?? 3));
      let nextTask = null;
      if (args.scheduleNext && !res.revisionCreated) {
        const { listRoadmaps, listRoadmapItems } = await import('@/database/repositories');
        const rms = await listRoadmaps();
        for (const rm of rms) {
          const its = await listRoadmapItems(rm.id);
          if (its.some((i) => i.id === args.roadmapItemId)) {
            nextTask = await scheduleNextRoadmapItem(rm.id, today());
            break;
          }
        }
      }
      return {
        output: { ok: true, advanced: res.advanced, revisionCreated: res.revisionCreated, nextTask },
        mutatedData: true,
      };
    }

    case 'log_health': {
      const date = isValidISODate(args.date) ? args.date : today();
      const val = Number(args.value);
      let log;
      switch (args.type) {
        case 'water': log = await logWater(val, date); break;
        case 'sleep': log = await logSleep(val, undefined, date); break;
        case 'exercise': log = await logExercise(val, String(args.notes || 'Exercise'), date); break;
        case 'weight': log = await logWeight(val, date); break;
        case 'meal': log = await logMeal(String(args.notes || 'Meal'), 'meal', date); break;
        default: return { output: { ok: false, error: 'Unsupported health log type' } };
      }
      return { output: { ok: true, log }, mutatedData: true };
    }

    case 'lookup_nutrition': {
      try {
        const res = await lookupNutritionOnline(String(args.query));
        return { output: { ok: true, ...res } };
      } catch (err) {
        return { output: { ok: false, error: err instanceof Error ? err.message : 'Nutrition lookup failed' } };
      }
    }

    case 'save_memory': {
      const mem = await saveMemory(
        args.type === 'short' ? 'short' : 'long',
        String(args.category || 'general'),
        String(args.content),
        Number(args.importance ?? 3)
      );
      return { output: { ok: true, memoryId: mem.id }, mutatedData: true };
    }

    case 'record_daily_review': {
      const date = isValidISODate(args.date) ? args.date : today();
      const rev = await upsertDailyReview({
        date,
        conversationId,
        mood: args.mood ?? null,
        summary: args.summary ?? null,
        missedReasons: Array.isArray(args.missedReasons) ? args.missedReasons : [],
        newGoals: Array.isArray(args.newGoals) ? args.newGoals : [],
        status: args.status === 'completed' ? 'completed' : 'in_progress',
        completedAt: args.status === 'completed' ? new Date().toISOString() : null,
      });
      if (Array.isArray(args.newGoals)) {
        for (const title of args.newGoals) {
          if (typeof title === 'string' && title.trim()) {
            await upsertGoal({ title: title.trim(), category: 'goals' });
          }
        }
      }
      return { output: { ok: true, review: rev }, mutatedData: true };
    }

    case 'get_reports_summary': {
      const bundle = await computeReportsBundle();
      return { output: { ok: true, reports: bundle } };
    }

    default:
      return { output: { ok: false, error: `Unknown tool: ${name}` } };
  }
}
