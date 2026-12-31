import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

type AvatarProps = {
  name: string;
  // One of projectColors or colors.doing, fixed per user. Ignored when onColor is set.
  color: string;
  onColor?: boolean;
  size?: number;
  // Separates overlapping avatars from the surface behind them.
  ringColor?: string;
};

export function Avatar({ name, color, onColor = false, size = 32, ringColor }: AvatarProps) {
  return (
    <View
      accessible
      accessibilityLabel={name}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: onColor ? colors.white : color,
        },
        ringColor ? { borderWidth: 2, borderColor: ringColor } : null,
      ]}
    >
      <Text style={[styles.initial, { fontSize: size * 0.44 }]}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: fonts.strong,
    color: colors.ink,
  },
});
