// Core domain types shared by the database, services, stores and UI.

export type Category = 'health' | 'education' | 'work' | 'habits' | 'goals';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'pending' | 'completed' | 'skipped' | 'postponed' | 'missed';
export type Actor = 'user' | 'ai' | 'system';
export type TaskSource = 'user' | 'ai' | 'plan' | 'review' | 'roadmap';
export type OccupationType = 'school' | 'college' | 'professional' | 'learner' | 'other';
export type EnergyPeriod = 'early_morning' | 'morning' | 'afternoon' | 'evening' | 'night';

/** 'YYYY-MM-DD' in the device's local timezone. */
export type ISODate = string;
/** 'HH:MM' 24h, local time. */
export type HHMM = string;

export interface UserProfile {
  name: string | null;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  occupation: OccupationType | null;
  dailyRoutine: string | null;
  wakeTime: HHMM | null;
  sleepTime: HHMM | null;
  onboardingCompleted: boolean;
  onboardingPhase: OnboardingPhase;
  createdAt: string;
  updatedAt: string;
}

export type OnboardingPhase = 'basic' | 'health' | 'education' | 'work' | 'lifestyle' | 'plan' | 'done';

export interface HealthProfile {
  exercisesCurrently: boolean | null;
  exerciseTypes: string | null;
  physicalGoals: string | null;
  focus: 'muscle' | 'fitness' | 'weight' | 'wellness' | null;
  foodRoutine: string | null;
  dietaryRestrictions: string | null;
  waterIntakeLiters: number | null;
  targetWaterLiters: number | null;
  targetSleepHours: number | null;
  notes: string | null;
}

export interface EducationProfile {
  status: OccupationType | null;
  institution: string | null;
  subjects: string[];
  academicSchedule: string | null;
  courses: string[];
  skillsToLearn: string[];
  learningGoals: string | null;
  studyMinutesPerDay: number | null;
  preferredStudyTime: EnergyPeriod | null;
}

export interface WorkProfile {
  jobType: string | null;
  workStart: HHMM | null;
  workEnd: HHMM | null;
  workDays: number[]; // 0 = Sunday ... 6 = Saturday
  responsibilities: string | null;
  deadlines: { title: string; date: ISODate }[];
  freeTimeNotes: string | null;
}

export interface LifestyleProfile {
  wakeRoutine: string | null;
  sleepRoutine: string | null;
  eatingHabits: string | null;
  screenTimeHours: number | null;
  breakPatterns: string | null;
  preferredWorkHours: string | null;
  mostActivePeriod: EnergyPeriod | null;
  tiredPeriod: EnergyPeriod | null;
  interests: string | null;
  personalGoals: string | null;
}

export interface Goal {
  id: string;
  title: string;
  category: Category;
  description: string | null;
  targetDate: ISODate | null;
  metric: string | null;
  targetValue: number | null;
  currentValue: number;
  status: 'active' | 'completed' | 'paused' | 'archived';
  importance: 'normal' | 'major';
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  title: string;
  category: Category;
  kind: 'positive' | 'negative';
  days: number[]; // weekdays it applies to
  preferredTime: HHMM | null;
  durationMin: number;
  active: boolean;
  createdAt: string;
}

