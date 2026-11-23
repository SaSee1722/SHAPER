import type { Category, Priority } from '@/types';

export const colors = {
  background: '#F6F5F2',
  surface: '#FFFFFF',
  surfaceMuted: '#F0EFEB',
  border: '#E6E4DF',
  text: '#1C1C1E',
  textSecondary: '#6B6B70',
  textTertiary: '#9A9AA0',
  accent: '#3D5AFE',
  accentSoft: '#E8ECFF',
  success: '#2E9E6A',
  successSoft: '#E3F4EB',
  warning: '#C98A1B',
  warningSoft: '#FBF1DC',
  danger: '#D2483E',
  dangerSoft: '#FBE7E5',
  userBubble: '#1C1C1E',
  assistantBubble: '#FFFFFF',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

export const typography = {
  display: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 20, fontWeight: '600' as const, letterSpacing: -0.3 },
  heading: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 21 },
  caption: { fontSize: 13, fontWeight: '400' as const },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.4 },
};

export interface CategoryMeta {
  key: Category;
  label: string;
  icon: string; // Ionicons name
  color: string;
  soft: string;
}

export const CATEGORIES: Record<Category, CategoryMeta> = {
  health: { key: 'health', label: 'Health', icon: 'heart-outline', color: '#2E9E6A', soft: '#E3F4EB' },
  education: { key: 'education', label: 'Education', icon: 'book-outline', color: '#3D5AFE', soft: '#E8ECFF' },
  work: { key: 'work', label: 'Work', icon: 'briefcase-outline', color: '#7A5AF8', soft: '#EFEAFE' },
  habits: { key: 'habits', label: 'Personal Habits', icon: 'repeat-outline', color: '#C98A1B', soft: '#FBF1DC' },
  goals: { key: 'goals', label: 'Personal Goals', icon: 'flag-outline', color: '#D2483E', soft: '#FBE7E5' },
};

export const CATEGORY_ORDER: Category[] = ['health', 'education', 'work', 'habits', 'goals'];

export const PRIORITY_META: Record<Priority, { label: string; color: string; weight: number }> = {
  low: { label: 'Low', color: '#9A9AA0', weight: 1 },
  medium: { label: 'Medium', color: '#3D5AFE', weight: 2 },
  high: { label: 'High', color: '#C98A1B', weight: 3 },
  critical: { label: 'Critical', color: '#D2483E', weight: 4 },
};

export const cardStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  borderWidth: 1,
  borderColor: colors.border,
  padding: spacing.lg,
};
