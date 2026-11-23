import type {
  AIInsight,
  Actor,
  Category,
  ChatMessage,
  Conversation,
  ConversationKind,
  DailyReport,
  DailyReview,
  EducationProfile,
  Goal,
  Habit,
  HealthLog,
  HealthLogType,
  HealthProfile,
  ISODate,
  LearningRoadmap,
  LifestyleProfile,
  Memory,
  MemoryType,
  NewTaskInput,
  Proposal,
  RoadmapItem,
  ScheduleBlock,
  Task,
  TaskHistoryAction,
  TaskHistoryEntry,
  TaskStatus,
  UserProfile,
  WorkProfile,
} from '@/types';
import { nowISO, safeJsonParse, uid } from '@/utils/misc';
import { getDb } from './db';

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value
  );
}

// ---------------------------------------------------------------------------
// Profiles (User, Health, Education, Work, Lifestyle)
// ---------------------------------------------------------------------------

export async function getUserProfile(): Promise<UserProfile> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM user_profile WHERE id = 1');
  return {
    name: r?.name ?? null,
    age: r?.age ?? null,
    heightCm: r?.height_cm ?? null,
    weightKg: r?.weight_kg ?? null,
    occupation: r?.occupation ?? null,
    dailyRoutine: r?.daily_routine ?? null,
    wakeTime: r?.wake_time ?? null,
    sleepTime: r?.sleep_time ?? null,
    onboardingCompleted: Boolean(r?.onboarding_completed),
    onboardingPhase: r?.onboarding_phase ?? 'basic',
    createdAt: r?.created_at ?? nowISO(),
    updatedAt: r?.updated_at ?? nowISO(),
  };
}

export async function updateUserProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
  const db = await getDb();
  const cur = await getUserProfile();
  const next = { ...cur, ...patch, updatedAt: nowISO() };
  await db.runAsync(
    `UPDATE user_profile SET
      name = ?, age = ?, height_cm = ?, weight_kg = ?, occupation = ?,
      daily_routine = ?, wake_time = ?, sleep_time = ?,
      onboarding_completed = ?, onboarding_phase = ?, updated_at = ?
     WHERE id = 1`,
    next.name,
    next.age,
    next.heightCm,
    next.weightKg,
    next.occupation,
    next.dailyRoutine,
    next.wakeTime,
    next.sleepTime,
    next.onboardingCompleted ? 1 : 0,
    next.onboardingPhase,
    next.updatedAt
  );
  return next;
}

export async function getHealthProfile(): Promise<HealthProfile> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM health_profile WHERE id = 1');
  return {
    exercisesCurrently: r?.exercises_currently == null ? null : Boolean(r.exercises_currently),
    exerciseTypes: r?.exercise_types ?? null,
    physicalGoals: r?.physical_goals ?? null,
    focus: r?.focus ?? null,
    foodRoutine: r?.food_routine ?? null,
    dietaryRestrictions: r?.dietary_restrictions ?? null,
    waterIntakeLiters: r?.water_intake_liters ?? null,
    targetWaterLiters: r?.target_water_liters ?? 2.5,
    targetSleepHours: r?.target_sleep_hours ?? 8.0,
    notes: r?.notes ?? null,
  };
}

export async function updateHealthProfile(patch: Partial<HealthProfile>): Promise<HealthProfile> {
  const db = await getDb();
  const cur = await getHealthProfile();
  const next = { ...cur, ...patch };
  await db.runAsync(
    `UPDATE health_profile SET
      exercises_currently = ?, exercise_types = ?, physical_goals = ?, focus = ?,
      food_routine = ?, dietary_restrictions = ?, water_intake_liters = ?,
      target_water_liters = ?, target_sleep_hours = ?, notes = ?
     WHERE id = 1`,
    next.exercisesCurrently == null ? null : next.exercisesCurrently ? 1 : 0,
    next.exerciseTypes,
    next.physicalGoals,
    next.focus,
    next.foodRoutine,
    next.dietaryRestrictions,
    next.waterIntakeLiters,
    next.targetWaterLiters,
    next.targetSleepHours,
    next.notes
  );
  return next;
}

export async function getEducationProfile(): Promise<EducationProfile> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM education_profile WHERE id = 1');
  return {
    status: r?.status ?? null,
    institution: r?.institution ?? null,
    subjects: safeJsonParse(r?.subjects_json, []),
    academicSchedule: r?.academic_schedule ?? null,
    courses: safeJsonParse(r?.courses_json, []),
    skillsToLearn: safeJsonParse(r?.skills_json, []),
    learningGoals: r?.learning_goals ?? null,
    studyMinutesPerDay: r?.study_minutes_per_day ?? null,
    preferredStudyTime: r?.preferred_study_time ?? null,
  };
}

export async function updateEducationProfile(patch: Partial<EducationProfile>): Promise<EducationProfile> {
  const db = await getDb();
  const cur = await getEducationProfile();
  const next = { ...cur, ...patch };
  await db.runAsync(
    `UPDATE education_profile SET
      status = ?, institution = ?, subjects_json = ?, academic_schedule = ?,
      courses_json = ?, skills_json = ?, learning_goals = ?,
      study_minutes_per_day = ?, preferred_study_time = ?
     WHERE id = 1`,
    next.status,
    next.institution,
    JSON.stringify(next.subjects),
    next.academicSchedule,
    JSON.stringify(next.courses),
    JSON.stringify(next.skillsToLearn),
    next.learningGoals,
    next.studyMinutesPerDay,
    next.preferredStudyTime
  );
  return next;
}

