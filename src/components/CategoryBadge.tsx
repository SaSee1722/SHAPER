import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CATEGORIES, radius } from '@/constants/theme';
import type { Category } from '@/types';

export function CategoryBadge({ category, compact = false }: { category: Category; compact?: boolean }) {
  const meta = CATEGORIES[category] ?? CATEGORIES.goals;
  return (
    <View style={[styles.badge, { backgroundColor: meta.soft }]}>
      <Ionicons name={meta.icon as any} size={12} color={meta.color} />
      {!compact ? <Text style={[styles.label, { color: meta.color }]}>{meta.label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  label: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_600SemiBold', fontWeight: '600',
  },
});
