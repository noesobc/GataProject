import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { strings } from '@/strings';
import { colors, radius, space, type } from '@/theme';

type ListStateProps =
  | { state: 'loading' }
  | {
      state: 'empty';
      title: string;
      message: string;
      actionLabel: string;
      onAction: () => void;
      actionIcon?: LucideIcon;
    }
  | { state: 'error'; title: string; message: string; onRetry: () => void };

export function ListState(props: ListStateProps) {
  if (props.state === 'loading') {
    return (
      <View accessible accessibilityLabel={strings.common.loading} style={styles.loading}>
        {[0.7, 0.5, 0.6].map((width) => (
          <View key={width} style={styles.loadingRow}>
            <View style={styles.loadingSquare} />
            <View style={styles.loadingLines}>
              <View style={[styles.loadingLine, { width: `${width * 100}%` }]} />
              <View style={[styles.loadingLine, styles.loadingShortLine]} />
            </View>
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.message}>
      <Text style={styles.title}>{props.title}</Text>
      <Text style={styles.body}>{props.message}</Text>
      <View style={styles.action}>
        {props.state === 'empty' ? (
          <Button label={props.actionLabel} icon={props.actionIcon} onPress={props.onAction} />
        ) : (
          <Button label={strings.common.retry} variant="secondary" onPress={props.onRetry} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    gap: space.xl,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  loadingSquare: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.line,
  },
  loadingLines: {
    flex: 1,
    gap: space.sm,
  },
  loadingLine: {
    height: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.line,
  },
  loadingShortLine: {
    width: '25%',
    height: 10,
  },
  message: {
    gap: space.sm,
  },
  title: {
    ...type.section,
    color: colors.text,
  },
  body: {
    ...type.body,
    color: colors.muted,
  },
  action: {
    marginTop: space.md,
  },
});