export async function getWorkProfile(): Promise<WorkProfile> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM work_profile WHERE id = 1');
  return {
    jobType: r?.job_type ?? null,
    workStart: r?.work_start ?? null,
    workEnd: r?.work_end ?? null,
    workDays: safeJsonParse(r?.work_days_json, [1, 2, 3, 4, 5]),
    responsibilities: r?.responsibilities ?? null,
    deadlines: safeJsonParse(r?.deadlines_json, []),
    freeTimeNotes: r?.free_time_notes ?? null,
  };
}

export async function updateWorkProfile(patch: Partial<WorkProfile>): Promise<WorkProfile> {
  const db = await getDb();
  const cur = await getWorkProfile();
  const next = { ...cur, ...patch };
  await db.runAsync(
    `UPDATE work_profile SET
      job_type = ?, work_start = ?, work_end = ?, work_days_json = ?,
      responsibilities = ?, deadlines_json = ?, free_time_notes = ?
     WHERE id = 1`,
    next.jobType,
    next.workStart,
    next.workEnd,
    JSON.stringify(next.workDays),
    next.responsibilities,
    JSON.stringify(next.deadlines),
    next.freeTimeNotes
  );
  return next;
}

export async function getLifestyleProfile(): Promise<LifestyleProfile> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM lifestyle_profile WHERE id = 1');
  return {
    wakeRoutine: r?.wake_routine ?? null,
    sleepRoutine: r?.sleep_routine ?? null,
    eatingHabits: r?.eating_habits ?? null,
    screenTimeHours: r?.screen_time_hours ?? null,
    breakPatterns: r?.break_patterns ?? null,
    preferredWorkHours: r?.preferred_work_hours ?? null,
    mostActivePeriod: r?.most_active_period ?? null,
    tiredPeriod: r?.tired_period ?? null,
    interests: r?.interests ?? null,
    personalGoals: r?.personal_goals ?? null,
  };
}

export async function updateLifestyleProfile(patch: Partial<LifestyleProfile>): Promise<LifestyleProfile> {
  const db = await getDb();
  const cur = await getLifestyleProfile();
  const next = { ...cur, ...patch };
  await db.runAsync(
    `UPDATE lifestyle_profile SET
      wake_routine = ?, sleep_routine = ?, eating_habits = ?, screen_time_hours = ?,
      break_patterns = ?, preferred_work_hours = ?, most_active_period = ?,
      tired_period = ?, interests = ?, personal_goals = ?
     WHERE id = 1`,
    next.wakeRoutine,
    next.sleepRoutine,
    next.eatingHabits,
    next.screenTimeHours,
    next.breakPatterns,
    next.preferredWorkHours,
    next.mostActivePeriod,
    next.tiredPeriod,
    next.interests,
    next.personalGoals
  );
  return next;
}

// ---------------------------------------------------------------------------
// Goals & Habits
// ---------------------------------------------------------------------------

function mapGoal(r: any): Goal {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    description: r.description ?? null,
    targetDate: r.target_date ?? null,
    metric: r.metric ?? null,
    targetValue: r.target_value ?? null,
    currentValue: r.current_value ?? 0,
    status: r.status,
    importance: r.importance ?? 'normal',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function listGoals(status?: Goal['status']): Promise<Goal[]> {
  const db = await getDb();
  const rows = status
    ? await db.getAllAsync<any>('SELECT * FROM goals WHERE status = ? ORDER BY created_at DESC', status)
    : await db.getAllAsync<any>('SELECT * FROM goals ORDER BY created_at DESC');
  return rows.map(mapGoal);
}

export async function getGoal(id: string): Promise<Goal | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM goals WHERE id = ?', id);
  return r ? mapGoal(r) : null;
}

export async function upsertGoal(input: Partial<Goal> & { title: string; category: Category }): Promise<Goal> {
  const db = await getDb();
  const now = nowISO();
  const id = input.id || uid('goal_');
  const existing = await getGoal(id);
  const g: Goal = {
    id,
    title: input.title,
    category: input.category,
    description: input.description ?? existing?.description ?? null,
    targetDate: input.targetDate ?? existing?.targetDate ?? null,
    metric: input.metric ?? existing?.metric ?? null,
    targetValue: input.targetValue ?? existing?.targetValue ?? null,
    currentValue: input.currentValue ?? existing?.currentValue ?? 0,
    status: input.status ?? existing?.status ?? 'active',
    importance: input.importance ?? existing?.importance ?? 'normal',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.runAsync(
    `INSERT INTO goals (id, title, category, description, target_date, metric, target_value, current_value, status, importance, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, category = excluded.category, description = excluded.description,
       target_date = excluded.target_date, metric = excluded.metric, target_value = excluded.target_value,
       current_value = excluded.current_value, status = excluded.status, importance = excluded.importance,
       updated_at = excluded.updated_at`,
    g.id, g.title, g.category, g.description, g.targetDate, g.metric, g.targetValue, g.currentValue, g.status, g.importance, g.createdAt, g.updatedAt
  );
  return g;
}

function mapHabit(r: any): Habit {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    kind: r.kind ?? 'positive',
    days: safeJsonParse(r.days_json, [0, 1, 2, 3, 4, 5, 6]),
    preferredTime: r.preferred_time ?? null,
    durationMin: r.duration_min ?? 15,
    active: Boolean(r.active),
    createdAt: r.created_at,
  };
}

