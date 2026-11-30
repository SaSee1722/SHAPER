import type { Category, Priority } from '@/types';

/**
 * Typography font families:
 * - Space Grotesk Bold: Branding & Headings
 * - Space Grotesk SemiBold: Cards & Buttons
 * - Inter Regular: Descriptions & Body Text
 */
export const fonts = {
  headingBold: 'SpaceGrotesk_700Bold',
  cardSemiBold: 'SpaceGrotesk_600SemiBold',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
} as const;

/**
 * Strict Light-Theme Monochrome (Black & White) palette.
 */
export const colors = {
  background: '#FAFAFA',
  surface: '#FFFFFF',
  surfaceMuted: '#F2F2F2',
  border: '#E5E5E5',
  borderStrong: '#0A0A0A',
  text: '#0A0A0A',
  textSecondary: '#525252',
  textTertiary: '#8E8E8E',
  accent: '#0A0A0A',
  accentSoft: '#EFEFEF',
  success: '#0A0A0A',
  successSoft: '#EFEFEF',
  warning: '#333333',
  warningSoft: '#F2F2F2',
  danger: '#0A0A0A',
  dangerSoft: '#EDEDED',
  userBubble: '#0A0A0A',
  assistantBubble: '#FFFFFF',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

export const typography = {
  display: {
    fontFamily: fonts.headingBold,
    fontSize: 28,
    letterSpacing: -0.7,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 20,
    letterSpacing: -0.4,
  },
  heading: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  button: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    lineHeight: 18,
  },
  micro: {
    fontFamily: fonts.cardSemiBold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
};

export interface CategoryMeta {
  key: Category;
  label: string;
  icon: string;
  color: string;
  soft: string;
}

export const CATEGORIES: Record<Category, CategoryMeta> = {
  health: { key: 'health', label: 'Health', icon: 'heart-outline', color: '#0A0A0A', soft: '#F0F0F0' },
  education: { key: 'education', label: 'Education', icon: 'book-outline', color: '#1F1F1F', soft: '#F0F0F0' },
  work: { key: 'work', label: 'Work', icon: 'briefcase-outline', color: '#2E2E2E', soft: '#F0F0F0' },
  habits: { key: 'habits', label: 'Habits', icon: 'repeat-outline', color: '#3D3D3D', soft: '#F0F0F0' },
  goals: { key: 'goals', label: 'Goals', icon: 'flag-outline', color: '#4D4D4D', soft: '#F0F0F0' },
};

export const CATEGORY_ORDER: Category[] = ['health', 'education', 'work', 'habits', 'goals'];

export const PRIORITY_META: Record<Priority, { label: string; color: string; weight: number }> = {
  low: { label: 'Low', color: '#8E8E8E', weight: 1 },
  medium: { label: 'Medium', color: '#525252', weight: 2 },
  high: { label: 'High', color: '#262626', weight: 3 },
  critical: { label: 'High Priority', color: '#0A0A0A', weight: 4 },
};

export const cardStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  borderWidth: 1,
  borderColor: colors.border,
  padding: spacing.lg,
};
