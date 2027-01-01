import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { TaskMark } from '@/components/TaskMark';
import { TaskMeta } from '@/components/TaskMeta';
import type { TaskStatus } from '@/features/tasks/status';
import { colors, radius, space, type } from '@/theme';

type TaskRowProps = {
  title: string;
  status: TaskStatus;
  onPress: () => void;
  // Without it the mark only shows the state.
  onStatusPress?: () => void;
  dueLabel?: string;
  subtasksLabel?: string;
  assignee?: { name: string; color: string };
};

// The mark and the rest of the row are siblings, not nested, so tapping the mark
// changes the state without also opening the task.
export function TaskRow({ title, status, onPress, onStatusPress, dueLabel, subtasksLabel, assignee }: TaskRowProps) {
  return (
    <View style={styles.row}>
      <TaskMark status={status} onPress={onStatusPress} />
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
      >
        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <TaskMeta dueLabel={dueLabel} subtasksLabel={subtasksLabel} />
        </View>
        {assignee ? <Avatar name={assignee.name} color={assignee.color} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.row,
    paddingLeft: space.sm,
  },
  open: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.md,
    paddingLeft: space.sm,
    paddingRight: space.lg,
  },
  body: {
    flex: 1,
    gap: space.xs,
  },
  title: {
    ...type.item,
    color: colors.text,
  },
  pressed: {
    opacity: 0.8,
  },
});