export async function listHabits(activeOnly = true): Promise<Habit[]> {
  const db = await getDb();
  const rows = activeOnly
    ? await db.getAllAsync<any>('SELECT * FROM habits WHERE active = 1 ORDER BY created_at ASC')
    : await db.getAllAsync<any>('SELECT * FROM habits ORDER BY created_at ASC');
  return rows.map(mapHabit);
}

export async function upsertHabit(input: Partial<Habit> & { title: string; category: Category }): Promise<Habit> {
  const db = await getDb();
  const id = input.id || uid('hab_');
  const h: Habit = {
    id,
    title: input.title,
    category: input.category,
    kind: input.kind ?? 'positive',
    days: input.days ?? [0, 1, 2, 3, 4, 5, 6],
    preferredTime: input.preferredTime ?? null,
    durationMin: input.durationMin ?? 15,
    active: input.active ?? true,
    createdAt: input.createdAt ?? nowISO(),
  };
  await db.runAsync(
    `INSERT INTO habits (id, title, category, kind, days_json, preferred_time, duration_min, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, category = excluded.category, kind = excluded.kind,
       days_json = excluded.days_json, preferred_time = excluded.preferred_time,
       duration_min = excluded.duration_min, active = excluded.active`,
    h.id, h.title, h.category, h.kind, JSON.stringify(h.days), h.preferredTime, h.durationMin, h.active ? 1 : 0, h.createdAt
  );
  return h;
}

// ---------------------------------------------------------------------------
// Schedules (weekly recurring blocks)
// ---------------------------------------------------------------------------

function mapSchedule(r: any): ScheduleBlock {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    kind: r.kind ?? 'flexible',
    days: safeJsonParse(r.days_json, [0, 1, 2, 3, 4, 5, 6]),
    startTime: r.start_time ?? null,
    durationMin: r.duration_min ?? 30,
    priority: r.priority ?? 'medium',
    preferredPeriod: r.preferred_period ?? null,
    isImportant: Boolean(r.is_important),
    goalId: r.goal_id ?? null,
    habitId: r.habit_id ?? null,
    roadmapId: r.roadmap_id ?? null,
    notes: r.notes ?? null,
    status: r.status ?? 'active',
    createdAt: r.created_at,
  };
}

export async function listSchedules(status?: ScheduleBlock['status']): Promise<ScheduleBlock[]> {
  const db = await getDb();
  const rows = status
    ? await db.getAllAsync<any>('SELECT * FROM schedules WHERE status = ? ORDER BY COALESCE(start_time, "99:99") ASC', status)
    : await db.getAllAsync<any>('SELECT * FROM schedules WHERE status != "archived" ORDER BY COALESCE(start_time, "99:99") ASC');
  return rows.map(mapSchedule);
}

export async function upsertScheduleBlock(
  input: Partial<ScheduleBlock> & { title: string; category: Category; days: number[]; durationMin: number }
): Promise<ScheduleBlock> {
  const db = await getDb();
  const id = input.id || uid('sch_');
  const existingRow = await db.getFirstAsync<any>('SELECT * FROM schedules WHERE id = ?', id);
  const existing = existingRow ? mapSchedule(existingRow) : null;
  const s: ScheduleBlock = {
    id,
    title: input.title,
    category: input.category,
    kind: input.kind ?? (input.startTime ? 'fixed' : existing?.kind ?? 'flexible'),
    days: input.days,
    startTime: input.startTime !== undefined ? input.startTime : existing?.startTime ?? null,
    durationMin: input.durationMin,
    priority: input.priority ?? existing?.priority ?? 'medium',
    preferredPeriod: input.preferredPeriod ?? existing?.preferredPeriod ?? null,
    isImportant: input.isImportant ?? existing?.isImportant ?? false,
    goalId: input.goalId ?? existing?.goalId ?? null,
    habitId: input.habitId ?? existing?.habitId ?? null,
    roadmapId: input.roadmapId ?? existing?.roadmapId ?? null,
    notes: input.notes ?? existing?.notes ?? null,
    status: input.status ?? existing?.status ?? 'active',
    createdAt: existing?.createdAt ?? nowISO(),
  };
  await db.runAsync(
    `INSERT INTO schedules (id, title, category, kind, days_json, start_time, duration_min, priority, preferred_period, is_important, goal_id, habit_id, roadmap_id, notes, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, category = excluded.category, kind = excluded.kind,
       days_json = excluded.days_json, start_time = excluded.start_time,
       duration_min = excluded.duration_min, priority = excluded.priority,
       preferred_period = excluded.preferred_period, is_important = excluded.is_important,
       goal_id = excluded.goal_id, habit_id = excluded.habit_id, roadmap_id = excluded.roadmap_id,
       notes = excluded.notes, status = excluded.status`,
    s.id, s.title, s.category, s.kind, JSON.stringify(s.days), s.startTime, s.durationMin,
    s.priority, s.preferredPeriod, s.isImportant ? 1 : 0, s.goalId, s.habitId, s.roadmapId, s.notes, s.status, s.createdAt
  );
  return s;
}

export async function activateProposedSchedules(): Promise<number> {
  const db = await getDb();
  const res = await db.runAsync("UPDATE schedules SET status = 'active' WHERE status = 'proposed'");
  return res.changes;
}

// ---------------------------------------------------------------------------
// Tasks & TaskHistory
// ---------------------------------------------------------------------------

