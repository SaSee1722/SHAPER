import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PRIORITY_META, colors, radius, spacing, typography } from '@/constants/theme';
import type { Task, TaskStatus } from '@/types';
import { formatDuration, formatTime } from '@/utils/date';
import { CategoryBadge } from './CategoryBadge';

interface TaskCardProps {
  task: Task;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onPress?: (task: Task) => void;
  onAskReschedule?: (task: Task) => void;
}

export function TaskCard({ task, onStatusChange, onPress, onAskReschedule }: TaskCardProps) {
  const isDone = task.status === 'completed';
  const isMissed = task.status === 'missed';
  const isDeferred = task.status === 'skipped' || task.status === 'postponed';
  const prio = PRIORITY_META[task.priority] ?? PRIORITY_META.medium;

  return (
    <Pressable
      onPress={() => onPress?.(task)}
      style={({ pressed }) => [
        styles.card,
        isDone && styles.cardDone,
        isMissed && styles.cardMissed,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <Pressable
          onPress={() => onStatusChange(task.id, isDone ? 'pending' : 'completed')}
          style={[
            styles.check,
            isDone && styles.checkDone,
            isMissed && styles.checkMissed,
          ]}
          hitSlop={10}
          accessibilityLabel={isDone ? 'Mark pending' : 'Mark completed'}
        >
          {isDone ? (
            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
          ) : isMissed ? (
            <Ionicons name="alert" size={13} color={colors.danger} />
          ) : null}
        </Pressable>

        <View style={styles.main}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, (isDone || isDeferred) && styles.titleMuted]} numberOfLines={2}>
              {task.title}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <CategoryBadge category={task.category} />
            <Text style={styles.metaText}>
              {formatTime(task.startTime)} · {formatDuration(task.durationMin)}
            </Text>
            <View style={styles.prioWrap}>
              <View style={[styles.prioDot, { backgroundColor: prio.color }]} />
              <Text style={[styles.prioText, { color: prio.color }]}>{prio.label}</Text>
            </View>
          </View>

          {task.notes ? (
            <Text style={styles.notes} numberOfLines={2}>
              {task.notes}
            </Text>
          ) : null}
        </View>
      </View>

      {task.status === 'pending' ? (
        <View style={styles.actionsRow}>
          <ActionChip label="Complete" icon="checkmark-circle-outline" onPress={() => onStatusChange(task.id, 'completed')} accent />
          <ActionChip label="Postpone" icon="time-outline" onPress={() => onStatusChange(task.id, 'postponed')} />
          <ActionChip label="Skip" icon="remove-circle-outline" onPress={() => onStatusChange(task.id, 'skipped')} />
        </View>
      ) : isMissed || task.status === 'postponed' ? (
        <View style={styles.actionsRow}>
          <Text style={[styles.statusTag, isMissed ? styles.statusMissed : styles.statusDeferred]}>
            {isMissed ? 'Missed' : 'Postponed'}
          </Text>
          {onAskReschedule ? (
            <ActionChip label="Reschedule with AI" icon="sparkles-outline" onPress={() => onAskReschedule(task)} accent />
          ) : null}
          <ActionChip label="Done now" icon="checkmark-outline" onPress={() => onStatusChange(task.id, 'completed')} />
        </View>
      ) : task.status === 'skipped' ? (
        <View style={styles.actionsRow}>
          <Text style={[styles.statusTag, styles.statusDeferred]}>Skipped</Text>
          <ActionChip label="Reopen" icon="refresh-outline" onPress={() => onStatusChange(task.id, 'pending')} />
        </View>
      ) : null}
    </Pressable>
  );
}

function ActionChip({
  label,
  icon,
  onPress,
  accent,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  accent?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, accent && styles.chipAccent, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={13} color={accent ? colors.accent : colors.textSecondary} />
      <Text style={[styles.chipText, accent && styles.chipTextAccent]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    marginBottom: spacing.sm + 2,
  },
  cardDone: {
    opacity: 0.72,
    backgroundColor: '#F7F7F7',
  },
  cardMissed: {
    borderColor: '#0A0A0A',
    backgroundColor: '#FFFFFF',
  },
  pressed: { opacity: 0.75 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkMissed: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  main: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: {
    ...typography.heading,
    fontSize: 15,
    color: colors.text,
    flex: 1,
  },
  titleMuted: {
    textDecorationLine: 'line-through',
    color: colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 6,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  prioWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  prioDot: { width: 6, height: 6, borderRadius: 3 },
  prioText: { fontSize: 11, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600' },
  notes: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  chipAccent: {
    backgroundColor: colors.accentSoft,
  },
  chipText: { fontSize: 12, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500', color: colors.textSecondary },
  chipTextAccent: { color: colors.accent, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600' },
  statusTag: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  statusMissed: { backgroundColor: colors.dangerSoft, color: colors.danger },
  statusDeferred: { backgroundColor: colors.warningSoft, color: colors.warning },
});
