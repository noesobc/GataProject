import { colors, projectColors } from '@/theme';

const palette = [projectColors.peach, projectColors.mint, colors.doing, projectColors.sky, projectColors.lilac, projectColors.lemon];

// Always the same color for the same user, on every phone.
export function avatarColor(userId: string): string {
  let hash = 0;
  for (const char of userId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length];
}