function mapTask(r: any): Task {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    date: r.date,
    startTime: r.start_time ?? null,
    durationMin: r.duration_min ?? 30,
    priority: r.priority ?? 'medium',
    status: r.status ?? 'pending',
    notes: r.notes ?? null,
    isImportant: Boolean(r.is_important),
    isFixed: Boolean(r.is_fixed),
    source: r.source ?? 'user',
    subject: r.subject ?? null,
    scheduleId: r.schedule_id ?? null,
    goalId: r.goal_id ?? null,
    habitId: r.habit_id ?? null,
    roadmapItemId: r.roadmap_item_id ?? null,
    originalTaskId: r.original_task_id ?? null,
    rescheduledToTaskId: r.rescheduled_to_task_id ?? null,
    missReason: r.miss_reason ?? null,
    completedAt: r.completed_at ?? null,
    notificationId: r.notification_id ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getTask(id: string): Promise<Task | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM tasks WHERE id = ?', id);
  return r ? mapTask(r) : null;
}

export async function listTasksByDate(date: ISODate): Promise<Task[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM tasks WHERE date = ? ORDER BY COALESCE(start_time, '99:99') ASC, created_at ASC`,
    date
  );
  return rows.map(mapTask);
}

export async function listTasksInRange(startDate: ISODate, endDate: ISODate): Promise<Task[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM tasks WHERE date >= ? AND date <= ? ORDER BY date ASC, COALESCE(start_time, '99:99') ASC`,
    startDate,
    endDate
  );
  return rows.map(mapTask);
}

export async function listUnresolvedPastTasks(beforeDate: ISODate): Promise<Task[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM tasks WHERE date < ? AND status IN ('pending', 'missed', 'postponed') AND rescheduled_to_task_id IS NULL ORDER BY date DESC, start_time ASC`,
    beforeDate
  );
  return rows.map(mapTask);
}

export async function recordTaskHistory(
  taskId: string,
  action: TaskHistoryAction,
  fromValue: unknown,
  toValue: unknown,
  reason: string | null,
  actor: Actor
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO task_history (id, task_id, action, from_value, to_value, reason, actor, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    uid('hist_'),
    taskId,
    action,
    fromValue == null ? null : JSON.stringify(fromValue),
    toValue == null ? null : JSON.stringify(toValue),
    reason,
    actor,
    nowISO()
  );
}

export async function getTaskHistory(taskId: string): Promise<TaskHistoryEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM task_history WHERE task_id = ? ORDER BY created_at DESC',
    taskId
  );
  return rows.map((r) => ({
    id: r.id,
    taskId: r.task_id,
    action: r.action,
    fromValue: safeJsonParse(r.from_value, r.from_value),
    toValue: safeJsonParse(r.to_value, r.to_value),
    reason: r.reason ?? null,
    actor: r.actor,
    createdAt: r.created_at,
  }));
}

export async function createTask(input: NewTaskInput, actor: Actor = 'user'): Promise<Task> {
  const db = await getDb();
  const now = nowISO();
  const t: Task = {
    id: uid('tsk_'),
    title: input.title,
    category: input.category,
    date: input.date,
    startTime: input.startTime ?? null,
    durationMin: Math.max(5, Math.round(input.durationMin || 30)),
    priority: input.priority ?? 'medium',
    status: 'pending',
    notes: input.notes ?? null,
    isImportant: Boolean(input.isImportant),
    isFixed: Boolean(input.isFixed),
    source: input.source ?? 'user',
    subject: input.subject ?? null,
    scheduleId: input.scheduleId ?? null,
    goalId: input.goalId ?? null,
    habitId: input.habitId ?? null,
    roadmapItemId: input.roadmapItemId ?? null,
    originalTaskId: input.originalTaskId ?? null,
    rescheduledToTaskId: null,
    missReason: null,
    completedAt: null,
    notificationId: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.runAsync(
    `INSERT INTO tasks (
      id, title, category, date, start_time, duration_min, priority, status, notes,
      is_important, is_fixed, source, subject, schedule_id, goal_id, habit_id,
      roadmap_item_id, original_task_id, rescheduled_to_task_id, miss_reason,
      completed_at, notification_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    t.id, t.title, t.category, t.date, t.startTime, t.durationMin, t.priority, t.status, t.notes,
    t.isImportant ? 1 : 0, t.isFixed ? 1 : 0, t.source, t.subject, t.scheduleId, t.goalId, t.habitId,
    t.roadmapItemId, t.originalTaskId, t.rescheduledToTaskId, t.missReason,
    t.completedAt, t.notificationId, t.createdAt, t.updatedAt
  );
  await recordTaskHistory(t.id, 'created', null, { date: t.date, startTime: t.startTime, title: t.title }, null, actor);
  return t;
}

export async function updateTaskFields(
  id: string,
  patch: Partial<Task>,
  actor: Actor = 'user',
  reason: string | null = null
): Promise<Task | null> {
  const db = await getDb();
  const cur = await getTask(id);
  if (!cur) return null;
  const next: Task = { ...cur, ...patch, updatedAt: nowISO() };
  await db.runAsync(
    `UPDATE tasks SET
      title = ?, category = ?, date = ?, start_time = ?, duration_min = ?, priority = ?,
      status = ?, notes = ?, is_important = ?, is_fixed = ?, subject = ?,
      rescheduled_to_task_id = ?, miss_reason = ?, completed_at = ?, notification_id = ?, updated_at = ?
     WHERE id = ?`,
    next.title, next.category, next.date, next.startTime, next.durationMin, next.priority,
    next.status, next.notes, next.isImportant ? 1 : 0, next.isFixed ? 1 : 0, next.subject,
    next.rescheduledToTaskId, next.missReason, next.completedAt, next.notificationId, next.updatedAt, id
  );
  await recordTaskHistory(id, 'updated', { startTime: cur.startTime, date: cur.date, status: cur.status }, { startTime: next.startTime, date: next.date, status: next.status }, reason, actor);
  return next;
}

