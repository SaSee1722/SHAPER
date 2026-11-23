import * as Device from 'expo-device';
import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { getSetting, listTasksByDate, setSetting, updateTaskFields } from '@/database/repositories';
import type { Task } from '@/types';
import { parseISODate, toMinutes, today } from '@/utils/date';

const TASK_CHANNEL_ID = 'shaper-tasks';
const REVIEW_CHANNEL_ID = 'shaper-reviews';
const DAILY_REVIEW_NOTIF_KEY = 'daily_review_notification_id';
const NOTIF_ENABLED_KEY = 'notifications_enabled';

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;
  setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  configureNotificationHandler();

  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(TASK_CHANNEL_ID, {
      name: 'Scheduled Activities',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: '#3D5AFE',
    });
    await setNotificationChannelAsync(REVIEW_CHANNEL_ID, {
      name: 'Daily Evening Review',
      importance: AndroidImportance.DEFAULT,
    });
  }

  if (!Device.isDevice && Platform.OS === 'android') {
    // Emulators still support local notifications on most API levels; proceed to permission check.
  }

  const { status: existing } = await getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const req = await requestPermissionsAsync();
    finalStatus = req.status;
  }
  const granted = finalStatus === 'granted';
  await setSetting(NOTIF_ENABLED_KEY, granted ? '1' : '0');
  return granted;
}

export async function areNotificationsEnabled(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status } = await getPermissionsAsync();
  const setting = await getSetting(NOTIF_ENABLED_KEY);
  return status === 'granted' && setting !== '0';
}

export async function scheduleTaskNotification(task: Task): Promise<string | null> {
  if (Platform.OS === 'web' || !task.startTime || task.status !== 'pending') return null;
  if (!(await areNotificationsEnabled())) return null;

  const targetDate = parseISODate(task.date);
  const totalMin = toMinutes(task.startTime);
  const triggerDate = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate(),
    Math.floor(totalMin / 60),
    totalMin % 60,
    0
  );
  // Remind 5 minutes before when possible.
  const remindAt = new Date(triggerDate.getTime() - 5 * 60_000);
  const fireAt = remindAt.getTime() > Date.now() + 10_000 ? remindAt : triggerDate;
  if (fireAt.getTime() <= Date.now() + 5_000) return null;

  if (task.notificationId) {
    await cancelNotification(task.notificationId);
  }

  const id = await scheduleNotificationAsync({
    content: {
      title: task.title,
      body: `Scheduled for ${task.startTime} (${task.durationMin} min)`,
      data: { kind: 'task', taskId: task.id },
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      channelId: Platform.OS === 'android' ? TASK_CHANNEL_ID : undefined,
    },
  });

  await updateTaskFields(task.id, { notificationId: id }, 'system', 'Scheduled reminder');
  return id;
}

export async function cancelNotification(notificationId: string | null | undefined): Promise<void> {
  if (!notificationId || Platform.OS === 'web') return;
  try {
    await cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore already-fired or missing IDs
  }
}

export async function syncTodayTaskNotifications(): Promise<void> {
  if (Platform.OS === 'web' || !(await areNotificationsEnabled())) return;
  const tasks = await listTasksByDate(today());
  for (const t of tasks) {
    if (t.status === 'pending' && t.startTime && !t.notificationId) {
      await scheduleTaskNotification(t);
    } else if (t.status !== 'pending' && t.notificationId) {
      await cancelNotification(t.notificationId);
    }
  }
}

export async function scheduleDailyReviewReminder(hour = 21, minute = 0): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  if (!(await areNotificationsEnabled())) return null;

  const prevId = await getSetting(DAILY_REVIEW_NOTIF_KEY);
  if (prevId) await cancelNotification(prevId);

  const id = await scheduleNotificationAsync({
    content: {
      title: 'Evening check-in with SHAPER',
      body: 'Take 2 minutes to review your day and shape tomorrow.',
      data: { kind: 'daily_review' },
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? REVIEW_CHANNEL_ID : undefined,
    },
  });
  await setSetting(DAILY_REVIEW_NOTIF_KEY, id);
  return id;
}
