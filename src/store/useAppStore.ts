import { create } from 'zustand';
import {
  createTask,
  getDailyReview,
  getHealthProfile,
  getSetting,
  getUserProfile,
  listActiveInsights,
  listGoals,
  listHealthLogsInRange,
  listPendingProposals,
  listRoadmapItems,
  listRoadmaps,
  listTasksByDate,
  listUnresolvedPastTasks,
  setSetting,
  setTaskStatus,
  updateHealthProfile,
  updateInsightStatus,
  updateTaskFields,
  updateUserProfile,
} from '@/database/repositories';
import { type BackendHealth, checkBackendHealth } from '@/services/ai/client';
import {
  type ReportsBundle,
  type StreakSummary,
  activateStreakFreeze,
  computeReportsBundle,
  computeStreakSummary,
  recomputeDailyReport,
  refreshProactiveInsights,
} from '@/services/analytics/analyticsService';
import {
  type HealthGuidanceSummary,
  buildHealthGuidance,
  logExercise,
  logMeal,
  logSleep,
  logWater,
  logWeight,
} from '@/services/health/healthService';
import {
  cancelNotification,
  configureNotificationHandler,
  scheduleTaskNotification,
  syncTodayTaskNotifications,
} from '@/services/notifications/notifications';
import {
  approveAndApplyProposal,
  detectAndFlagMissedTasks,
  materializeScheduleForDate,
  rejectProposal,
} from '@/services/scheduling/planner';
import type {
  AIInsight,
  DailyReview,
  Goal,
  HealthLog,
  HealthProfile,
  ISODate,
  LearningRoadmap,
  NewTaskInput,
  Proposal,
  RoadmapItem,
  Task,
  TaskStatus,
  UserProfile,
} from '@/types';
import { today } from '@/utils/date';
import { errorMessage } from '@/utils/misc';

interface AppState {
  initialized: boolean;
  welcomeSeen: boolean;
  loading: boolean;
  error: string | null;

  user: UserProfile | null;
  healthProfile: HealthProfile | null;
  selectedDate: ISODate;
  tasks: Task[];
  missedTasks: Task[];
  goals: Goal[];
  insights: AIInsight[];
  pendingProposals: Proposal[];
  todayHealthLogs: HealthLog[];
  healthGuidance: HealthGuidanceSummary | null;
  reports: ReportsBundle | null;
  streak: StreakSummary | null;
  roadmaps: { roadmap: LearningRoadmap; items: RoadmapItem[] }[];
  todayReview: DailyReview | null;
  backendHealth: BackendHealth | null;

  /** Optional handoff prompt when navigating to Assistant (e.g. "Start daily review", "onboarding", or "Help reschedule Python"). */
  pendingAssistantPrompt: {
    mode: 'chat' | 'review' | 'onboarding';
    text: string;
    autoSend?: boolean;
    hidden?: boolean;
  } | null;

  initialize: () => Promise<void>;
  completeWelcome: () => Promise<void>;
  refreshAll: () => Promise<void>;
  refreshBackendHealth: () => Promise<BackendHealth>;
  setSelectedDate: (date: ISODate) => Promise<void>;

  addTask: (input: NewTaskInput) => Promise<Task>;
  editTask: (id: string, patch: Partial<Task>) => Promise<void>;
  changeTaskStatus: (id: string, status: TaskStatus, reason?: string | null) => Promise<void>;
  dismissInsight: (id: string) => Promise<void>;

  recordWater: (liters: number) => Promise<void>;
  recordSleep: (hours: number) => Promise<void>;
  recordExercise: (minutes: number, type: string) => Promise<void>;
  recordMeal: (description: string) => Promise<void>;
  recordWeight: (kg: number) => Promise<void>;

  approveProposal: (id: string) => Promise<{ appliedCount: number; summary: string[] }>;
  rejectProposal: (id: string) => Promise<void>;

  setPendingAssistantPrompt: (p: AppState['pendingAssistantPrompt']) => void;
  updateProfileDetails: (
    userPatch: Partial<UserProfile>,
    healthPatch?: Partial<HealthProfile>
  ) => Promise<void>;
  protectStreakWithFreeze: (date?: ISODate) => Promise<boolean>;
  reopenOnboarding: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  welcomeSeen: false,
  loading: false,
  error: null,

  user: null,
  healthProfile: null,
  selectedDate: today(),
  tasks: [],
  missedTasks: [],
  goals: [],
  insights: [],
  pendingProposals: [],
  todayHealthLogs: [],
  healthGuidance: null,
  reports: null,
  streak: null,
  roadmaps: [],
  todayReview: null,
  backendHealth: null,
  pendingAssistantPrompt: null,

  initialize: async () => {
    if (get().initialized) return;
    set({ loading: true, error: null });
    try {
      configureNotificationHandler();
      const [user, welcomeFlag] = await Promise.all([
        getUserProfile(),
        getSetting('welcome_seen'),
      ]);
      if (user.onboardingCompleted) {
        await detectAndFlagMissedTasks();
        await materializeScheduleForDate(today());
        await syncTodayTaskNotifications();
        await refreshProactiveInsights();
      }
      await get().refreshAll();
      void get().refreshBackendHealth();
      set({
        initialized: true,
        welcomeSeen: welcomeFlag === '1' || user.onboardingCompleted,
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: errorMessage(err), initialized: true });
    }
  },

