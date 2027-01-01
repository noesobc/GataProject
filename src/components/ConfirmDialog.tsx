import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { strings } from '@/strings';
import { colors, radius, space, type } from '@/theme';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  // Fills the action button with the error color.
  destructive?: boolean;
  // While true the action shows a spinner and the dialog cannot be dismissed.
  loading?: boolean;
  // Shown inside the dialog, which stays open so the user can try again.
  error?: string;
  // Replaces "Anulează" when it could be read as the same thing as the action.
  cancelLabel?: string;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  destructive = false,
  loading = false,
  error,
  cancelLabel = strings.common.cancel,
}: ConfirmDialogProps) {
  const cancel = () => {
    if (!loading) onCancel();
  };

  return (
    // A Modal is its own window on Android, so TalkBack cannot move focus to the screen behind it.
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cancel} statusBarTranslucent>
      <View style={styles.root}>
        {/* Hidden from TalkBack: focus stays on the card; Android Back already cancels. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={cancel}
          style={styles.backdrop}
        />
        <View accessibilityViewIsModal style={styles.card}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.message}>{message}</Text>
          {error ? (
            <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button
              label={confirmLabel}
              variant={destructive ? 'destructive' : 'primary'}
              loading={loading}
              onPress={onConfirm}
            />
            <Button label={cancelLabel} variant="secondary" disabled={loading} onPress={cancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.bg,
    opacity: 0.8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.xxl,
    gap: space.md,
  },
  title: {
    ...type.section,
    color: colors.text,
  },
  message: {
    ...type.body,
    color: colors.muted,
  },
  error: {
    ...type.label,
    color: colors.error,
  },
  actions: {
    marginTop: space.md,
    gap: space.md,
  },
});
