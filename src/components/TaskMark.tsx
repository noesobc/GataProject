import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { nextStatus, type TaskStatus } from '@/features/tasks/status';
import { strings } from '@/strings';
import { colors, radius } from '@/theme';

type TaskMarkProps = {
  status: TaskStatus;
  onPress?: () => void;
  // Drawn in ink, for a light color such as the column headers of the board.
  onColor?: boolean;
};

export function TaskMark({ status, onPress, onColor = false }: TaskMarkProps) {
  const marks = onColor ? onColorMarks : markStyles;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.taskStatus[status]}
      // Says what the tap will do: "Atinge pentru a trece la „În lucru”".
      accessibilityHint={onPress ? strings.tasks.changeStatusTo(strings.taskStatus[nextStatus(status)]) : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={styles.target}
    >
      <View style={[styles.mark, marks[status]]}>
        {status === 'done' ? <Check size={16} strokeWidth={3} color={onColor ? colors.white : colors.ink} /> : null}
      </View>
    </Pressable>
  );
}

const markStyles = StyleSheet.create({
  todo: { borderWidth: 2, borderColor: colors.text },
  doing: { backgroundColor: colors.doing },
  done: { backgroundColor: colors.text },
});

// On a light color the shapes stay the same, in ink: an empty square, a doing square
// with an ink border and a filled ink square with a white check.
const onColorMarks = StyleSheet.create({
  todo: { borderWidth: 2, borderColor: colors.ink },
  doing: { backgroundColor: colors.doing, borderWidth: 2, borderColor: colors.ink },
  done: { backgroundColor: colors.ink },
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
