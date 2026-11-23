import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/constants/theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  onLeftPress?: () => void;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightPress?: () => void;
  rightBadge?: boolean;
  secondaryRightIcon?: keyof typeof Ionicons.glyphMap;
  onSecondaryRightPress?: () => void;
}

export function ScreenHeader({
  title,
  subtitle,
  leftIcon,
  onLeftPress,
  rightIcon,
  onRightPress,
  rightBadge,
  secondaryRightIcon,
  onSecondaryRightPress,
}: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      {leftIcon && onLeftPress ? (
        <Pressable
          onPress={onLeftPress}
          style={({ pressed }) => [styles.iconBtn, styles.leftBtn, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Ionicons name={leftIcon} size={20} color={colors.text} />
        </Pressable>
      ) : null}
      <View style={styles.textWrap}>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      <View style={styles.actions}>
        {secondaryRightIcon && onSecondaryRightPress ? (
          <Pressable
            onPress={onSecondaryRightPress}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Ionicons name={secondaryRightIcon} size={20} color={colors.text} />
          </Pressable>
        ) : null}
        {rightIcon && onRightPress ? (
          <Pressable
            onPress={onRightPress}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Ionicons name={rightIcon} size={20} color={colors.text} />
            {rightBadge ? <View style={styles.dot} /> : null}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  textWrap: { flex: 1, paddingRight: spacing.md },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  title: {
    ...typography.display,
    color: colors.text,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  leftBtn: { marginRight: spacing.md },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  dot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
});
