import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import type { TaskStatus } from '@/features/tasks/status';
import { strings } from '@/strings';
import { colors, radius } from '@/theme';

type TaskMarkProps = {
  status: TaskStatus;
  onPress?: () => void;
};

export function TaskMark({ status, onPress }: TaskMarkProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.taskStatus[status]}
      accessibilityHint={onPress ? strings.tasks.changeStatus : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={styles.target}
    >
      <View style={[styles.mark, markStyles[status]]}>
        {status === 'done' ? <Check size={16} strokeWidth={3} color={colors.ink} /> : null}
      </View>
    </Pressable>
  );
}

const markStyles = StyleSheet.create({
  todo: { borderWidth: 2, borderColor: colors.text },
  doing: { backgroundColor: colors.doing },
  done: { backgroundColor: colors.text },
});

const styles = StyleSheet.create({
  target: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    width: 26,
    height: 26,
    borderRadius: radius.check,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