export async function setTaskStatus(
  id: string,
  status: TaskStatus,
  actor: Actor = 'user',
  reason: string | null = null
): Promise<Task | null> {
  const cur = await getTask(id);
  if (!cur) return null;
  const completedAt = status === 'completed' ? nowISO() : null;
  const missReason = status === 'missed' || status === 'postponed' || status === 'skipped' ? reason ?? cur.missReason : cur.missReason;
  const db = await getDb();
  const updatedAt = nowISO();
  await db.runAsync(
    'UPDATE tasks SET status = ?, completed_at = ?, miss_reason = ?, updated_at = ? WHERE id = ?',
    status, completedAt, missReason, updatedAt, id
  );
  const action: TaskHistoryAction = status === 'pending' ? 'reopened' : status;
  await recordTaskHistory(id, action, { status: cur.status }, { status }, reason, actor);
  return { ...cur, status, completedAt, missReason, updatedAt };
}

/**
 * Reschedules a task without erasing the original record: marks the original as
 * 'postponed' (preserving history) and creates a linked follow-up task.
 */
export async function rescheduleTaskPreserveHistory(
  originalTaskId: string,
  newDate: ISODate,
  newStartTime: string | null,
  reason: string | null,
  actor: Actor = 'ai'
): Promise<{ original: Task; rescheduled: Task } | null> {
  const orig = await getTask(originalTaskId);
  if (!orig) return null;
  const db = await getDb();
  const rescheduled = await createTask(
    {
      title: orig.title,
      category: orig.category,
      date: newDate,
      startTime: newStartTime,
      durationMin: orig.durationMin,
      priority: orig.priority,
      notes: orig.notes,
      isImportant: orig.isImportant,
      isFixed: orig.isFixed,
      source: orig.source,
      subject: orig.subject,
      scheduleId: orig.scheduleId,
      goalId: orig.goalId,
      habitId: orig.habitId,
      roadmapItemId: orig.roadmapItemId,
      originalTaskId: orig.originalTaskId ?? orig.id,
    },
    actor
  );
  const updatedAt = nowISO();
  await db.runAsync(
    `UPDATE tasks SET status = 'postponed', rescheduled_to_task_id = ?, miss_reason = COALESCE(?, miss_reason), updated_at = ? WHERE id = ?`,
    rescheduled.id,
    reason,
    updatedAt,
    orig.id
  );
  await recordTaskHistory(
    orig.id,
    'rescheduled',
    { date: orig.date, startTime: orig.startTime, status: orig.status },
    { rescheduledToTaskId: rescheduled.id, date: newDate, startTime: newStartTime },
    reason,
    actor
  );
  return {
    original: { ...orig, status: 'postponed', rescheduledToTaskId: rescheduled.id, missReason: reason ?? orig.missReason, updatedAt },
    rescheduled,
  };
}

// ---------------------------------------------------------------------------
// Health logs
// ---------------------------------------------------------------------------

export async function addHealthLog(
  date: ISODate,
  type: HealthLogType,
  value: number,
  unit: string,
  details: Record<string, unknown> | null = null
): Promise<HealthLog> {
  const db = await getDb();
  const log: HealthLog = { id: uid('hl_'), date, type, value, unit, details, createdAt: nowISO() };
  await db.runAsync(
    'INSERT INTO health_logs (id, date, type, value, unit, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    log.id, log.date, log.type, log.value, log.unit, details ? JSON.stringify(details) : null, log.createdAt
  );
  if (type === 'weight') {
    await updateUserProfile({ weightKg: value });
  }
  return log;
}

