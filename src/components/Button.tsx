import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, space, type } from '@/theme';

type ButtonVariant = 'primary' | 'secondary' | 'onColor' | 'destructive';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
};

const variantStyles = {
  primary: { backgroundColor: colors.primary, borderColor: colors.primary, color: colors.ink },
  secondary: { backgroundColor: 'transparent', borderColor: colors.text, color: colors.text },
  onColor: { backgroundColor: colors.ink, borderColor: colors.ink, color: colors.white },
  destructive: { backgroundColor: colors.error, borderColor: colors.error, color: colors.ink },
} as const;

export function Button({ label, onPress, variant = 'primary', icon: Icon, loading = false, disabled = false }: ButtonProps) {
  const { backgroundColor, borderColor, color } = variantStyles[variant];
  const inactive = loading || disabled;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor },
        disabled && !loading && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <View style={styles.content}>
          {Icon ? <Icon size={22} strokeWidth={2} color={color} /> : null}
          <Text style={[type.button, { color }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'stretch',
    height: 56,
    borderRadius: radius.button,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.8,
  },
});
