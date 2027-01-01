import { router } from 'expo-router';
import { Columns2, Menu, Plus } from 'lucide-react-native';
import { useState, type ComponentProps, type ReactElement } from 'react';
import { Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ListState } from '@/components/ListState';
import { Segmented } from '@/components/Segmented';
import { TaskCard } from '@/components/TaskCard';
import { TaskMark } from '@/components/TaskMark';
import { TaskRow } from '@/components/TaskRow';
import { avatarColor } from '@/features/auth/avatarColor';
import { useCurrentUser } from '@/features/auth/session';
import { formatDay } from '@/features/dates';
import { loadErrorMessage } from '@/features/errors';
import { plural } from '@/features/plural';
import { useProjectId } from '@/features/projects/projectId';
import { useProject, type Member } from '@/features/projects/useProjects';
import { boardColumns, filterTasks, listGroups, type TaskFilter, type TaskGroup } from '@/features/tasks/grouping';
import type { TaskStatus } from '@/features/tasks/status';
import { useTasks, type TaskListItem } from '@/features/tasks/useTasks';
import { useCycleTaskStatus, useTaskStatusFailure } from '@/features/tasks/useTaskStatus';
import { useTaskViewPrefs, type TasksView } from '@/features/tasks/viewPrefs';
import { strings } from '@/strings';
import { colors, projectColors, radius, space, type } from '@/theme';

const viewOptions = [
  { value: 'list', label: strings.tasks.listView, icon: Menu },
  { value: 'board', label: strings.tasks.boardView, icon: Columns2 },
] as const;

const filterOptions: readonly { value: TaskFilter; label: string }[] = [
  { value: 'all', label: strings.tasks.filterAll },
  { value: 'mine', label: strings.tasks.filterMine },
];

const columnColors: Record<TaskStatus, string> = {
  todo: projectColors.lilac,
  doing: projectColors.lemon,
  done: projectColors.mint,
};

const COLUMN_WIDTH = 286;
const BUTTON_HEIGHT = 56;
// Space kept free under the last task, so the floating button never covers it.
const BUTTON_ROOM = BUTTON_HEIGHT + space.xl * 2;
const BOARD_TOP = space.sm;
const TOUCH_SIZE = 48;

function countLabel(status: TaskStatus, count: number): string {
  return strings.tasks.groupLabel(strings.taskStatus[status], plural(count, strings.plurals.tasks));
}

export default function TasksScreen() {
  const user = useCurrentUser();
  // Briefly null after signing out, until the route guard closes this screen.
  if (!user) return null;
  return <Tasks userId={user.id} />;
}