export async function listHealthLogsInRange(startDate: ISODate, endDate: ISODate, type?: HealthLogType): Promise<HealthLog[]> {
  const db = await getDb();
  const rows = type
    ? await db.getAllAsync<any>('SELECT * FROM health_logs WHERE date >= ? AND date <= ? AND type = ? ORDER BY date ASC, created_at ASC', startDate, endDate, type)
    : await db.getAllAsync<any>('SELECT * FROM health_logs WHERE date >= ? AND date <= ? ORDER BY date ASC, created_at ASC', startDate, endDate);
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    type: r.type,
    value: r.value,
    unit: r.unit,
    details: safeJsonParse(r.details_json, null),
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Daily reports
// ---------------------------------------------------------------------------

export async function saveDailyReport(report: DailyReport): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO daily_reports (date, planned, completed, skipped, missed, postponed, completion_rate, minutes_by_category_json, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       planned = excluded.planned, completed = excluded.completed, skipped = excluded.skipped,
       missed = excluded.missed, postponed = excluded.postponed, completion_rate = excluded.completion_rate,
       minutes_by_category_json = excluded.minutes_by_category_json, summary = COALESCE(excluded.summary, daily_reports.summary)`,
    report.date, report.planned, report.completed, report.skipped, report.missed, report.postponed,
    report.completionRate, JSON.stringify(report.minutesByCategory), report.summary, report.createdAt
  );
}

export async function listDailyReports(startDate: ISODate, endDate: ISODate): Promise<DailyReport[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM daily_reports WHERE date >= ? AND date <= ? ORDER BY date ASC',
    startDate,
    endDate
  );
  return rows.map((r) => ({
    date: r.date,
    planned: r.planned,
    completed: r.completed,
    skipped: r.skipped,
    missed: r.missed,
    postponed: r.postponed,
    completionRate: r.completion_rate,
    minutesByCategory: safeJsonParse(r.minutes_by_category_json, {}),
    summary: r.summary ?? null,
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Conversations & Messages
// ---------------------------------------------------------------------------

export async function getOrCreateConversation(kind: ConversationKind, id?: string): Promise<Conversation> {
  const db = await getDb();
  if (id) {
    const existing = await db.getFirstAsync<any>('SELECT * FROM conversations WHERE id = ?', id);
    if (existing) return { id: existing.id, kind: existing.kind, title: existing.title, createdAt: existing.created_at };
  } else {
    const existing = await db.getFirstAsync<any>('SELECT * FROM conversations WHERE kind = ? ORDER BY created_at DESC LIMIT 1', kind);
    if (existing) return { id: existing.id, kind: existing.kind, title: existing.title, createdAt: existing.created_at };
  }
  const conv: Conversation = { id: id || uid('conv_'), kind, title: kind, createdAt: nowISO() };
  await db.runAsync('INSERT INTO conversations (id, kind, title, created_at) VALUES (?, ?, ?, ?)', conv.id, conv.kind, conv.title, conv.createdAt);
  return conv;
}

export async function createConversation(kind: ConversationKind, title: string | null = null): Promise<Conversation> {
  const db = await getDb();
  const conv: Conversation = { id: uid('conv_'), kind, title, createdAt: nowISO() };
  await db.runAsync('INSERT INTO conversations (id, kind, title, created_at) VALUES (?, ?, ?, ?)', conv.id, conv.kind, conv.title, conv.createdAt);
  return conv;
}

export async function listMessages(conversationId: string, limit = 150): Promise<ChatMessage[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM (SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT ?) ORDER BY created_at ASC`,
    conversationId,
    limit
  );
  return rows.map((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    role: r.role,
    content: r.content ?? null,
    toolCalls: safeJsonParse(r.tool_calls_json, null),
    toolCallId: r.tool_call_id ?? null,
    name: r.name ?? null,
    meta: safeJsonParse(r.meta_json, null),
    createdAt: r.created_at,
  }));
}

export async function appendMessage(msg: Omit<ChatMessage, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): Promise<ChatMessage> {
  const db = await getDb();
  const m: ChatMessage = {
    id: msg.id ?? uid('msg_'),
    conversationId: msg.conversationId,
    role: msg.role,
    content: msg.content,
    toolCalls: msg.toolCalls ?? null,
    toolCallId: msg.toolCallId ?? null,
    name: msg.name ?? null,
    meta: msg.meta ?? null,
    createdAt: msg.createdAt ?? nowISO(),
  };
  await db.runAsync(
    `INSERT INTO messages (id, conversation_id, role, content, tool_calls_json, tool_call_id, name, meta_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    m.id,
    m.conversationId,
    m.role,
    m.content,
    m.toolCalls ? JSON.stringify(m.toolCalls) : null,
    m.toolCallId,
    m.name,
    m.meta ? JSON.stringify(m.meta) : null,
    m.createdAt
  );
  return m;
}

// ---------------------------------------------------------------------------
// AI Insights
// ---------------------------------------------------------------------------

export async function listActiveInsights(): Promise<AIInsight[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM ai_insights WHERE status IN ('new', 'seen') ORDER BY priority DESC, created_at DESC LIMIT 20`
  );
  return rows.map((r) => ({
    id: r.id,
    category: r.category,
    type: r.type,
    title: r.title,
    body: r.body,
    evidence: safeJsonParse(r.evidence_json, null),
    priority: r.priority,
    status: r.status,
    dedupeKey: r.dedupe_key,
    createdAt: r.created_at,
    expiresAt: r.expires_at ?? null,
  }));
}

