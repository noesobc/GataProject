import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { ProgressPills } from '@/components/ProgressPills';
import { colors, radius, space, type } from '@/theme';

type ProjectCardProps = {
  name: string;
  // One of projectColors.
  color: string;
  members: readonly { id: string; name: string }[];
  done: number;
  doing: number;
  todo: number;
  progressLabel: string;
  onPress: () => void;
  dueLabel?: string;
};

export function ProjectCard({ name, color, members, done, doing, todo, progressLabel, onPress, dueLabel }: ProjectCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: color }, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <View style={styles.titles}>
          <Text style={styles.name} numberOfLines={2}>
            {name}
          </Text>
          {dueLabel ? <Text style={styles.due}>{dueLabel}</Text> : null}
        </View>
        <View style={styles.avatars}>
          {members.map((member, index) => (
            <View key={member.id} style={index > 0 && styles.overlap}>
              <Avatar name={member.name} color={color} onColor ringColor={color} />
            </View>
          ))}
        </View>
      </View>
      <ProgressPills done={done} doing={doing} todo={todo} />
      <Text style={styles.progress}>{progressLabel}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
  },
  titles: {
    flex: 1,
    gap: space.xs,
  },
  name: {
    ...type.header,
    color: colors.ink,
  },
  due: {
    ...type.body,
    color: colors.ink,
  },
  avatars: {
    flexDirection: 'row',
  },
  overlap: {
    marginLeft: -space.sm,
  },
  progress: {
    ...type.label,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.9,
  },
});
