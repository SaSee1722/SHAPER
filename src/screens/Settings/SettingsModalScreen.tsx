import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cardStyle, colors, radius, spacing, typography } from '@/constants/theme';
import { ShaperMascot } from '@/components/ShaperMascot';
import { getBackendUrl, setBackendUrl } from '@/services/ai/config';
import { exportBackupToFile, importBackupFromPicker } from '@/services/backup/backupService';
import {
  areNotificationsEnabled,
  ensureNotificationPermissions,
  scheduleDailyReviewReminder,
} from '@/services/notifications/notifications';
import { useAppStore } from '@/store/useAppStore';

export function SettingsModalScreen() {
  const {
    user,
    backendHealth,
    refreshBackendHealth,
    refreshAll,
    reopenOnboarding,
    setPendingAssistantPrompt,
  } = useAppStore();

  const [serverUrl, setServerUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [busyBackup, setBusyBackup] = useState(false);

  useEffect(() => {
    (async () => {
      setServerUrl(await getBackendUrl());
      setNotifEnabled(await areNotificationsEnabled());
    })();
  }, []);

  const handleSaveAndTestServer = async () => {
    if (!serverUrl.trim()) return;
    setTesting(true);
    try {
      await setBackendUrl(serverUrl);
      const h = await refreshBackendHealth();
      if (h.reachable && h.aiConfigured) {
        Alert.alert('Connected', `Backend reachable. Active model: ${h.model}`);
      } else if (h.reachable) {
        Alert.alert('Server reached', 'Backend is running, but LLM_API_KEY is not set in server/.env.');
      } else {
        Alert.alert('Unreachable', h.error || 'Could not reach backend server.');
      }
    } finally {
      setTesting(false);
    }
  };

  const handleEnableNotifications = async () => {
    const ok = await ensureNotificationPermissions();
    setNotifEnabled(ok);
    if (ok) {
      await scheduleDailyReviewReminder(21, 0);
      Alert.alert('Reminders enabled', 'Activity reminders and 9:00 PM daily review reminders are active.');
    } else {
      Alert.alert('Permission needed', 'Notification permission was not granted.');
    }
  };

  const handleExport = async () => {
    setBusyBackup(true);
    try {
      const path = await exportBackupToFile();
      Alert.alert('Backup exported', `Saved backup to ${path}`);
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setBusyBackup(false);
    }
  };

  const handleImport = async () => {
    setBusyBackup(true);
    try {
      const restored = await importBackupFromPicker();
      if (restored) {
        await refreshAll();
        Alert.alert('Backup restored', 'Your local data has been restored.');
      }
    } catch (err) {
      Alert.alert('Import failed', err instanceof Error ? err.message : 'Invalid backup file');
    } finally {
      setBusyBackup(false);
    }
  };

  const handleUpdateProfileWithAi = async () => {
    await reopenOnboarding();
    setPendingAssistantPrompt({
      mode: 'onboarding',
      text: 'Update my lifestyle profile and schedule.',
      autoSend: true,
      hidden: true,
    });
    router.dismiss();
    router.push('/(tabs)/assistant');
  };

  const handleStartReview = () => {
    setPendingAssistantPrompt({
      mode: 'review',
      text: "Let's do my evening daily review.",
      autoSend: true,
    });
    router.dismiss();
    router.push('/(tabs)/assistant');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings & Data</Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.done}>Done</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* AI Backend Configuration */}
        <View style={[cardStyle, styles.card]}>
          <Text style={styles.sectionTitle}>AI Server Connection</Text>
          <Text style={styles.caption}>
            Your AI keys stay safely on the server and are never stored inside the phone app.
          </Text>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor:
                    backendHealth?.reachable && backendHealth?.aiConfigured
                      ? colors.text
                      : colors.textTertiary,
                },
              ]}
            />
            <Text style={styles.statusText}>
              {backendHealth?.reachable
                ? backendHealth.aiConfigured
                  ? `Connected · ${backendHealth.model}`
                  : 'Server reached · AI key not set on server'
                : 'Server not connected'}
            </Text>
          </View>

          <TextInput
            value={serverUrl}
            onChangeText={setServerUrl}
            placeholder="http://localhost:8787"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          <Text style={styles.hintText}>
            Simulator: http://localhost:8787 · Physical phone on same Wi-Fi: http://&lt;Mac-IP&gt;:8787 (or your deployed https:// URL)
          </Text>

          <Pressable onPress={handleSaveAndTestServer} disabled={testing} style={styles.primaryBtn}>
            {testing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>Save & Test Connection</Text>
            )}
          </Pressable>
        </View>

        {/* Notifications */}
        <View style={[cardStyle, styles.card]}>
          <Text style={styles.sectionTitle}>Reminders & Evening Review</Text>
          <Text style={styles.caption}>
            Status: {notifEnabled ? 'Enabled (activity alerts + 9:00 PM check-in)' : 'Not enabled'}
          </Text>
          <View style={styles.rowBtns}>
            <Pressable onPress={handleEnableNotifications} style={styles.secondaryBtn}>
              <Ionicons name="notifications-outline" size={16} color={colors.text} />
              <Text style={styles.secondaryBtnText}>Enable Reminders</Text>
            </Pressable>
            <Pressable onPress={handleStartReview} style={styles.secondaryBtn}>
              <Ionicons name="moon-outline" size={16} color={colors.accent} />
              <Text style={[styles.secondaryBtnText, { color: colors.accent }]}>Run Review Now</Text>
            </Pressable>
          </View>
        </View>

        {/* Profile & Onboarding */}
        <View style={[cardStyle, styles.card]}>
          <View style={styles.profileRow}>
            <ShaperMascot
              size={54}
              animation={user?.onboardingCompleted ? 'MOTIVATION' : 'GREETING'}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.sectionTitle}>Personal Profile</Text>
              <Text style={styles.caption}>
                Name: {user?.name || 'Not set'} · Wake {user?.wakeTime || '—'} · Sleep {user?.sleepTime || '—'}
              </Text>
            </View>
          </View>
          <Pressable onPress={handleUpdateProfileWithAi} style={styles.secondaryBtn}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.text} />
            <Text style={styles.secondaryBtnText}>Update Onboarding Profile with AI</Text>
          </Pressable>
        </View>

        {/* On-device Storage & Backup */}
        <View style={[cardStyle, styles.card]}>
          <Text style={styles.sectionTitle}>Local Data & Backup</Text>
          <Text style={styles.caption}>
            All profiles, schedules, logs, roadmaps, and chats stay privately on your device in SQLite.
          </Text>
          <View style={styles.rowBtns}>
            <Pressable onPress={handleExport} disabled={busyBackup} style={styles.secondaryBtn}>
              <Ionicons name="download-outline" size={16} color={colors.text} />
              <Text style={styles.secondaryBtnText}>Export JSON</Text>
            </Pressable>
            <Pressable onPress={handleImport} disabled={busyBackup} style={styles.secondaryBtn}>
              <Ionicons name="push-outline" size={16} color={colors.text} />
              <Text style={styles.secondaryBtnText}>Import JSON</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { ...typography.title, fontSize: 18, color: colors.text },
  done: { ...typography.heading, color: colors.accent },
  scroll: { padding: spacing.xl, gap: spacing.lg },
  card: { gap: spacing.sm + 2 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sectionTitle: { ...typography.heading, color: colors.text },
  caption: { ...typography.caption, color: colors.textSecondary, lineHeight: 18 },
  hintText: { fontSize: 11, color: colors.textTertiary, lineHeight: 16 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500', color: colors.text },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 14, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: '#FFFFFF' },
  rowBtns: { flexDirection: 'row', gap: spacing.sm },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
  },
  secondaryBtnText: { fontSize: 13, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.text },
});
