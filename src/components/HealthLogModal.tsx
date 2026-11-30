import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';
import type { HealthLogType } from '@/types';

interface HealthLogModalProps {
  visible: boolean;
  onClose: () => void;
  onLog: (type: HealthLogType, primary: string, secondary?: string) => Promise<void>;
}

const LOG_TYPES: { key: HealthLogType; label: string; primaryLabel: string; placeholder: string; secondaryLabel?: string; secondaryPlaceholder?: string }[] = [
  { key: 'water', label: 'Water', primaryLabel: 'Liters', placeholder: '0.5' },
  { key: 'sleep', label: 'Sleep', primaryLabel: 'Hours slept', placeholder: '7.5' },
  {
    key: 'exercise',
    label: 'Exercise',
    primaryLabel: 'Duration (minutes)',
    placeholder: '35',
    secondaryLabel: 'Activity type',
    secondaryPlaceholder: 'Brisk walk, strength training, yoga...',
  },
  { key: 'meal', label: 'Meal', primaryLabel: 'What did you eat?', placeholder: 'Oats with berries and yogurt' },
  { key: 'weight', label: 'Weight', primaryLabel: 'Weight (kg)', placeholder: '70' },
];

export function HealthLogModal({ visible, onClose, onLog }: HealthLogModalProps) {
  const [selected, setSelected] = useState<HealthLogType>('water');
  const [primary, setPrimary] = useState('0.5');
  const [secondary, setSecondary] = useState('');
  const [saving, setSaving] = useState(false);

  const meta = LOG_TYPES.find((t) => t.key === selected)!;

  const selectType = (t: HealthLogType) => {
    setSelected(t);
    setSecondary('');
    if (t === 'water') setPrimary('0.5');
    else if (t === 'sleep') setPrimary('7.5');
    else if (t === 'exercise') setPrimary('30');
    else setPrimary('');
  };

  const submit = async () => {
    if (!primary.trim()) return;
    setSaving(true);
    try {
      await onLog(selected, primary.trim(), secondary.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={8}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
          <Text style={styles.title}>Log Health</Text>
          <Pressable onPress={submit} disabled={!primary.trim() || saving} hitSlop={8}>
            <Text style={[styles.save, (!primary.trim() || saving) && styles.disabled]}>
              {saving ? 'Saving' : 'Save'}
            </Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.tabs}>
            {LOG_TYPES.map((t) => (
              <Pressable
                key={t.key}
                onPress={() => selectType(t.key)}
                style={[styles.tab, selected === t.key && styles.tabActive]}
              >
                <Text style={[styles.tabText, selected === t.key && styles.tabTextActive]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>{meta.primaryLabel}</Text>
          <TextInput
            value={primary}
            onChangeText={setPrimary}
            placeholder={meta.placeholder}
            placeholderTextColor={colors.textTertiary}
            keyboardType={selected === 'meal' ? 'default' : 'decimal-pad'}
            style={styles.input}
          />

          {meta.secondaryLabel ? (
            <>
              <Text style={styles.label}>{meta.secondaryLabel}</Text>
              <TextInput
                value={secondary}
                onChangeText={setSecondary}
                placeholder={meta.secondaryPlaceholder}
                placeholderTextColor={colors.textTertiary}
                style={styles.input}
              />
            </>
          ) : null}

          {selected === 'water' ? (
            <View style={styles.presets}>
              {['0.25', '0.5', '0.75', '1.0'].map((v) => (
                <Pressable key={v} onPress={() => setPrimary(v)} style={styles.preset}>
                  <Text style={styles.presetText}>+{v} L</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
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
  title: { ...typography.heading, color: colors.text },
  cancel: { ...typography.body, color: colors.textSecondary },
  save: { ...typography.heading, color: colors.accent },
  disabled: { color: colors.textTertiary },
  body: { padding: spacing.xl, gap: spacing.md },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  tabText: { fontSize: 13, color: colors.textSecondary },
  tabTextActive: { color: colors.accent, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600' },
  label: { ...typography.caption, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.textSecondary },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  presets: { flexDirection: 'row', gap: spacing.sm },
  preset: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetText: { fontSize: 13, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500', color: colors.text },
});
