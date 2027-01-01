import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

type ProgressPillsProps = {
  done: number;
  doing: number;
  todo: number;
  size?: 'list' | 'dashboard';
};

const MAX_PILLS = 20;
const heights = { list: 28, dashboard: 44 } as const;

// Always drawn on a light color, so every mark is ink.
export function ProgressPills({ done, doing, todo, size = 'list' }: ProgressPillsProps) {
  const total = done + doing + todo;
  const height = heights[size];
  const accessibility = {
    accessibilityRole: 'progressbar',
    accessibilityValue: { min: 0, max: total, now: done },
  } as const;

  if (total === 0 || total > MAX_PILLS) {
    return (
      <View {...accessibility} style={[styles.bar, { height }]}>
        {done > 0 ? <View style={[styles.part, styles.done, { flex: done }]} /> : null}
        {doing > 0 ? (
          <View style={[styles.part, styles.doingPart, todo > 0 && styles.doingDivider, { flex: doing }]} />
        ) : null}
        {todo > 0 ? <View style={{ flex: todo }} /> : null}
      </View>
    );
  }

  const pills = [
    ...Array.from({ length: done }, () => styles.done),
    ...Array.from({ length: doing }, () => styles.doing),
    ...Array.from({ length: todo }, () => styles.todo),
  ];

  return (
    <View {...accessibility} style={styles.row}>
      {pills.map((pillStyle, index) => (
        <View key={index} style={[styles.pill, { height }, pillStyle]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 5,
  },
  pill: {
    flex: 1,
    borderRadius: radius.pill,
  },
  done: {
    backgroundColor: colors.ink,
  },
  doing: {
    backgroundColor: colors.doing,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  todo: {
    borderWidth: 2,
    borderColor: colors.ink,
  },
  bar: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.ink,
    overflow: 'hidden',
  },
  part: {
    height: '100%',
  },
  doingPart: {
    backgroundColor: colors.doing,
  },
  doingDivider: {
    borderRightWidth: 2,
    borderColor: colors.ink,
  },
});
