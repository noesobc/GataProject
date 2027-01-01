import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { colors, radius } from '@/theme';

type IconButtonProps = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  onColor?: boolean;
  // Inside a surface card, where the default surface fill would not show.
  onSurface?: boolean;
};

export function IconButton({ icon: Icon, accessibilityLabel, onPress, onColor = false, onSurface = false }: IconButtonProps) {
  let backgroundColor: string = colors.surface;
  if (onColor) backgroundColor = colors.white;
  else if (onSurface) backgroundColor = colors.raised;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor }, pressed && styles.pressed]}
    >
      <Icon size={22} strokeWidth={2} color={onColor ? colors.ink : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: radius.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
