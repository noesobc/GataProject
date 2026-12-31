import { ListTree } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { colors, space, type } from '@/theme';

type TaskMetaProps = {
  dueLabel?: string;
  subtasksLabel?: string;
};

// Due date and completed subtasks, shared by TaskRow and TaskCard.
export function TaskMeta({ dueLabel, subtasksLabel }: TaskMetaProps) {
  if (!dueLabel && !subtasksLabel) return null;

  return (
    <View style={styles.row}>
      {dueLabel ? <Text style={styles.text}>{dueLabel}</Text> : null}
      {subtasksLabel ? (
        <View style={styles.subtasks}>
          <ListTree size={16} strokeWidth={2} color={colors.muted} />
          <Text style={styles.text}>{subtasksLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  subtasks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  text: {
    ...type.meta,
    color: colors.muted,
  },
});
