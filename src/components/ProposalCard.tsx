import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';
import type { Proposal } from '@/types';

interface ProposalCardProps {
  proposal: Proposal;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string) => Promise<void>;
}

export function ProposalCard({ proposal, onApprove, onReject }: ProposalCardProps) {
  const [busy, setBusy] = useState(false);

  const handle = async (action: 'approve' | 'reject') => {
    setBusy(true);
    try {
      if (action === 'approve') await onApprove(proposal.id);
      else await onReject(proposal.id);
    } finally {
      setBusy(false);
    }
  };

  const resolved = proposal.status !== 'pending';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="git-compare-outline" size={16} color={colors.accent} />
        <Text style={styles.title}>{proposal.title}</Text>
      </View>
      <Text style={styles.reason}>{proposal.reason}</Text>

      {proposal.diff.length > 0 ? (
        <View style={styles.diffList}>
          {proposal.diff.map((d, idx) => (
            <View key={idx} style={styles.diffRow}>
              <Text style={styles.diffLabel}>{d.label}</Text>
              {d.before ? <Text style={styles.diffBefore}>Before: {d.before}</Text> : null}
              <Text style={styles.diffAfter}>After: {d.after}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {resolved ? (
        <View style={styles.resolvedRow}>
          <Ionicons
            name={proposal.status === 'approved' ? 'checkmark-circle' : 'close-circle'}
            size={15}
            color={proposal.status === 'approved' ? colors.success : colors.textSecondary}
          />
          <Text style={styles.resolvedText}>
            {proposal.status === 'approved' ? 'Approved and applied' : 'Declined'}
          </Text>
        </View>
      ) : (
        <View style={styles.btnRow}>
          <Pressable
            onPress={() => handle('reject')}
            disabled={busy}
            style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && styles.pressed]}
          >
            <Text style={styles.btnGhostText}>Decline</Text>
          </Pressable>
          <Pressable
            onPress={() => handle('approve')}
            disabled={busy}
            style={({ pressed }) => [styles.btn, styles.btnPrimary, pressed && styles.pressed]}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.btnPrimaryText}>Approve & Apply</Text>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.text,
    padding: spacing.md + 2,
    marginVertical: spacing.xs,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  title: { ...typography.heading, fontSize: 14, color: colors.text, flex: 1 },
  reason: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.sm },
  diffList: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  diffRow: { gap: 1 },
  diffLabel: { fontSize: 12, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.text },
  diffBefore: { fontSize: 12, color: colors.textSecondary },
  diffAfter: { fontSize: 12, color: colors.accent, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '500' },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  btn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGhost: { backgroundColor: colors.surfaceMuted },
  btnPrimary: { backgroundColor: colors.accent },
  btnGhostText: { fontSize: 13, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.text },
  btnPrimaryText: { fontSize: 13, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: '#FFFFFF' },
  pressed: { opacity: 0.75 },
  resolvedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  resolvedText: { fontSize: 12, fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600', color: colors.textSecondary },
});