/** A recurring block in the weekly plan. 'fixed' blocks have a set time; 'flexible' blocks are placed by the planner. */
export interface ScheduleBlock {
  id: string;
  title: string;
  category: Category;
  kind: 'fixed' | 'flexible';
  days: number[];
  startTime: HHMM | null;
  durationMin: number;
  priority: Priority;
  preferredPeriod: EnergyPeriod | null;
  isImportant: boolean;
  goalId: string | null;
  habitId: string | null;
  roadmapId: string | null;
  notes: string | null;
  status: 'proposed' | 'active' | 'archived';
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  category: Category;
  date: ISODate;
  startTime: HHMM | null;
  durationMin: number;
  priority: Priority;
  status: TaskStatus;
  notes: string | null;
  isImportant: boolean;
  isFixed: boolean;
  source: TaskSource;
  subject: string | null;
  scheduleId: string | null;
  goalId: string | null;
  habitId: string | null;
  roadmapItemId: string | null;
  originalTaskId: string | null;
  rescheduledToTaskId: string | null;
  missReason: string | null;
  completedAt: string | null;
  notificationId: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskHistoryAction =
  | 'created' | 'completed' | 'skipped' | 'postponed' | 'missed' | 'rescheduled' | 'updated' | 'reopened';

export interface TaskHistoryEntry {
  id: string;
  taskId: string;
  action: TaskHistoryAction;
  fromValue: unknown;
  toValue: unknown;
  reason: string | null;
  actor: Actor;
  createdAt: string;
}

export type HealthLogType = 'sleep' | 'water' | 'exercise' | 'meal' | 'weight' | 'wake';
export interface HealthLog {
  id: string;
  date: ISODate;
  type: HealthLogType;
  value: number;
  unit: string;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface DailyReport {
  date: ISODate;
  planned: number;
  completed: number;
  skipped: number;
  missed: number;
  postponed: number;
  completionRate: number;
  minutesByCategory: Partial<Record<Category, number>>;
  summary: string | null;
  createdAt: string;
}

export type ConversationKind = 'onboarding' | 'chat' | 'review';
export interface Conversation {
  id: string;
  kind: ConversationKind;
  title: string | null;
  createdAt: string;
}

export type MessageRole = 'system' | 'user' | 'assistant' | 'tool';
export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
  extra_content?: Record<string, unknown>;
}
export interface ChatMessage {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string | null;
  toolCalls: ToolCall[] | null;
  toolCallId: string | null;
  name: string | null;
  /** UI metadata, e.g. { proposalId } to render an approval card, { hidden: true } for internal prompts. */
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export type InsightType = 'pattern' | 'recommendation' | 'warning' | 'praise';
export interface AIInsight {
  id: string;
  category: Category | 'overall';
  type: InsightType;
  title: string;
  body: string;
  evidence: Record<string, unknown> | null;
  priority: number;
  status: 'new' | 'seen' | 'dismissed' | 'acted';
  dedupeKey: string;
  createdAt: string;
  expiresAt: string | null;
}

export type RoadmapStage = 'beginner' | 'intermediate' | 'advanced';
export type RoadmapItemKind = 'lesson' | 'exercise' | 'assessment' | 'revision' | 'project';
export interface LearningRoadmap {
  id: string;
  skill: string;
  currentLevel: RoadmapStage;
  goal: string | null;
  goalId: string | null;
  dailyMinutes: number;
  status: 'active' | 'paused' | 'completed';
  createdAt: string;
}
export interface RoadmapItem {
  id: string;
  roadmapId: string;
  orderIndex: number;
  stage: RoadmapStage;
  week: number;
  topic: string;
  explanation: string;
  objective: string;
  practicalTask: string;
  expectedOutcome: string;
  durationMin: number;
  kind: RoadmapItemKind;
  status: 'pending' | 'scheduled' | 'completed' | 'needs_review';
  understanding: number | null; // 1..5 self-reported
  taskId: string | null;
  completedAt: string | null;
}

export interface DailyReview {
  id: string;
  date: ISODate;
  conversationId: string | null;
  mood: string | null;
  summary: string | null;
  missedReasons: { taskId: string; title: string; reason: string }[];
  newGoals: string[];
  status: 'pending' | 'in_progress' | 'completed';
  createdAt: string;
  completedAt: string | null;
}

export type MemoryType = 'long' | 'short';
export interface Memory {
  id: string;
  type: MemoryType;
  category: string;
  content: string;
  importance: number;
  createdAt: string;
  expiresAt: string | null;
}

/** A single operation inside an approval proposal. Applied only after the user approves. */
export type ChangeOperation =
  | { op: 'reschedule_task'; taskId: string; newDate: ISODate; newStartTime: HHMM | null; reason?: string }
  | { op: 'update_task'; taskId: string; fields: Partial<Pick<Task, 'title' | 'date' | 'startTime' | 'durationMin' | 'priority' | 'notes' | 'isImportant'>> }
  | { op: 'add_task'; task: NewTaskInput }
  | { op: 'upsert_goal'; goal: Partial<Goal> & { title: string; category: Category } }
  | { op: 'archive_goal'; goalId: string }
  | { op: 'upsert_schedule_block'; block: Partial<ScheduleBlock> & { title: string; category: Category; days: number[]; durationMin: number } }
  | { op: 'archive_schedule_block'; blockId: string }
  | { op: 'activate_plan'; planId: string }
  | { op: 'schedule_roadmap'; roadmapId: string };

export interface Proposal {
  id: string;
  title: string;
  reason: string;
  operations: ChangeOperation[];
  /** Human readable before/after lines rendered in the approval card. */
  diff: { label: string; before: string | null; after: string }[];
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  conversationId: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface NewTaskInput {
  title: string;
  category: Category;
  date: ISODate;
  startTime?: HHMM | null;
  durationMin: number;
  priority?: Priority;
  notes?: string | null;
  isImportant?: boolean;
  isFixed?: boolean;
  source?: TaskSource;
  subject?: string | null;
  scheduleId?: string | null;
  goalId?: string | null;
  habitId?: string | null;
  roadmapItemId?: string | null;
  originalTaskId?: string | null;
}

export interface TimeSlot {
  start: HHMM;
  end: HHMM;
  minutes: number;
}