  completeWelcome: async () => {
    await setSetting('welcome_seen', '1');
    set({ welcomeSeen: true });
  },

  refreshAll: async () => {
    const curDate = get().selectedDate || today();
    const todayDate = today();
    const [
      user,
      healthProfile,
      tasks,
      unresolvedPast,
      todayList,
      goals,
      insights,
      pendingProposals,
      todayHealthLogs,
      healthGuidance,
      reports,
      streak,
      rawRoadmaps,
      todayReview,
    ] = await Promise.all([
      getUserProfile(),
      getHealthProfile(),
      listTasksByDate(curDate),
      listUnresolvedPastTasks(todayDate),
      curDate === todayDate ? Promise.resolve(null) : listTasksByDate(todayDate),
      listGoals('active'),
      listActiveInsights(),
      listPendingProposals(),
      listHealthLogsInRange(todayDate, todayDate),
      buildHealthGuidance(),
      computeReportsBundle(),
      computeStreakSummary(),
      listRoadmaps(),
      getDailyReview(todayDate),
    ]);

    const todayMissed = (todayList ?? tasks).filter((t) => t.status === 'missed');
    const missedMap = new Map<string, Task>();
    for (const t of [...todayMissed, ...unresolvedPast.filter((x) => x.status === 'missed' || x.status === 'pending')]) {
      missedMap.set(t.id, t);
    }

    const roadmaps = await Promise.all(
      rawRoadmaps.map(async (rm) => ({ roadmap: rm, items: await listRoadmapItems(rm.id) }))
    );

    await recomputeDailyReport(todayDate);

    set({
      user,
      healthProfile,
      tasks,
      missedTasks: Array.from(missedMap.values()),
      goals,
      insights,
      pendingProposals,
      todayHealthLogs,
      healthGuidance,
      reports,
      streak,
      roadmaps,
      todayReview,
    });
  },

  refreshBackendHealth: async () => {
    const backendHealth = await checkBackendHealth();
    set({ backendHealth });
    return backendHealth;
  },

  setSelectedDate: async (date: ISODate) => {
    set({ selectedDate: date });
    const user = get().user;
    if (user?.onboardingCompleted) {
      await materializeScheduleForDate(date);
    }
    const tasks = await listTasksByDate(date);
    set({ tasks });
  },

  addTask: async (input: NewTaskInput) => {
    const task = await createTask(input, 'user');
    await scheduleTaskNotification(task);
    await refreshProactiveInsights();
    await get().refreshAll();
    return task;
  },

  editTask: async (id: string, patch: Partial<Task>) => {
    const updated = await updateTaskFields(id, patch, 'user', 'Edited by user');
    if (updated) {
      if (updated.status === 'pending') await scheduleTaskNotification(updated);
      else await cancelNotification(updated.notificationId);
    }
    await refreshProactiveInsights();
    await get().refreshAll();
  },

  changeTaskStatus: async (id: string, status: TaskStatus, reason = null) => {
    const updated = await setTaskStatus(id, status, 'user', reason);
    if (updated && status !== 'pending') {
      await cancelNotification(updated.notificationId);
    } else if (updated && status === 'pending') {
      await scheduleTaskNotification(updated);
    }
    await refreshProactiveInsights();
    await get().refreshAll();
  },

  dismissInsight: async (id: string) => {
    await updateInsightStatus(id, 'dismissed');
    set({ insights: get().insights.filter((i) => i.id !== id) });
  },

  recordWater: async (liters: number) => {
    await logWater(liters);
    await get().refreshAll();
  },

  recordSleep: async (hours: number) => {
    await logSleep(hours);
    await get().refreshAll();
  },

  recordExercise: async (minutes: number, type: string) => {
    await logExercise(minutes, type);
    await refreshProactiveInsights();
    await get().refreshAll();
  },

  recordMeal: async (description: string) => {
    await logMeal(description);
    await get().refreshAll();
  },

  recordWeight: async (kg: number) => {
    await logWeight(kg);
    await get().refreshAll();
  },

  approveProposal: async (id: string) => {
    const res = await approveAndApplyProposal(id);
    await refreshProactiveInsights();
    await get().refreshAll();
    return res;
  },

  rejectProposal: async (id: string) => {
    await rejectProposal(id);
    await get().refreshAll();
  },

  setPendingAssistantPrompt: (pendingAssistantPrompt) => set({ pendingAssistantPrompt }),

  updateProfileDetails: async (userPatch, healthPatch) => {
    await updateUserProfile(userPatch);
    if (healthPatch) {
      await updateHealthProfile(healthPatch);
    }
    await refreshProactiveInsights();
    await get().refreshAll();
  },

  protectStreakWithFreeze: async (date) => {
    const ok = await activateStreakFreeze(date);
    if (ok) {
      await get().refreshAll();
    }
    return ok;
  },

  reopenOnboarding: async () => {
    await updateUserProfile({ onboardingCompleted: false, onboardingPhase: 'basic' });
    await get().refreshAll();
  },
}));
