import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { ListState } from '@/components/ListState';
import { ProjectCard } from '@/components/ProjectCard';
import { avatarColor } from '@/features/auth/avatarColor';
import { useCurrentUser } from '@/features/auth/session';
import { useProfile } from '@/features/auth/useProfile';
import { formatDay } from '@/features/dates';
import { loadErrorMessage } from '@/features/errors';
import { progressLabel } from '@/features/projects/progress';
import { useProjects, type ProjectSummary } from '@/features/projects/useProjects';
import { strings } from '@/strings';
import { colors, projectColors, radius, space, type } from '@/theme';

const openNewProject = () => router.push('/project/new');
const openJoinProject = () => router.push({ pathname: '/project/new', params: { mode: 'join' } });
const openProject = (id: string) => router.push({ pathname: '/project/[id]', params: { id } });

export default function ProjectsScreen() {
  const user = useCurrentUser();
  // Briefly null after signing out, until the route guard closes this screen.
  if (!user) return null;
  return <ProjectsContent userId={user.id} />;
}

function ProjectsContent({ userId }: { userId: string }) {
  const projects = useProjects();
  const profile = useProfile(userId);
  // Only a pull shows the refresh spinner; background refetches stay silent.
  const [pulling, setPulling] = useState(false);

  const refresh = async () => {
    setPulling(true);
    await projects.refetch();
    setPulling(false);
  };

  const renderProject = ({ item }: { item: ProjectSummary }) => (
    <ProjectCard
      name={item.name}
      color={projectColors[item.color]}
      members={item.members}
      done={item.counts.done}
      doing={item.counts.doing}
      todo={item.counts.todo}
      progressLabel={progressLabel(item.counts)}
      dueLabel={item.dueDate ? strings.projects.due(formatDay(item.dueDate)) : undefined}
      onPress={() => openProject(item.id)}
    />
  );

  let listState = null;
  if (projects.isPending) {
    listState = <ListState state="loading" />;
  } else if (projects.isError) {
    listState = (
      <ListState
        state="error"
        title={strings.projects.loadErrorTitle}
        message={loadErrorMessage(projects.error)}
        onRetry={() => projects.refetch()}
      />
    );
  } else {
    listState = (
      <ListState
        state="empty"
        title={strings.projects.emptyTitle}
        message={strings.projects.emptyMessage}
        actionLabel={strings.projects.emptyAction}
        actionIcon={Plus}
        onAction={openNewProject}
      />
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {strings.projects.title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.projects.profile}
          onPress={() => router.push('/profile')}
          style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
        >
          <View importantForAccessibility="no-hide-descendants">
            <Avatar name={profile.data?.name ?? ''} color={avatarColor(userId)} size={48} />
          </View>
        </Pressable>
      </View>

      <FlatList
        data={projects.data ?? []}
        keyExtractor={(project) => project.id}
        renderItem={renderProject}
        ListEmptyComponent={listState}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={refresh}
            colors={[colors.ink]}
            progressBackgroundColor={colors.primary}
          />
        }
      />

      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label={strings.projects.haveCode} variant="secondary" onPress={openJoinProject} />
        </View>
        <View style={styles.action}>
          <Button label={strings.projects.newProject} icon={Plus} onPress={openNewProject} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    paddingBottom: space.lg,
  },
  title: {
    ...type.screen,
    color: colors.text,
  },
  profile: {
    borderRadius: radius.round,
  },
  pressed: {
    opacity: 0.8,
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: space.xl,
    paddingBottom: space.lg,
    gap: space.lg,
  },
  actions: {
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.lg,
  },
  action: {
    flex: 1,
  },
});
