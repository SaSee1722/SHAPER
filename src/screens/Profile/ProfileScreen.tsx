import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cardStyle, colors, fonts, radius, spacing, typography } from '@/constants/theme';
import { ScreenHeader } from '@/components/ScreenHeader';
import type { StreakDayEntry } from '@/services/analytics/analyticsService';
import { useAppStore } from '@/store/useAppStore';
import type { OccupationType } from '@/types';
import { normalizeTime } from '@/utils/date';

const COLOR_GREEN = '#00C853';
const COLOR_RED = '#EF4444';
const COLOR_AMBER = '#F59E0B';

const OCCUPATIONS: { key: OccupationType; label: string }[] = [
  { key: 'school', label: 'School' },
  { key: 'college', label: 'College' },
  { key: 'professional', label: 'Professional' },
  { key: 'learner', label: 'Self-Learner' },
  { key: 'other', label: 'Other' },
];

function getInitials(name: string | null | undefined): string {
  if (!name || !name.trim()) return 'S';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

function formatOccupation(occ: OccupationType | null | undefined): string {
  if (!occ) return 'Not set';
  const found = OCCUPATIONS.find((o) => o.key === occ);
  return found ? found.label : occ;
}

export function ProfileScreen() {
  const {
    user,
    healthProfile,
    streak,
    goals,
    refreshAll,
    updateProfileDetails,
    protectStreakWithFreeze,
    reopenOnboarding,
    setPendingAssistantPrompt,
  } = useAppStore();

  const [refreshing, setRefreshing] = useState(false);
  const [freezing, setFreezing] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Edit form state
  const [nameInput, setNameInput] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [occInput, setOccInput] = useState<OccupationType | null>(null);
  const [wakeInput, setWakeInput] = useState('');
  const [sleepInput, setSleepInput] = useState('');
  const [waterTargetInput, setWaterTargetInput] = useState('');
  const [sleepTargetInput, setSleepTargetInput] = useState('');
  const [routineInput, setRoutineInput] = useState('');

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const openEditModal = () => {
    triggerHaptic();
    setNameInput(user?.name ?? '');
    setAgeInput(user?.age != null ? String(user.age) : '');
    setHeightInput(user?.heightCm != null ? String(user.heightCm) : '');
    setWeightInput(user?.weightKg != null ? String(user.weightKg) : '');
    setOccInput(user?.occupation ?? null);
    setWakeInput(user?.wakeTime ?? '07:00');
    setSleepInput(user?.sleepTime ?? '22:30');
    setWaterTargetInput(
      healthProfile?.targetWaterLiters != null ? String(healthProfile.targetWaterLiters) : '2.5'
    );
    setSleepTargetInput(
      healthProfile?.targetSleepHours != null ? String(healthProfile.targetSleepHours) : '8'
    );
    setRoutineInput(user?.dailyRoutine ?? '');
    setEditVisible(true);
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    try {
      const normalizedWake = normalizeTime(wakeInput) ?? user?.wakeTime ?? null;
      const normalizedSleep = normalizeTime(sleepInput) ?? user?.sleepTime ?? null;

      const parsedAge = Number(ageInput);
      const parsedHeight = Number(heightInput);
      const parsedWeight = Number(weightInput);
      const parsedWater = Number(waterTargetInput);
      const parsedSleepTarget = Number(sleepTargetInput);

      await updateProfileDetails(
        {
          name: nameInput.trim() || null,
          age: ageInput.trim() && Number.isFinite(parsedAge) && parsedAge > 0 ? Math.round(parsedAge) : null,
          heightCm:
            heightInput.trim() && Number.isFinite(parsedHeight) && parsedHeight > 0
              ? Math.round(parsedHeight)
              : null,
          weightKg:
            weightInput.trim() && Number.isFinite(parsedWeight) && parsedWeight > 0
              ? Math.round(parsedWeight * 10) / 10
              : null,
          occupation: occInput,
          wakeTime: normalizedWake,
          sleepTime: normalizedSleep,
          dailyRoutine: routineInput.trim() || null,
        },
        {
          targetWaterLiters:
            waterTargetInput.trim() && Number.isFinite(parsedWater) && parsedWater > 0
              ? Math.round(parsedWater * 10) / 10
              : healthProfile?.targetWaterLiters ?? 2.5,
          targetSleepHours:
            sleepTargetInput.trim() && Number.isFinite(parsedSleepTarget) && parsedSleepTarget > 0
              ? Math.round(parsedSleepTarget * 10) / 10
              : healthProfile?.targetSleepHours ?? 8,
        }
      );
      setEditVisible(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleUseStreakFreeze = async () => {
    if (freezing) return;
    triggerHaptic();
    setFreezing(true);
    try {
      const ok = await protectStreakWithFreeze();
      if (ok) {
        Alert.alert('Streak Shield Applied', 'Yesterday has been protected so your streak stays intact.');
      } else {
        Alert.alert('No Shields Available', 'Complete 7 qualifying days to earn your next Streak Shield.');
      }
    } finally {
      setFreezing(false);
    }
  };

  const handleAiOnboarding = async () => {
    triggerHaptic();
    await reopenOnboarding();
    setPendingAssistantPrompt({
      mode: 'onboarding',
      text: 'Update my lifestyle profile and schedule.',
      autoSend: true,
      hidden: true,
    });
    router.push('/(tabs)/assistant');
  };

  const bmiValue = useMemo(() => {
    if (!user?.heightCm || !user?.weightKg || user.heightCm <= 0) return null;
    const hM = user.heightCm / 100;
    return (user.weightKg / (hM * hM)).toFixed(1);
  }, [user]);

  const currentStreak = streak?.currentStreakDays ?? 0;
  const longestStreak = streak?.longestStreakDays ?? 0;
  const activeDays30d = streak?.activeDays30d ?? 0;
  const freezesAvailable = streak?.freezesAvailable ?? 0;
  const last14 = streak?.last14Days ?? [];

  const streakBadgeMeta = useMemo(() => {
    if (!streak || streak.status === 'broken') {
      return {
        label: 'Start Streak Today',
        bg: '#F3F4F6',
        border: '#D1D5DB',
        text: '#374151',
      };
    }
    if (streak.status === 'protected_today') {
      return {
        label: 'Protected Today',
        bg: '#ECFDF5',
        border: COLOR_GREEN,
        text: '#047857',
      };
    }
    return {
      label: 'At Risk · Complete Today',
      bg: '#FFFBEB',
      border: COLOR_AMBER,
      text: '#B45309',
    };
  }, [streak]);

  const todayLockHint = useMemo(() => {
    if (!streak) return 'Add tasks to start tracking your daily streak.';
    if (streak.status === 'protected_today') {
      return `${streak.todayCompleted} of ${streak.todayTotal} tasks completed (${streak.todayPct}%) — today is locked in.`;
    }
    if (streak.todayTotal === 0) {
      return 'No tasks scheduled today yet. Add and complete tasks to maintain your streak.';
    }
    const needed = Math.max(1, Math.ceil(streak.todayTotal * 0.5) - streak.todayCompleted);
    return `Complete ${needed} more ${needed === 1 ? 'task' : 'tasks'} today (50%+ of plan) to lock your streak.`;
  }, [streak]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        subtitle="Streak maintenance & personal info"
        title="Profile"
        rightIcon="settings-outline"
        onRightPress={() => {
          triggerHaptic();
          router.push('/settings');
        }}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* 1. USER IDENTITY HERO CARD */}
        <View style={[cardStyle, styles.heroCard]}>
          <View style={styles.avatarBadge}>
            <Text style={styles.avatarLetters}>{getInitials(user?.name)}</Text>
          </View>

          <View style={styles.heroInfo}>
            <Text style={styles.heroName} numberOfLines={1}>
              {user?.name?.trim() || 'SHAPER Member'}
            </Text>
            <Text style={styles.heroSub} numberOfLines={1}>
              {formatOccupation(user?.occupation)}
              {user?.wakeTime && user?.sleepTime
                ? ` · ${user.wakeTime}–${user.sleepTime}`
                : ''}
            </Text>
            <View style={styles.heroChipsRow}>
              <View style={styles.heroChip}>
                <Ionicons name="flag-outline" size={11} color="#0A0A0A" />
                <Text style={styles.heroChipText}>{goals.length} Active Goals</Text>
              </View>
            </View>
          </View>

          <Pressable
            onPress={openEditModal}
            style={({ pressed }) => [styles.editPillBtn, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="create-outline" size={14} color="#FFFFFF" />
            <Text style={styles.editPillText}>Edit</Text>
          </Pressable>
        </View>

        {/* 2. STREAK MAINTENANCE SECTION */}
        <View style={[cardStyle, styles.sectionCard]}>
          <View style={styles.streakHeaderRow}>
            <View style={styles.streakLeft}>
              <View
                style={[
                  styles.streakFlameBox,
                  currentStreak > 0 && styles.streakFlameBoxActive,
                ]}
              >
                <Ionicons
                  name="flame"
                  size={22}
                  color={currentStreak > 0 ? '#FFFFFF' : '#9CA3AF'}
                />
              </View>
              <View>
                <Text style={styles.sectionEyebrow}>STREAK MAINTENANCE</Text>
                <Text style={styles.streakCountTitle}>
                  {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: streakBadgeMeta.bg,
                  borderColor: streakBadgeMeta.border,
                },
              ]}
            >
              <Text style={[styles.statusPillText, { color: streakBadgeMeta.text }]}>
                {streakBadgeMeta.label}
              </Text>
            </View>
          </View>

          {/* 3-Metric Streak KPIs */}
          <View style={styles.kpiRow}>
            <View style={styles.kpiTile}>
              <Text style={styles.kpiVal}>{longestStreak}d</Text>
              <Text style={styles.kpiLbl}>Best Streak</Text>
            </View>
            <View style={styles.kpiTile}>
              <Text style={styles.kpiVal}>{activeDays30d}/30</Text>
              <Text style={styles.kpiLbl}>30d Active</Text>
            </View>
            <View style={styles.kpiTile}>
              <Text style={styles.kpiVal}>{freezesAvailable}</Text>
              <Text style={styles.kpiLbl}>Streak Shields</Text>
            </View>
          </View>

          {/* 14-Day Streak History Tracker */}
          <View style={styles.historyWrap}>
            <Text style={styles.subHeading}>Last 14 Days</Text>
            <View style={styles.daysGrid}>
              {last14.map((day, i) => (
                <StreakDayDot key={day.iso} day={day} isToday={i === last14.length - 1} />
              ))}
            </View>
          </View>

          {/* Today's Lock Progress Bar */}
          <View style={styles.lockBox}>
            <View style={styles.lockTopRow}>
              <Text style={styles.lockTitle}>Today&apos;s Streak Lock</Text>
              <Text style={styles.lockPct}>{streak?.todayPct ?? 0}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(100, streak?.todayPct ?? 0)}%`,
                    backgroundColor:
                      streak?.status === 'protected_today' ? COLOR_GREEN : '#0A0A0A',
                  },
                ]}
              />
            </View>
            <Text style={styles.lockHint}>{todayLockHint}</Text>
          </View>

          {streak?.canFreezeYesterday ? (
            <Pressable
              onPress={handleUseStreakFreeze}
              disabled={freezing}
              style={({ pressed }) => [styles.shieldBtn, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="shield-checkmark-outline" size={16} color="#FFFFFF" />
              <Text style={styles.shieldBtnText}>
                {freezing ? 'Applying Shield…' : 'Protect Yesterday with Streak Shield'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* 3. USER INFORMATION SECTION */}
        <View style={[cardStyle, styles.sectionCard]}>
          <View style={styles.cardTitleRow}>
            <View>
              <Text style={styles.sectionEyebrow}>USER INFORMATION</Text>
              <Text style={styles.cardHeading}>Personal Details & Targets</Text>
            </View>
            <Pressable onPress={openEditModal} hitSlop={8}>
              <Text style={styles.editLink}>Edit Info</Text>
            </Pressable>
          </View>

          <View style={styles.infoGrid}>
            <InfoRow icon="person-outline" label="Name" value={user?.name || 'Not set'} />
            <InfoRow
              icon="calendar-outline"
              label="Age"
              value={user?.age != null ? `${user.age} yrs` : 'Not set'}
            />
            <InfoRow
              icon="resize-outline"
              label="Height"
              value={user?.heightCm != null ? `${user.heightCm} cm` : 'Not set'}
            />
            <InfoRow
              icon="barbell-outline"
              label="Weight"
              value={
                user?.weightKg != null
                  ? `${user.weightKg} kg${bmiValue ? ` · BMI ${bmiValue}` : ''}`
                  : 'Not set'
              }
            />
            <InfoRow
              icon="briefcase-outline"
              label="Occupation"
              value={formatOccupation(user?.occupation)}
            />
            <InfoRow
              icon="sunny-outline"
              label="Wake / Sleep"
              value={
                user?.wakeTime || user?.sleepTime
                  ? `${user?.wakeTime || '—'} → ${user?.sleepTime || '—'}`
                  : 'Not set'
              }
            />
            <InfoRow
              icon="water-outline"
              label="Hydration Goal"
              value={`${healthProfile?.targetWaterLiters ?? 2.5} L / day`}
            />
            <InfoRow
              icon="moon-outline"
              label="Sleep Goal"
              value={`${healthProfile?.targetSleepHours ?? 8} hrs / night`}
              isLast={!user?.dailyRoutine}
            />
            {user?.dailyRoutine ? (
              <InfoRow
                icon="list-outline"
                label="Daily Routine"
                value={user.dailyRoutine}
                isLast
              />
            ) : null}
          </View>
        </View>

        {/* 4. NAVIGATION SECTION */}
        <View style={[cardStyle, styles.sectionCard]}>
          <View style={styles.cardTitleRow}>
            <View>
              <Text style={styles.sectionEyebrow}>NAVIGATION</Text>
              <Text style={styles.cardHeading}>App Sections & Account</Text>
            </View>
          </View>

          <View style={styles.navList}>
            <NavItem
              icon="grid-outline"
              title="Today Timeline"
              subtitle="Daily tasks, habits & progress stream"
              onPress={() => {
                triggerHaptic();
                router.push('/(tabs)');
              }}
            />
            <NavItem
              icon="flash-outline"
              title="Arise Vitality"
              subtitle="Workouts, nutrition intake & sleep recovery"
              onPress={() => {
                triggerHaptic();
                router.push('/(tabs)/arise');
              }}
            />
            <NavItem
              icon="stats-chart-outline"
              title="Progress Reports"
              subtitle="Weekly completion trends & learning roadmaps"
              onPress={() => {
                triggerHaptic();
                router.push('/(tabs)/reports');
              }}
            />
            <NavItem
              icon="chatbubble-outline"
              title="SHAPER AI Assistant"
              subtitle="Schedule planning, rescheduling & daily review"
              onPress={() => {
                triggerHaptic();
                router.push('/(tabs)/assistant');
              }}
            />
            <NavItem
              icon="sparkles-outline"
              title="Update Profile with AI"
              subtitle="Refresh routine, goals & schedule via chat"
              onPress={handleAiOnboarding}
            />
            <NavItem
              icon="settings-outline"
              title="Settings & Data Backup"
              subtitle="Server connection, notifications & JSON export"
              onPress={() => {
                triggerHaptic();
                router.push('/settings');
              }}
              isLast
            />
          </View>
        </View>
      </ScrollView>

      {/* EDIT USER INFORMATION MODAL */}
      <Modal
        visible={editVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditVisible(false)}
      >
        <SafeAreaView style={styles.modalSafe} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setEditVisible(false)} hitSlop={8}>
                <Text style={styles.modalCancel}>Cancel</Text>
              </Pressable>
              <Text style={styles.modalTitle}>Edit User Info</Text>
              <Pressable onPress={handleSaveEdit} disabled={savingEdit} hitSlop={8}>
                <Text style={styles.modalSave}>{savingEdit ? 'Saving…' : 'Save'}</Text>
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll}>
              <FieldLabel label="Name" />
              <TextInput
                value={nameInput}
                onChangeText={setNameInput}
                placeholder="Your name"
                style={styles.input}
              />

              <FieldLabel label="Occupation" />
              <View style={styles.occRow}>
                {OCCUPATIONS.map((o) => {
                  const active = occInput === o.key;
                  return (
                    <Pressable
                      key={o.key}
                      onPress={() => setOccInput(o.key)}
                      style={[styles.occChip, active && styles.occChipActive]}
                    >
                      <Text style={[styles.occChipText, active && styles.occChipTextActive]}>
                        {o.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FieldLabel label="Age" />
                  <TextInput
                    value={ageInput}
                    onChangeText={setAgeInput}
                    placeholder="25"
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FieldLabel label="Height (cm)" />
                  <TextInput
                    value={heightInput}
                    onChangeText={setHeightInput}
                    placeholder="175"
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FieldLabel label="Weight (kg)" />
                  <TextInput
                    value={weightInput}
                    onChangeText={setWeightInput}
                    placeholder="70"
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FieldLabel label="Wake Time (24h)" />
                  <TextInput
                    value={wakeInput}
                    onChangeText={setWakeInput}
                    placeholder="07:00"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FieldLabel label="Sleep Time (24h)" />
                  <TextInput
                    value={sleepInput}
                    onChangeText={setSleepInput}
                    placeholder="22:30"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FieldLabel label="Water Goal (L/day)" />
                  <TextInput
                    value={waterTargetInput}
                    onChangeText={setWaterTargetInput}
                    placeholder="2.5"
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FieldLabel label="Sleep Goal (hrs)" />
                  <TextInput
                    value={sleepTargetInput}
                    onChangeText={setSleepTargetInput}
                    placeholder="8"
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>
              </View>

              <FieldLabel label="Daily Routine Summary" />
              <TextInput
                value={routineInput}
                onChangeText={setRoutineInput}
                placeholder="Morning workout, study/work hours, evening wind-down..."
                multiline
                style={[styles.input, { minHeight: 84, textAlignVertical: 'top' }]}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function StreakDayDot({ day, isToday }: { day: StreakDayEntry; isToday: boolean }) {
  let bg = '#F3F4F6';
  let border = '#D1D5DB';
  let icon: keyof typeof Ionicons.glyphMap | null = null;
  let iconColor = '#FFFFFF';

  if (day.status === 'completed') {
    bg = COLOR_GREEN;
    border = COLOR_GREEN;
    icon = 'checkmark';
  } else if (day.status === 'frozen') {
    bg = '#0A0A0A';
    border = '#0A0A0A';
    icon = 'shield-checkmark';
  } else if (day.status === 'missed') {
    bg = '#FEE2E2';
    border = COLOR_RED;
    icon = 'close';
    iconColor = COLOR_RED;
  } else if (day.status === 'partial') {
    bg = '#FEF3C7';
    border = COLOR_AMBER;
  } else if (isToday) {
    bg = '#FFFFFF';
    border = '#0A0A0A';
  }

  return (
    <View style={styles.dayCell}>
      <Text style={[styles.dayCellWeekday, isToday && styles.dayCellWeekdayToday]}>
        {day.shortDay.slice(0, 1)}
      </Text>
      <View style={[styles.dayDot, { backgroundColor: bg, borderColor: border }]}>
        {icon ? (
          <Ionicons name={icon} size={11} color={iconColor} />
        ) : (
          <Text style={[styles.dayNumInside, isToday && { color: '#0A0A0A' }]}>
            {day.dayNum}
          </Text>
        )}
      </View>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  isLast,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !isLast && styles.rowBorder]}>
      <View style={styles.infoLabelWrap}>
        <Ionicons name={icon} size={16} color={colors.textSecondary} />
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function NavItem({
  icon,
  title,
  subtitle,
  onPress,
  isLast,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  isLast?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.navItem,
        !isLast && styles.rowBorder,
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={styles.navIconBox}>
        <Ionicons name={icon} size={17} color="#0A0A0A" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.navTitle}>{title}</Text>
        <Text style={styles.navSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
    </Pressable>
  );
}

function FieldLabel({ label }: { label: string }) {
  return <Text style={styles.fieldLabel}>{label}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 32,
    gap: spacing.lg,
  },

  // 1. User Hero Card
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarBadge: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetters: {
    fontFamily: fonts.headingBold,
    fontSize: 20,
    color: '#FFFFFF',
  },
  heroInfo: {
    flex: 1,
    gap: 2,
  },
  heroName: {
    fontFamily: fonts.headingBold,
    fontSize: 18,
    color: '#0A0A0A',
  },
  heroSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  heroChipsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  heroChipText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    color: '#0A0A0A',
  },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0A0A0A',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  editPillText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12,
    color: '#FFFFFF',
  },

  // 2. Shared Section Card Styles
  sectionCard: {
    gap: spacing.md,
  },
  sectionEyebrow: {
    ...typography.micro,
    color: colors.textSecondary,
    letterSpacing: 0.8,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeading: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: '#0A0A0A',
    marginTop: 2,
  },
  editLink: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 13,
    color: '#0A0A0A',
  },

  // Streak Maintenance Card
  streakHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  streakLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  streakFlameBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakFlameBoxActive: {
    backgroundColor: '#0A0A0A',
  },
  streakCountTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 22,
    color: '#0A0A0A',
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11.5,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  kpiTile: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
  },
  kpiVal: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: '#0A0A0A',
  },
  kpiLbl: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  historyWrap: {
    gap: 8,
  },
  subHeading: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  dayCell: {
    width: '13.5%',
    alignItems: 'center',
    gap: 4,
  },
  dayCellWeekday: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.textTertiary,
  },
  dayCellWeekdayToday: {
    fontFamily: fonts.headingBold,
    color: '#0A0A0A',
  },
  dayDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumInside: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 10,
    color: colors.textSecondary,
  },
  lockBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: spacing.md,
    gap: 6,
  },
  lockTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lockTitle: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 13,
    color: '#0A0A0A',
  },
  lockPct: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: '#0A0A0A',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  lockHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  shieldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0A0A0A',
    borderRadius: radius.md,
    paddingVertical: 11,
  },
  shieldBtnText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },

  // 3. User Info List
  infoGrid: {
    gap: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  infoValue: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.cardSemiBold,
    fontSize: 13.5,
    color: '#0A0A0A',
  },

  // 4. Navigation Section List
  navList: {
    gap: 2,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 11,
  },
  navIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 14,
    color: '#0A0A0A',
  },
  navSubtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },

  // Edit Profile Modal
  modalSafe: { flex: 1, backgroundColor: '#FFFFFF' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: '#0A0A0A',
  },
  modalCancel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    color: colors.textSecondary,
  },
  modalSave: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 15,
    color: '#0A0A0A',
  },
  modalScroll: {
    padding: spacing.xl,
    gap: spacing.sm + 2,
    paddingBottom: 40,
  },
  fieldLabel: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 6,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontFamily: fonts.bodyRegular,
    fontSize: 14.5,
    color: '#0A0A0A',
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  occRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  occChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  occChipActive: {
    backgroundColor: '#0A0A0A',
    borderColor: '#0A0A0A',
  },
  occChipText: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  occChipTextActive: {
    color: '#FFFFFF',
  },
});
