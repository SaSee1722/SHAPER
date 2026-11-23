import {
  createRoadmapWithItems,
  createTask,
  insertRoadmapRevisionItem,
  listRoadmapItems,
  listRoadmaps,
  listTasksByDate,
  updateRoadmapItem,
  updateTaskFields,
} from '@/database/repositories';
import { scheduleTaskNotification } from '@/services/notifications/notifications';
import { findBestSlotForDate } from '@/services/scheduling/planner';
import type {
  ISODate,
  LearningRoadmap,
  RoadmapItem,
  RoadmapItemKind,
  RoadmapStage,
  Task,
} from '@/types';
import { today } from '@/utils/date';

export interface CreateRoadmapInput {
  skill: string;
  currentLevel?: RoadmapStage;
  goal?: string | null;
  goalId?: string | null;
  dailyMinutes?: number;
  items: {
    stage: RoadmapStage;
    week: number;
    topic: string;
    explanation: string;
    objective: string;
    practicalTask: string;
    expectedOutcome: string;
    durationMin?: number;
    kind?: RoadmapItemKind;
  }[];
}

export async function createLearningRoadmap(
  input: CreateRoadmapInput
): Promise<{ roadmap: LearningRoadmap; items: RoadmapItem[] }> {
  const dailyMinutes = Math.max(15, Math.min(180, input.dailyMinutes ?? 45));
  const formatted = input.items.map((it, idx) => ({
    orderIndex: idx + 1,
    stage: it.stage,
    week: it.week,
    topic: it.topic,
    explanation: it.explanation,
    objective: it.objective,
    practicalTask: it.practicalTask,
    expectedOutcome: it.expectedOutcome,
    durationMin: Math.max(15, it.durationMin ?? dailyMinutes),
    kind: it.kind ?? 'lesson',
  }));
  return createRoadmapWithItems(
    {
      skill: input.skill,
      currentLevel: input.currentLevel ?? 'beginner',
      goal: input.goal ?? null,
      goalId: input.goalId ?? null,
      dailyMinutes,
      status: 'active',
    },
    formatted
  );
}

/**
 * Schedules the next unscheduled item from a roadmap onto `date` only if the learner
 * doesn't already have an unfinished lesson scheduled from the same roadmap.
 */
export async function scheduleNextRoadmapItem(
  roadmapId: string,
  date: ISODate = today()
): Promise<Task | null> {
  const [roadmaps, items, existingTasks] = await Promise.all([
    listRoadmaps(),
    listRoadmapItems(roadmapId),
    listTasksByDate(date),
  ]);
  const rm = roadmaps.find((r) => r.id === roadmapId);
  if (!rm || rm.status !== 'active') return null;

  // Do not advance if a previous item is still scheduled/in-progress or flagged for review first.
  const alreadyScheduled = items.find((i) => i.status === 'scheduled');
  if (alreadyScheduled) {
    const linked = existingTasks.find((t) => t.id === alreadyScheduled.taskId);
    return linked ?? null;
  }

  const next = items.find((i) => i.status === 'needs_review' || i.status === 'pending');
  if (!next) return null;

  const startTime = await findBestSlotForDate(date, next.durationMin, 'education');
  const notes = [
    `Objective: ${next.objective}`,
    `Summary: ${next.explanation}`,
    `Practice: ${next.practicalTask}`,
    `Outcome: ${next.expectedOutcome}`,
  ].join('\n');

  const task = await createTask(
    {
      title: `${rm.skill}: ${next.topic}`,
      category: 'education',
      date,
      startTime,
      durationMin: next.durationMin,
      priority: 'high',
      notes,
      isImportant: next.kind === 'assessment' || next.kind === 'project',
      source: 'roadmap',
      subject: rm.skill,
      goalId: rm.goalId,
      roadmapItemId: next.id,
    },
    'ai'
  );
  await updateRoadmapItem(next.id, { status: 'scheduled', taskId: task.id });
  await scheduleTaskNotification(task);
  return task;
}

/**
 * Marks a roadmap item complete with self-assessed understanding (1-5).
 * If understanding <= 2, creates a targeted revision session instead of blindly advancing.
 */
export async function completeRoadmapItem(
  roadmapItemId: string,
  understanding: number
): Promise<{ advanced: boolean; revisionCreated: RoadmapItem | null }> {
  const roadmaps = await listRoadmaps();
  let targetItem: RoadmapItem | null = null;
  let parentRm: LearningRoadmap | null = null;

  for (const rm of roadmaps) {
    const items = await listRoadmapItems(rm.id);
    const found = items.find((i) => i.id === roadmapItemId);
    if (found) {
      targetItem = found;
      parentRm = rm;
      break;
    }
  }
  if (!targetItem || !parentRm) return { advanced: false, revisionCreated: null };

  const clampedScore = Math.max(1, Math.min(5, Math.round(understanding)));
  await updateRoadmapItem(targetItem.id, {
    status: 'completed',
    understanding: clampedScore,
    completedAt: new Date().toISOString(),
  });
  if (targetItem.taskId) {
    await updateTaskFields(targetItem.taskId, { status: 'completed', completedAt: new Date().toISOString() }, 'user', `Understanding: ${clampedScore}/5`);
  }

  if (clampedScore <= 2) {
    const revision = await insertRoadmapRevisionItem(targetItem.orderIndex, {
      roadmapId: parentRm.id,
      orderIndex: targetItem.orderIndex + 0.5,
      stage: targetItem.stage,
      week: targetItem.week,
      topic: `Revision: ${targetItem.topic}`,
      explanation: `Short recap of ${targetItem.topic} before moving on, focusing on areas that felt tricky.`,
      objective: `Solidify core concepts from ${targetItem.topic}`,
      practicalTask: `Rework 2 small exercises from ${targetItem.topic} without notes.`,
      expectedOutcome: `Comfortably explain and apply ${targetItem.topic} (3+/5).`,
      durationMin: Math.min(35, targetItem.durationMin),
      kind: 'revision',
    });
    return { advanced: false, revisionCreated: revision };
  }

  return { advanced: true, revisionCreated: null };
}