export async function upsertInsightByDedupeKey(
  input: Omit<AIInsight, 'id' | 'createdAt' | 'status'>
): Promise<AIInsight> {
  const db = await getDb();
  const existing = await db.getFirstAsync<any>('SELECT * FROM ai_insights WHERE dedupe_key = ? AND status != "dismissed"', input.dedupeKey);
  const now = nowISO();
  if (existing) {
    await db.runAsync(
      'UPDATE ai_insights SET title = ?, body = ?, evidence_json = ?, priority = ?, expires_at = ? WHERE id = ?',
      input.title, input.body, input.evidence ? JSON.stringify(input.evidence) : null, input.priority, input.expiresAt, existing.id
    );
    return { ...input, id: existing.id, status: existing.status, createdAt: existing.created_at };
  }
  const insight: AIInsight = { ...input, id: uid('ins_'), status: 'new', createdAt: now };
  await db.runAsync(
    `INSERT INTO ai_insights (id, category, type, title, body, evidence_json, priority, status, dedupe_key, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    insight.id, insight.category, insight.type, insight.title, insight.body,
    insight.evidence ? JSON.stringify(insight.evidence) : null, insight.priority, insight.status, insight.dedupeKey, insight.createdAt, insight.expiresAt
  );
  return insight;
}

export async function updateInsightStatus(id: string, status: AIInsight['status']): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE ai_insights SET status = ? WHERE id = ?', status, id);
}

// ---------------------------------------------------------------------------
// Learning Roadmaps
// ---------------------------------------------------------------------------

export async function listRoadmaps(): Promise<LearningRoadmap[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>('SELECT * FROM learning_roadmaps ORDER BY created_at DESC');
  return rows.map((r) => ({
    id: r.id,
    skill: r.skill,
    currentLevel: r.current_level,
    goal: r.goal ?? null,
    goalId: r.goal_id ?? null,
    dailyMinutes: r.daily_minutes ?? 45,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function listRoadmapItems(roadmapId: string): Promise<RoadmapItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>('SELECT * FROM roadmap_items WHERE roadmap_id = ? ORDER BY order_index ASC', roadmapId);
  return rows.map((r) => ({
    id: r.id,
    roadmapId: r.roadmap_id,
    orderIndex: r.order_index,
    stage: r.stage,
    week: r.week,
    topic: r.topic,
    explanation: r.explanation,
    objective: r.objective,
    practicalTask: r.practical_task,
    expectedOutcome: r.expected_outcome,
    durationMin: r.duration_min,
    kind: r.kind,
    status: r.status,
    understanding: r.understanding ?? null,
    taskId: r.task_id ?? null,
    completedAt: r.completed_at ?? null,
  }));
}

export async function createRoadmapWithItems(
  roadmap: Omit<LearningRoadmap, 'id' | 'createdAt'>,
  items: Omit<RoadmapItem, 'id' | 'roadmapId' | 'status' | 'understanding' | 'taskId' | 'completedAt'>[]
): Promise<{ roadmap: LearningRoadmap; items: RoadmapItem[] }> {
  const db = await getDb();
  const rm: LearningRoadmap = { ...roadmap, id: uid('rm_'), createdAt: nowISO() };
  const createdItems: RoadmapItem[] = [];
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO learning_roadmaps (id, skill, current_level, goal, goal_id, daily_minutes, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      rm.id, rm.skill, rm.currentLevel, rm.goal, rm.goalId, rm.dailyMinutes, rm.status, rm.createdAt
    );
    for (const it of items) {
      const item: RoadmapItem = {
        ...it,
        id: uid('rmi_'),
        roadmapId: rm.id,
        status: 'pending',
        understanding: null,
        taskId: null,
        completedAt: null,
      };
      await db.runAsync(
        `INSERT INTO roadmap_items (id, roadmap_id, order_index, stage, week, topic, explanation, objective, practical_task, expected_outcome, duration_min, kind, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        item.id, item.roadmapId, item.orderIndex, item.stage, item.week, item.topic,
        item.explanation, item.objective, item.practicalTask, item.expectedOutcome,
        item.durationMin, item.kind, item.status
      );
      createdItems.push(item);
    }
  });
  return { roadmap: rm, items: createdItems };
}

export async function updateRoadmapItem(id: string, patch: Partial<RoadmapItem>): Promise<void> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM roadmap_items WHERE id = ?', id);
  if (!r) return;
  await db.runAsync(
    `UPDATE roadmap_items SET status = ?, understanding = ?, task_id = ?, completed_at = ? WHERE id = ?`,
    patch.status ?? r.status,
    patch.understanding !== undefined ? patch.understanding : r.understanding,
    patch.taskId !== undefined ? patch.taskId : r.task_id,
    patch.completedAt !== undefined ? patch.completedAt : r.completed_at,
    id
  );
}

