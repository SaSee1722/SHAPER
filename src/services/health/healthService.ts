import {
  addHealthLog,
  getHealthProfile,
  getUserProfile,
  listHealthLogsInRange,
} from '@/database/repositories';
import { getBackendUrl, getClientToken } from '@/services/ai/config';
import type { HealthLog, HealthProfile, ISODate, UserProfile } from '@/types';
import { addDays, today } from '@/utils/date';
import { round } from '@/utils/misc';

export interface NutritionLookupResult {
  source: string;
  query: string;
  foods: {
    fdcId: number;
    description: string;
    dataType: string;
    per: string;
    energyKcal: number | null;
    protein: { value: number; unit: string } | null;
    carbohydrate: { value: number; unit: string } | null;
    fat: { value: number; unit: string } | null;
    fiber: { value: number; unit: string } | null;
  }[];
}

export async function lookupNutritionOnline(query: string): Promise<NutritionLookupResult> {
  const baseUrl = await getBackendUrl();
  const token = await getClientToken();
  const headers: Record<string, string> = {};
  if (token) headers['authorization'] = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}/v1/nutrition?query=${encodeURIComponent(query)}`, { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Nutrition lookup failed (${res.status})`);
  }
  return data as NutritionLookupResult;
}

export async function logWater(liters: number, date: ISODate = today()): Promise<HealthLog> {
  return addHealthLog(date, 'water', liters, 'L', null);
}

export async function logSleep(hours: number, wakeTime?: string, date: ISODate = today()): Promise<HealthLog> {
  return addHealthLog(date, 'sleep', hours, 'hours', wakeTime ? { wakeTime } : null);
}

export async function logExercise(minutes: number, type: string, date: ISODate = today()): Promise<HealthLog> {
  return addHealthLog(date, 'exercise', minutes, 'min', { exerciseType: type });
}

export async function logMeal(description: string, mealType = 'meal', date: ISODate = today()): Promise<HealthLog> {
  return addHealthLog(date, 'meal', 1, 'serving', { description, mealType });
}

export async function logWeight(kg: number, date: ISODate = today()): Promise<HealthLog> {
  return addHealthLog(date, 'weight', kg, 'kg', null);
}

export interface HealthGuidanceSummary {
  bmi: number | null;
  recommendedWaterLiters: number;
  todayWaterLiters: number;
  lastSleepHours: number | null;
  weeklyExerciseMinutes: number;
  nutritionGuidance: string[];
  disclaimer: string;
}

/**
 * Generates safe, general wellness & balanced-meal guidance strictly from stored
 * profile & log records — never fabricates exact macro numbers or medical claims.
 */
export async function buildHealthGuidance(): Promise<HealthGuidanceSummary> {
  const cur = today();
  const [user, health, todayLogs, weekLogs] = await Promise.all([
    getUserProfile(),
    getHealthProfile(),
    listHealthLogsInRange(cur, cur),
    listHealthLogsInRange(addDays(cur, -6), cur),
  ]);

  const bmi = computeBmi(user);
  const recommendedWaterLiters = health.targetWaterLiters ?? (user.weightKg ? round(Math.max(1.8, Math.min(3.5, user.weightKg * 0.033)), 1) : 2.5);
  const todayWaterLiters = round(
    todayLogs.filter((l) => l.type === 'water').reduce((s, l) => s + l.value, 0),
    2
  );
  const sleepLogs = weekLogs.filter((l) => l.type === 'sleep');
  const lastSleepHours = sleepLogs.length ? sleepLogs[sleepLogs.length - 1].value : null;
  const weeklyExerciseMinutes = Math.round(
    weekLogs.filter((l) => l.type === 'exercise').reduce((s, l) => s + l.value, 0)
  );

  const nutritionGuidance = buildSafeNutritionTips(health);

  return {
    bmi,
    recommendedWaterLiters,
    todayWaterLiters,
    lastSleepHours,
    weeklyExerciseMinutes,
    nutritionGuidance,
    disclaimer:
      'General wellness guidance only (not medical or clinical nutrition advice). Ask the assistant to look up verified USDA values for specific foods.',
  };
}

function computeBmi(user: UserProfile): number | null {
  if (!user.heightCm || !user.weightKg || user.heightCm < 80) return null;
  const m = user.heightCm / 100;
  return round(user.weightKg / (m * m), 1);
}

function buildSafeNutritionTips(health: HealthProfile): string[] {
  const tips: string[] = [];
  const restrictions = (health.dietaryRestrictions || '').toLowerCase();
  const isVeg = restrictions.includes('veg') || restrictions.includes('vegan');
  const noDairy = restrictions.includes('dairy') || restrictions.includes('lactose') || restrictions.includes('vegan');

  const proteinExamples = isVeg
    ? noDairy
      ? 'lentils, chickpeas, tofu, tempeh, edamame, nuts, and seeds'
      : 'lentils, chickpeas, tofu, Greek yogurt, cottage cheese/paneer, and beans'
    : 'eggs, poultry, fish, Greek yogurt, lentils, tofu, and beans';

  switch (health.focus) {
    case 'muscle':
      tips.push(`Prioritize a reliable protein source at each meal (${proteinExamples}) to support training recovery.`);
      tips.push('Pair strength sessions with complex carbohydrates (oats, rice, whole grains, potatoes) for energy and recovery.');
      break;
    case 'weight':
      tips.push('Build plates around high-fiber vegetables and lean protein first to stay satisfied without heavy calorie density.');
      tips.push(`Include steady protein (${proteinExamples}) and minimize liquid calories while keeping hydration steady.`);
      break;
    case 'fitness':
      tips.push('Balance slow-digesting carbs (oats, brown rice, fruit) around workouts with protein and colorful vegetables.');
      break;
    default:
      tips.push(`Aim for balanced meals with protein (${proteinExamples}), fiber-rich vegetables, whole grains, and healthy fats (olive oil, nuts, avocado).`);
      break;
  }
  tips.push('Spread water intake steadily across the morning and afternoon; keep meals consistent around your routine.');
  return tips;
}
