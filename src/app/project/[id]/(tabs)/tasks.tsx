import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ListState } from '@/components/ListState';
import { TaskRow } from '@/components/TaskRow';
import { avatarColor } from '@/features/auth/avatarColor';
import { formatDay } from '@/features/dates';
import { loadErrorMessage } from '@/features/errors';
import { useProjectId } from '@/features/projects/projectId';
import { useProject, type Member } from '@/features/projects/useProjects';
import { useTasks, type TaskListItem } from '@/features/tasks/useTasks';
import { strings } from '@/strings';
import { colors, space, type } from '@/theme';

export default function TasksScreen() {
  const id = useProjectId();
  const tasks = useTasks(id);
  // Names and colors of the assignees.
  const project = useProject(id);
  const [refreshing, setRefreshing] = useState(false);

  const openTask = (taskId: string) => router.push({ pathname: '/project/[id]/tasks/[taskId]', params: { id, taskId } });
  const addTask = () => openTask('new');

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([tasks.refetch(), project.refetch()]);
    setRefreshing(false);
  };

  let content;
  if (tasks.data) {
    const members = project.data?.members ?? [];
    content = (
      <FlatList
        data={tasks.data}
        keyExtractor={(task) => task.id}
        renderItem={({ item }) => <TaskItem task={item} members={members} onPress={() => openTask(item.id)} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <ListState
            state="empty"
            title={strings.tasks.emptyTitle}
            message={strings.tasks.emptyMessage}
            actionLabel={strings.tasks.emptyAction}
            actionIcon={Plus}
            onAction={addTask}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colors={[colors.ink]}
            progressBackgroundColor={colors.primary}
          />
        }
      />
    );
  } else if (tasks.isPending) {
    content = (
      <View style={styles.state}>
        <ListState state="loading" />
      </View>
    );
  } else {
    content = (
      <View style={styles.state}>
        <ListState
          state="error"
          title={strings.tasks.loadErrorTitle}
          message={loadErrorMessage(tasks.error)}
          onRetry={() => tasks.refetch()}
        />
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <Text style={styles.title} accessibilityRole="header">
        {strings.projectTabs.tasks}
      </Text>
      {content}
      {/* An empty list has its own button to add the first task. */}
      {tasks.data?.length !== 0 ? (
        <View style={styles.add}>
          <Button label={strings.tasks.add} icon={Plus} onPress={addTask} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

type TaskItemProps = {
  task: TaskListItem;
  members: readonly Member[];
  onPress: () => void;
};

function TaskItem({ task, members, onPress }: TaskItemProps) {
  const assignee = members.find((member) => member.id === task.assigneeId);

  return (
    <TaskRow
      title={task.title}
      status={task.status}
      onPress={onPress}
      dueLabel={task.dueDate ? formatDay(task.dueDate) : undefined}
      subtasksLabel={task.subtasksTotal > 0 ? strings.tasks.subtasksDone(task.subtasksDone, task.subtasksTotal) : undefined}
      assignee={assignee ? { name: assignee.name, color: avatarColor(assignee.id) } : undefined}
    />
  );
}

const BUTTON_HEIGHT = 56;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  title: {
    ...type.screen,
    color: colors.text,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    paddingBottom: space.lg,
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: space.xl,
    // Room for the floating button over the last row.
    paddingBottom: BUTTON_HEIGHT + space.xl * 2,
    gap: space.md,
  },
  state: {
    paddingHorizontal: space.xl,
  },
  add: {
    position: 'absolute',
    right: space.xl,
    bottom: space.xl,
  },
});