export async function insertRoadmapRevisionItem(afterOrderIndex: number, item: Omit<RoadmapItem, 'id' | 'status' | 'understanding' | 'taskId' | 'completedAt'>): Promise<RoadmapItem> {
  const db = await getDb();
  const created: RoadmapItem = {
    ...item,
    id: uid('rmi_'),
    orderIndex: afterOrderIndex + 0.5,
    status: 'pending',
    understanding: null,
    taskId: null,
    completedAt: null,
  };
  await db.runAsync(
    `INSERT INTO roadmap_items (id, roadmap_id, order_index, stage, week, topic, explanation, objective, practical_task, expected_outcome, duration_min, kind, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    created.id, created.roadmapId, created.orderIndex, created.stage, created.week, created.topic,
    created.explanation, created.objective, created.practicalTask, created.expectedOutcome,
    created.durationMin, created.kind, created.status
  );
  return created;
}

// ---------------------------------------------------------------------------
// Daily Reviews, Memories, Proposals
// ---------------------------------------------------------------------------

export async function getDailyReview(date: ISODate): Promise<DailyReview | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM daily_reviews WHERE date = ?', date);
  if (!r) return null;
  return {
    id: r.id,
    date: r.date,
    conversationId: r.conversation_id ?? null,
    mood: r.mood ?? null,
    summary: r.summary ?? null,
    missedReasons: safeJsonParse(r.missed_reasons_json, []),
    newGoals: safeJsonParse(r.new_goals_json, []),
    status: r.status,
    createdAt: r.created_at,
    completedAt: r.completed_at ?? null,
  };
}

export async function upsertDailyReview(input: Partial<DailyReview> & { date: ISODate }): Promise<DailyReview> {
  const db = await getDb();
  const cur = await getDailyReview(input.date);
  const rev: DailyReview = {
    id: cur?.id ?? input.id ?? uid('rev_'),
    date: input.date,
    conversationId: input.conversationId !== undefined ? input.conversationId : cur?.conversationId ?? null,
    mood: input.mood !== undefined ? input.mood : cur?.mood ?? null,
    summary: input.summary !== undefined ? input.summary : cur?.summary ?? null,
    missedReasons: input.missedReasons ?? cur?.missedReasons ?? [],
    newGoals: input.newGoals ?? cur?.newGoals ?? [],
    status: input.status ?? cur?.status ?? 'in_progress',
    createdAt: cur?.createdAt ?? nowISO(),
    completedAt: input.completedAt !== undefined ? input.completedAt : cur?.completedAt ?? null,
  };
  await db.runAsync(
    `INSERT INTO daily_reviews (id, date, conversation_id, mood, summary, missed_reasons_json, new_goals_json, status, created_at, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       conversation_id = excluded.conversation_id, mood = excluded.mood, summary = excluded.summary,
       missed_reasons_json = excluded.missed_reasons_json, new_goals_json = excluded.new_goals_json,
       status = excluded.status, completed_at = excluded.completed_at`,
    rev.id, rev.date, rev.conversationId, rev.mood, rev.summary,
    JSON.stringify(rev.missedReasons), JSON.stringify(rev.newGoals), rev.status, rev.createdAt, rev.completedAt
  );
  return rev;
}

export async function listMemories(type?: MemoryType, limit = 30): Promise<Memory[]> {
  const db = await getDb();
  const now = nowISO();
  const rows = type
    ? await db.getAllAsync<any>(
        'SELECT * FROM memories WHERE type = ? AND (expires_at IS NULL OR expires_at > ?) ORDER BY importance DESC, created_at DESC LIMIT ?',
        type, now, limit
      )
    : await db.getAllAsync<any>(
        'SELECT * FROM memories WHERE (expires_at IS NULL OR expires_at > ?) ORDER BY importance DESC, created_at DESC LIMIT ?',
        now, limit
      );
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    category: r.category,
    content: r.content,
    importance: r.importance,
    createdAt: r.created_at,
    expiresAt: r.expires_at ?? null,
  }));
}

export async function saveMemory(type: MemoryType, category: string, content: string, importance = 3, expiresAt: string | null = null): Promise<Memory> {
  const db = await getDb();
  const mem: Memory = { id: uid('mem_'), type, category, content, importance, createdAt: nowISO(), expiresAt };
  await db.runAsync(
    'INSERT INTO memories (id, type, category, content, importance, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    mem.id, mem.type, mem.category, mem.content, mem.importance, mem.createdAt, mem.expiresAt
  );
  return mem;
}

function mapProposal(r: any): Proposal {
  return {
    id: r.id,
    title: r.title,
    reason: r.reason,
    operations: safeJsonParse(r.operations_json, []),
    diff: safeJsonParse(r.diff_json, []),
    status: r.status,
    conversationId: r.conversation_id ?? null,
    createdAt: r.created_at,
    resolvedAt: r.resolved_at ?? null,
  };
}

export async function createProposal(input: Omit<Proposal, 'id' | 'status' | 'createdAt' | 'resolvedAt'>): Promise<Proposal> {
  const db = await getDb();
  const p: Proposal = {
    ...input,
    id: uid('prop_'),
    status: 'pending',
    createdAt: nowISO(),
    resolvedAt: null,
  };
  await db.runAsync(
    `INSERT INTO proposals (id, title, reason, operations_json, diff_json, status, conversation_id, created_at, resolved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    p.id, p.title, p.reason, JSON.stringify(p.operations), JSON.stringify(p.diff), p.status, p.conversationId, p.createdAt, p.resolvedAt
  );
  return p;
}

export async function getProposal(id: string): Promise<Proposal | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<any>('SELECT * FROM proposals WHERE id = ?', id);
  return r ? mapProposal(r) : null;
}

export async function listPendingProposals(): Promise<Proposal[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>("SELECT * FROM proposals WHERE status = 'pending' ORDER BY created_at DESC");
  return rows.map(mapProposal);
}

export async function resolveProposalStatus(id: string, status: 'approved' | 'rejected'): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE proposals SET status = ?, resolved_at = ? WHERE id = ?', status, nowISO(), id);
}

// ---------------------------------------------------------------------------
// Full Snapshot Export / Import (for device backup)
// ---------------------------------------------------------------------------

const BACKUP_TABLES = [
  'app_settings',
  'user_profile',
  'health_profile',
  'education_profile',
  'work_profile',
  'lifestyle_profile',
  'goals',
  'habits',
  'schedules',
  'tasks',
  'task_history',
  'health_logs',
  'daily_reports',
  'conversations',
  'messages',
  'ai_insights',
  'learning_roadmaps',
  'roadmap_items',
  'daily_reviews',
  'memories',
  'proposals',
] as const;

export async function exportDatabaseSnapshot(): Promise<{ version: number; exportedAt: string; tables: Record<string, any[]> }> {
  const db = await getDb();
  const tables: Record<string, any[]> = {};
  for (const name of BACKUP_TABLES) {
    tables[name] = await db.getAllAsync<any>(`SELECT * FROM ${name}`);
  }
  return { version: 1, exportedAt: nowISO(), tables };
}

export async function importDatabaseSnapshot(snapshot: { version: number; tables: Record<string, any[]> }): Promise<void> {
  if (!snapshot?.tables || typeof snapshot.tables !== 'object') {
    throw new Error('Invalid SHAPER backup file.');
  }
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync('PRAGMA foreign_keys = OFF;');
    for (const name of [...BACKUP_TABLES].reverse()) {
      await db.execAsync(`DELETE FROM ${name};`);
    }
    for (const name of BACKUP_TABLES) {
      const rows = snapshot.tables[name];
      if (!Array.isArray(rows) || rows.length === 0) continue;
      for (const row of rows) {
        const cols = Object.keys(row);
        if (cols.length === 0) continue;
        const placeholders = cols.map(() => '?').join(',');
        await db.runAsync(
          `INSERT INTO ${name} (${cols.join(',')}) VALUES (${placeholders})`,
          ...cols.map((c) => row[c])
        );
      }
    }
    await db.execAsync('PRAGMA foreign_keys = ON;');
  });
}
