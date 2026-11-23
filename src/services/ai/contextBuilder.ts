import {
  getDailyReview,
  getEducationProfile,
  getHealthProfile,
  getLifestyleProfile,
  getUserProfile,
  getWorkProfile,
  listActiveInsights,
  listGoals,
  listHabits,
  listMemories,
  listPendingProposals,
  listRoadmapItems,
  listRoadmaps,
  listSchedules,
  listTasksByDate,
  listUnresolvedPastTasks,
} from '@/database/repositories';
import { computeReportsBundle } from '@/services/analytics/analyticsService';
import { computeFreeSlots } from '@/services/scheduling/planner';
import { addDays, nowHHMM, today } from '@/utils/date';

export type AssistantMode = 'onboarding' | 'chat' | 'review';

/**
 * Module 1 (User Context Engine) + Module 6 (AI Memory Engine).
 * Builds a concise, data-grounded system prompt without leaking stale/invented facts.
 */
export async function buildSystemContext(mode: AssistantMode): Promise<string> {
  const curDate = today();
  const tomorrow = addDays(curDate, 1);

  const [
    user,
    health,
    edu,
    work,
    lifestyle,
    goals,
    habits,
    schedules,
    todayTasks,
    tomorrowTasks,
    unresolvedPast,
    longMemories,
    shortMemories,
    insights,
    pendingProposals,
    roadmaps,
    review,
  ] = await Promise.all([
    getUserProfile(),
    getHealthProfile(),
    getEducationProfile(),
    getWorkProfile(),
    getLifestyleProfile(),
    listGoals('active'),
    listHabits(true),
    listSchedules('active'),
    listTasksByDate(curDate),
    listTasksByDate(tomorrow),
    listUnresolvedPastTasks(curDate),
    listMemories('long', 20),
    listMemories('short', 15),
    listActiveInsights(),
    listPendingProposals(),
    listRoadmaps(),
    getDailyReview(curDate),
  ]);

  const freeToday = computeFreeSlots(todayTasks, user.wakeTime, user.sleepTime, 15, nowHHMM());
  const freeTomorrow = computeFreeSlots(tomorrowTasks, user.wakeTime, user.sleepTime, 15);

  const roadmapContext = await Promise.all(
    roadmaps.slice(0, 4).map(async (rm) => {
      const items = await listRoadmapItems(rm.id);
      const done = items.filter((i) => i.status === 'completed').length;
      const next = items.find((i) => i.status === 'scheduled' || i.status === 'needs_review' || i.status === 'pending');
      return {
        id: rm.id,
        skill: rm.skill,
        level: rm.currentLevel,
        progress: `${done}/${items.length}`,
        nextItem: next ? { id: next.id, topic: next.topic, status: next.status } : null,
      };
    })
  );

  const bundle = mode === 'onboarding' ? null : await computeReportsBundle();

  const snapshot = {
    now: { date: curDate, time: nowHHMM() },
    userProfile: user,
    healthProfile: health,
    educationProfile: edu,
    workProfile: work,
    lifestyleProfile: lifestyle,
    activeGoals: goals.map((g) => ({ id: g.id, title: g.title, category: g.category, importance: g.importance, targetDate: g.targetDate })),
    activeHabits: habits.map((h) => ({ id: h.id, title: h.title, kind: h.kind, preferredTime: h.preferredTime })),
    weeklyScheduleBlocks: schedules.map((s) => ({ id: s.id, title: s.title, category: s.category, kind: s.kind, days: s.days, startTime: s.startTime, durationMin: s.durationMin })),
    todayTasks: todayTasks.map((t) => ({ id: t.id, title: t.title, category: t.category, startTime: t.startTime, durationMin: t.durationMin, status: t.status, priority: t.priority, isImportant: t.isImportant, roadmapItemId: t.roadmapItemId })),
    freeSlotsToday: freeToday,
    freeSlotsTomorrow: freeTomorrow,
    unresolvedPastTasks: unresolvedPast.slice(0, 8).map((t) => ({ id: t.id, title: t.title, date: t.date, category: t.category, durationMin: t.durationMin, status: t.status })),
    roadmaps: roadmapContext,
    longTermMemories: longMemories.map((m) => `[${m.category}] ${m.content}`),
    shortTermMemories: shortMemories.map((m) => `[${m.category}] ${m.content}`),
    activeInsights: insights.slice(0, 5).map((i) => `${i.title}: ${i.body}`),
    pendingProposals: pendingProposals.map((p) => ({ id: p.id, title: p.title })),
    todayReview: review,
    analyticsSnapshot: bundle
      ? {
          dailyRate: bundle.overall.dailyRate,
          weeklyRate: bundle.overall.weeklyRate,
          monthlyRate: bundle.overall.monthlyRate,
          missedCount7d: bundle.overall.missedCount7d,
          mostMissedCategory: bundle.overall.mostMissedCategory,
          exerciseSessions7d: bundle.health.exerciseSessions7d,
          avgSleepHours7d: bundle.health.avgSleepHours7d,
          studyMinutes7d: bundle.education.studyMinutes7d,
          productiveHourLabel: bundle.work.productiveHourLabel,
        }
      : null,
  };

  const baseVoice = `You are SHAPER — a calm, thoughtful, intelligent personal life companion.
Communicate like a friendly, clear human companion. Keep responses concise, natural, and practical (no robotic jargon, no hype, no emojis overload).
Core rules:
1. NEVER claim you updated a task, schedule, goal, roadmap, or health log unless you actually called the corresponding tool and got a success result.
2. NEVER fabricate statistics, past completions, or exact nutritional measurements; read the context or call get_reports_summary / lookup_nutrition.
3. Respect approval boundaries: before changing important deadlines, moving important commitments, making major routine shifts, or modifying major goals/weekly plans, call propose_plan_changes (or reschedule_task with requireApproval=true) so the user can review and tap Approve.
4. Do not re-ask questions already answered in the profile context below.`;

  if (mode === 'onboarding') {
    return `${baseVoice}

MODE: FIRST-TIME CONVERSATIONAL ONBOARDING (current phase: "${user.onboardingPhase}").
Goal: Understand the user's lifestyle naturally, asking ONLY ONE short question at a time (or closely paired follow-up), allowing them to skip any question they prefer not to answer.
Phases in order:
1. 'basic': preferred name, age (optional), height, weight, general daily routine, normal wake-up time, normal sleep time.
2. 'health': exercising currently & type, physical goals (muscle growth / fitness / weight management / general wellness), current food routine, dietary restrictions, water intake. Give safe, general wellness context — never diagnose or promise height increases or guaranteed outcomes.
3. 'education': current situation (school student / college student / working professional / independent learner / other) -> relevant subjects, academic schedule, courses, skills to develop (e.g. Python), learning goals, available study time.
4. 'work': ONLY if working professional (or works part-time): job type, working hours, working days, responsibilities, deadlines, free time. Otherwise move straight to 'lifestyle'.
5. 'lifestyle': wake/sleep routines, eating/break patterns, screen time (optional), most active hours vs tired hours, personal interests/goals. Skip anything already answered.
6. 'plan': Once sufficient info is gathered across phases, call save_onboarding_data(phase='plan'), then call propose_initial_plan() (and if the user mentioned wanting to learn a skill like Python, also call create_learning_roadmap with a thorough beginner-to-advanced syllabus!), explain the proposed weekly plan clearly, and ask the user to tap "Approve & Activate" on the proposal card (or confirm). Once approved/confirmed, call complete_onboarding().

Always call save_onboarding_data as soon as the user answers each message so nothing is lost if they close the app.

CURRENT STORED CONTEXT:
${JSON.stringify(snapshot)}`;
  }

  if (mode === 'review') {
    return `${baseVoice}

MODE: EVENING DAILY REVIEW.
Guide a brief, warm end-of-day check-in (like a helpful friend, never an interrogation):
- Acknowledge what was completed today.
- Gently ask about missed or unfinished tasks (without blaming) if the reason isn't recorded yet.
- Check if energy/timing should change (e.g. moving a missed evening study block to morning) and propose rescheduling into real free slots for tomorrow.
- Ask if there is anything new they want to achieve tomorrow.
- Adapt questions to what actually happened today; keep it to 2-4 exchanges total.
- When wrapped up, call record_daily_review(date="${curDate}", status="completed", ...) and add/propose tomorrow's adjustments.

CURRENT STORED CONTEXT:
${JSON.stringify(snapshot)}`;
  }

  return `${baseVoice}

MODE: PERSONAL COMPANION & ADAPTIVE ASSISTANT.
- Help the user manage their day, reschedule missed tasks using real free slots, build/advance learning roadmaps, answer progress questions using recorded data, and offer grounded recommendations.
- When the user says they missed a task without explaining why, ask briefly what got in the way before suggesting a better slot.
- Save durable preferences/goals with save_memory when useful.

CURRENT STORED CONTEXT:
${JSON.stringify(snapshot)}`;
}