function Tasks({ userId }: { userId: string }) {
  const id = useProjectId();
  const tasks = useTasks(id);
  // Names and colors of the assignees.
  const project = useProject(id);
  const [prefs, setPrefs] = useTaskViewPrefs();
  const cycleStatus = useCycleTaskStatus(id);
  const failure = useTaskStatusFailure(id);
  const [refreshing, setRefreshing] = useState(false);

  const openTask = (taskId: string) => router.push({ pathname: '/project/[id]/tasks/[taskId]', params: { id, taskId } });
  const addTask = () => openTask('new');

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([tasks.refetch(), project.refetch()]);
    setRefreshing(false);
  };

  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.ink]} progressBackgroundColor={colors.primary} />
  );

  const members = project.data?.members ?? [];
  const renderRow = (task: TaskListItem) => (
    <TaskItem
      task={task}
      members={members}
      onPress={() => openTask(task.id)}
      onStatusPress={() => cycleStatus(task.id, task.status)}
    />
  );
  const renderCard = (task: TaskListItem) => (
    <CardItem key={task.id} task={task} members={members} onPress={() => openTask(task.id)} />
  );

  let content;
  if (tasks.data && tasks.data.length === 0) {
    content = (
      <ScrollView contentContainerStyle={styles.state} refreshControl={refreshControl}>
        <ListState
          state="empty"
          title={strings.tasks.emptyTitle}
          message={strings.tasks.emptyMessage}
          actionLabel={strings.tasks.emptyAction}
          actionIcon={Plus}
          onAction={addTask}
        />
      </ScrollView>
    );
  } else if (tasks.data) {
    const visible = filterTasks(tasks.data, prefs.filter, userId);
    if (visible.length === 0) {
      content = (
        <ScrollView contentContainerStyle={styles.state} refreshControl={refreshControl}>
          <ListState
            state="empty"
            title={strings.tasks.mineEmptyTitle}
            message={strings.tasks.mineEmptyMessage}
            actionLabel={strings.tasks.mineEmptyAction}
            onAction={() => setPrefs({ filter: 'all' })}
          />
        </ScrollView>
      );
    } else if (prefs.view === 'list') {
      content = (
        <TaskList
          groups={listGroups(visible)}
          doneOpen={prefs.doneOpen}
          onToggleDone={() => setPrefs({ doneOpen: !prefs.doneOpen })}
          renderRow={renderRow}
          refreshControl={refreshControl}
        />
      );
    } else {
      content = <TaskBoard columns={boardColumns(visible)} renderCard={renderCard} refreshControl={refreshControl} />;
    }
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
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {strings.projectTabs.tasks}
        </Text>
        <View style={styles.switcher}>
          <Segmented<TasksView> options={viewOptions} value={prefs.view} onChange={(view) => setPrefs({ view })} />
        </View>
      </View>

      <FilterChips value={prefs.filter} onChange={(filter) => setPrefs({ filter })} />

      {failure ? (
        <Text style={styles.failure} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {strings.taskStatusErrors[failure]}
        </Text>
      ) : null}

      <View style={styles.content}>{content}</View>

      {/* An empty project has its own button to add the first task. */}
      {tasks.data?.length !== 0 ? (
        <View style={styles.add}>
          <Button label={strings.tasks.add} icon={Plus} onPress={addTask} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function FilterChips({ value, onChange }: { value: TaskFilter; onChange: (filter: TaskFilter) => void }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={strings.tasks.filter} style={styles.chips}>
      {filterOptions.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: active }}
            onPress={() => onChange(option.value)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[type.item, { color: active ? colors.ink : colors.text }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type TaskListProps = {
  groups: TaskGroup<TaskListItem>[];
  doneOpen: boolean;
  onToggleDone: () => void;
  renderRow: (task: TaskListItem) => ReactElement;
  refreshControl: ReactElement<ComponentProps<typeof RefreshControl>>;
};

// În lucru, De făcut and Gata. Gata starts folded.
function TaskList({ groups, doneOpen, onToggleDone, renderRow, refreshControl }: TaskListProps) {
  const sections = groups.map((group) => ({
    status: group.status,
    count: group.tasks.length,
    data: group.status === 'done' && !doneOpen ? [] : group.tasks,
  }));

  return (
    <SectionList
      sections={sections}
      keyExtractor={(task) => task.id}
      renderItem={({ item }) => <View style={styles.rowGap}>{renderRow(item)}</View>}
      renderSectionHeader={({ section }) => (
        <View style={styles.groupHeader}>
          <View accessible accessibilityRole="header" accessibilityLabel={countLabel(section.status, section.count)} style={styles.groupTitle}>
            <Text style={styles.groupName}>{strings.taskStatus[section.status]}</Text>
            <Text style={styles.groupCount}>{section.count}</Text>
          </View>
          {section.status === 'done' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={doneOpen ? strings.tasks.hideDoneLabel : strings.tasks.showDoneLabel}
              accessibilityState={{ expanded: doneOpen }}
              onPress={onToggleDone}
              style={styles.toggle}
            >
              <Text style={styles.toggleText}>{doneOpen ? strings.tasks.hideDone : strings.tasks.showDone}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.list}
      refreshControl={refreshControl}
    />
  );
}

type TaskBoardProps = {
  columns: TaskGroup<TaskListItem>[];
  renderCard: (task: TaskListItem) => ReactElement;
  refreshControl: ReactElement<ComponentProps<typeof RefreshControl>>;
};

// Three columns side by side that scroll horizontally; each one scrolls vertically.
function TaskBoard({ columns, renderCard, refreshControl }: TaskBoardProps) {
  // The columns take the height left on the screen, so each one can scroll on its own.
  const [height, setHeight] = useState(0);
  const columnHeight = Math.max(height - BOARD_TOP - BUTTON_ROOM, 0);

  return (
    <View style={styles.boardArea} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      <ScrollView horizontal contentContainerStyle={styles.board} showsHorizontalScrollIndicator={false}>
        {columns.map((column) => (
          <View key={column.status} style={[styles.column, { height: columnHeight }]}>
            <View
              accessible
              accessibilityRole="header"
              accessibilityLabel={countLabel(column.status, column.tasks.length)}
              style={[styles.columnHeader, { backgroundColor: columnColors[column.status] }]}
            >
              <TaskMark status={column.status} onColor />
              <Text style={styles.columnName} numberOfLines={1}>
                {strings.taskStatus[column.status]}
              </Text>
              <Text style={styles.columnCount}>{column.tasks.length}</Text>
            </View>
            <ScrollView style={styles.columnScroll} contentContainerStyle={styles.columnContent} refreshControl={refreshControl}>
              {column.tasks.length > 0 ? (
                column.tasks.map(renderCard)
              ) : (
                <Text style={styles.emptyColumn}>{strings.tasks.emptyColumn}</Text>
              )}
            </ScrollView>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

type ItemProps = {
  task: TaskListItem;
  members: readonly Member[];
  onPress: () => void;
};

function taskDetails(task: TaskListItem, members: readonly Member[]) {
  const assignee = members.find((member) => member.id === task.assigneeId);
  return {
    dueLabel: task.dueDate ? formatDay(task.dueDate) : undefined,
    subtasksLabel: task.subtasksTotal > 0 ? strings.tasks.subtasksDone(task.subtasksDone, task.subtasksTotal) : undefined,
    assignee: assignee ? { name: assignee.name, color: avatarColor(assignee.id) } : undefined,
  };
}

function TaskItem({ task, members, onPress, onStatusPress }: ItemProps & { onStatusPress: () => void }) {
  return <TaskRow title={task.title} status={task.status} onPress={onPress} onStatusPress={onStatusPress} {...taskDetails(task, members)} />;
}

function CardItem({ task, members, onPress }: ItemProps) {
  return <TaskCard title={task.title} onPress={onPress} {...taskDetails(task, members)} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
  },
  title: {
    ...type.screen,
    color: colors.text,
    flex: 1,
  },
  switcher: {
    width: 220,
  },
  chips: {
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.md,
  },
  chip: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.xl,
    borderRadius: radius.button,
    borderWidth: 2,
    borderColor: colors.line,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  failure: {
    ...type.label,
    color: colors.error,
    paddingHorizontal: space.xl,
    paddingBottom: space.sm,
  },
  content: {
    flex: 1,
  },
  state: {
    flexGrow: 1,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: BUTTON_ROOM,
  },
  list: {
    paddingHorizontal: space.xl,
    paddingBottom: BUTTON_ROOM,
  },
  rowGap: {
    marginBottom: space.md,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingTop: space.lg,
    paddingBottom: space.md,
  },
  groupTitle: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space.md,
  },
  groupName: {
    ...type.section,
    color: colors.text,
  },
  groupCount: {
    ...type.section,
    color: colors.muted,
  },
  // Keeps its 48 dp touch target, but overlaps the header's padding so the Gata
  // header is as tall as the others.
  toggle: {
    height: TOUCH_SIZE,
    marginVertical: -(TOUCH_SIZE - type.section.lineHeight) / 2,
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  toggleText: {
    ...type.item,
    color: colors.text,
    textDecorationLine: 'underline',
  },
  boardArea: {
    flex: 1,
  },
  // The columns end above the floating button.
  board: {
    gap: space.lg,
    paddingHorizontal: space.xl,
    paddingTop: BOARD_TOP,
    paddingBottom: BUTTON_ROOM,
  },
  column: {
    width: COLUMN_WIDTH,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.md,
    gap: space.md,
  },
  columnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    borderRadius: radius.row,
    paddingLeft: space.xs,
    paddingRight: space.lg,
  },
  columnName: {
    ...type.section,
    color: colors.ink,
    flex: 1,
  },
  columnCount: {
    ...type.item,
    color: colors.ink,
  },
  columnScroll: {
    flex: 1,
  },
  columnContent: {
    gap: space.md,
    paddingBottom: space.md,
  },
  emptyColumn: {
    ...type.body,
    color: colors.muted,
    paddingHorizontal: space.sm,
    paddingVertical: space.lg,
  },
  add: {
    position: 'absolute',
    right: space.xl,
    bottom: space.xl,
  },
});
