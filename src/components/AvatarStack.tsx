import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { avatarColor } from '@/features/auth/avatarColor';
import { plural } from '@/features/plural';
import { strings } from '@/strings';
import { colors, fonts } from '@/theme';

type AvatarStackProps = {
  members: readonly { id: string; name: string }[];
  // The light color behind the stack. When set, avatars are white, as on a project color.
  onColor?: string;
  size?: number;
};

const MAX_AVATARS = 3;

// Overlapping avatars of the first 3 members, then "+N" for the rest.
export function AvatarStack({ members, onColor, size = 32 }: AvatarStackProps) {
  const shown = members.slice(0, MAX_AVATARS);
  const hidden = members.length - shown.length;
  const ringColor = onColor ?? colors.surface;
  const overlap = -Math.round(size / 4);

  return (
    <View style={styles.row}>
      {shown.map((member, index) => (
        <View key={member.id} style={index > 0 && { marginLeft: overlap }}>
          <Avatar
            name={member.name}
            color={avatarColor(member.id)}
            onColor={onColor !== undefined}
            ringColor={ringColor}
            size={size}
          />
        </View>
      ))}
      {hidden > 0 ? (
        <View
          accessible
          accessibilityLabel={strings.projects.moreMembersLabel(plural(hidden, strings.plurals.members))}
          style={[
            styles.more,
            {
              marginLeft: overlap,
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: ringColor,
              backgroundColor: onColor ? colors.white : colors.raised,
            },
          ]}
        >
          <Text
            style={[styles.moreText, { fontSize: size * 0.36, color: onColor ? colors.ink : colors.text }]}
            numberOfLines={1}
          >
            {strings.projects.moreMembers(hidden)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexShrink: 0,
  },
  more: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    fontFamily: fonts.strong,
  },
});
