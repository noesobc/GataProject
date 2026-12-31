import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { TaskMeta } from '@/components/TaskMeta';
import { colors, radius, space, type } from '@/theme';

type TaskCardProps = {
  title: string;
  onPress: () => void;
  dueLabel?: string;
  subtasksLabel?: string;
  assignee?: { name: string; color: string };
};

export function TaskCard({ title, onPress, dueLabel, subtasksLabel, assignee }: TaskCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Text style={styles.title} numberOfLines={3}>
        {title}
      </Text>
      <View style={styles.footer}>
        <TaskMeta dueLabel={dueLabel} subtasksLabel={subtasksLabel} />
        <View style={styles.spacer} />
        {assignee ? <Avatar name={assignee.name} color={assignee.color} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.raised,
    borderRadius: radius.row,
    padding: space.lg,
    gap: space.md,
  },
  title: {
    ...type.item,
    color: colors.text,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
  },
  spacer: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
});
