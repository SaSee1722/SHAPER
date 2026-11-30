import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CATEGORIES, CATEGORY_ORDER, PRIORITY_META, colors, radius, spacing, typography } from '@/constants/theme';
import type { Category, NewTaskInput, Priority, Task } from '@/types';
import { normalizeTime, today } from '@/utils/date';

interface TaskEditorModalProps {
  visible: boolean;
  initialTask?: Task | null;
  defaultDate?: string;
  onClose: () => void;
  onSave: (data: NewTaskInput, existingId?: string) => Promise<void>;
}

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'critical'];

export function TaskEditorModal({
  visible,
  initialTask,
  defaultDate,
  onClose,
  onSave,
}: TaskEditorModalProps) {
  const formKey = visible ? `${initialTask?.id ?? 'new'}-${defaultDate ?? ''}` : 'closed';

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {visible ? (
        <TaskEditorForm
          key={formKey}
          initialTask={initialTask}
          defaultDate={defaultDate}
          onClose={onClose}
          onSave={onSave}
        />
      ) : null}
    </Modal>
  );
}

function TaskEditorForm({
  initialTask,
  defaultDate,
  onClose,
  onSave,
}: Omit<TaskEditorModalProps, 'visible'>) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [category, setCategory] = useState<Category>(initialTask?.category ?? 'goals');
  const [date] = useState(initialTask?.date ?? defaultDate ?? today());
  const [timeText, setTimeText] = useState(initialTask?.startTime ?? '');
  const [durationText, setDurationText] = useState(String(initialTask?.durationMin ?? 30));
  const [priority, setPriority] = useState<Priority>(initialTask?.priority ?? 'medium');
  const [notes, setNotes] = useState(initialTask?.notes ?? '');
  const [isImportant, setIsImportant] = useState(initialTask?.isImportant ?? false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const startTime = timeText.trim() ? normalizeTime(timeText) : null;
      await onSave(
        {
          title: title.trim(),
          category,
          date: date.trim() || today(),
          startTime,
          durationMin: Math.max(5, Number(durationText) || 30),
          priority,
          notes: notes.trim() || null,
          isImportant,
        },
        initialTask?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onClose} hitSlop={8}>
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{initialTask ? 'Edit Activity' : 'New Activity'}</Text>
        <Pressable onPress={handleSave} disabled={!title.trim() || saving} hitSlop={8}>
          <Text style={[styles.save, (!title.trim() || saving) && styles.saveDisabled]}>
            {saving ? 'Saving' : 'Save'}
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Activity name</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Python Functions Practice"
          placeholderTextColor={colors.textTertiary}
          style={styles.input}
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.wrapRow}>
          {CATEGORY_ORDER.map((cat) => {
            const meta = CATEGORIES[cat];
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.pill, active && { backgroundColor: meta.soft, borderColor: meta.color }]}
              >
                <Ionicons name={meta.icon as any} size={14} color={active ? meta.color : colors.textSecondary} />
                <Text style={[styles.pillText, active && { color: meta.color, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600' }]}>{meta.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Time (optional)</Text>
            <TextInput
              value={timeText}
              onChangeText={setTimeText}
              placeholder="e.g. 18:30 or 6:30pm"
              placeholderTextColor={colors.textTertiary}
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Duration (min)</Text>
            <TextInput
              value={durationText}
              onChangeText={setDurationText}
              keyboardType="numeric"
              placeholder="30"
              placeholderTextColor={colors.textTertiary}
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.label}>Priority</Text>
        <View style={styles.wrapRow}>
          {PRIORITIES.map((p) => {
            const active = priority === p;
            return (
              <Pressable
                key={p}
                onPress={() => setPriority(p)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{PRIORITY_META[p].label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchTitle}>Important commitment</Text>
            <Text style={styles.switchSub}>AI will ask for approval before rescheduling this activity</Text>
          </View>
          <Switch value={isImportant} onValueChange={setIsImportant} trackColor={{ true: colors.accent }} />
        </View>

        <Text style={styles.label}>Notes (optional)</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Context, objectives, or reminders..."
          placeholderTextColor={colors.textTertiary}
          style={[styles.input, styles.multiline]}
          multiline
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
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
  headerTitle: { ...typography.heading, color: colors.text },
  cancel: { ...typography.body, color: colors.textSecondary },
  save: { ...typography.heading, color: colors.accent },
  saveDisabled: { color: colors.textTertiary },
  body: { padding: spacing.xl, gap: spacing.md },
  label: { ...typography.caption, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.textSecondary, marginBottom: 4 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.text,
  },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  pillText: { fontSize: 13, color: colors.textSecondary },
  pillTextActive: { color: colors.accent, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600' },
  twoCol: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  switchTitle: { fontSize: 14, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.text },
  switchSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
