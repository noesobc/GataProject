// Temporary screen to compare the components with docs/design/11-components.png.
// Delete it, its link in index.tsx and strings.componentsPreview before opening the pull request.
import { ChevronLeft, Clock, Ellipsis, House, ListChecks, MessageSquare, Plus, Upload } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { ListState } from '@/components/ListState';
import { ProgressPills } from '@/components/ProgressPills';
import { ProjectCard } from '@/components/ProjectCard';
import { Segmented } from '@/components/Segmented';
import { TaskCard } from '@/components/TaskCard';
import { TaskMark } from '@/components/TaskMark';
import { TaskRow } from '@/components/TaskRow';
import { TextField } from '@/components/TextField';
import type { TaskStatus } from '@/features/tasks/status';
import { strings } from '@/strings';
import { colors, fonts, projectColors, radius, space, type } from '@/theme';

const demo = strings.componentsPreview;
const nextStatus: Record<TaskStatus, TaskStatus> = { todo: 'doing', doing: 'done', done: 'todo' };
const noop = () => {};

const [ana, radu, ioana] = demo.members;
const members = [
  { id: 'a', name: ana },
  { id: 'r', name: radu },
  { id: 'i', name: ioana },
];

const tabs = [
  { key: 'dashboard', label: strings.projectTabs.dashboard, icon: House },
  { key: 'tasks', label: strings.projectTabs.tasks, icon: ListChecks },
  { key: 'chat', label: strings.projectTabs.chat, icon: MessageSquare },
  { key: 'activity', label: strings.projectTabs.activity, icon: Clock },
];

export default function ComponentsPreviewScreen() {
  const [projectName, setProjectName] = useState<string>(demo.projectNameValue);
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('doing');
  const [marks, setMarks] = useState<TaskStatus[]>(['todo', 'doing', 'done']);
  const [activeTab, setActiveTab] = useState('tasks');

  const cycleMark = (index: number) =>
    setMarks((current) => current.map((status, i) => (i === index ? nextStatus[status] : status)));

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Section title="Fonts">
          {Object.values(fonts).map((fontFamily) => (
            <Text key={fontFamily} style={[styles.diacritics, { fontFamily }]}>
              {demo.diacritics}
            </Text>
          ))}
        </Section>

        <Section title="Type">
          {(['screen', 'header', 'section', 'item', 'body', 'button', 'label', 'meta'] as const).map((name) => (
            <Text key={name} style={[type[name], styles.text]}>
              {name}: {demo.projectNameValue}
            </Text>
          ))}
        </Section>

        <Section title="Button">
          <Button label={demo.createProject} onPress={noop} />
          <Button label={demo.newProject} icon={Plus} onPress={noop} />
          <Button label={demo.haveCode} variant="secondary" onPress={noop} />
          <Button label={demo.createProject} loading onPress={noop} />
          <Button label={demo.createProject} disabled onPress={noop} />
          <Button label={demo.haveCode} variant="secondary" disabled onPress={noop} />
          <View style={[styles.colorBox, { backgroundColor: projectColors.lilac }]}>
            <Button label={demo.newSummary} variant="onColor" onPress={noop} />
            <Button label={demo.newSummary} variant="onColor" loading onPress={noop} />
          </View>
        </Section>

        <Section title="IconButton">
          <View style={styles.row}>
            <IconButton icon={ChevronLeft} accessibilityLabel={demo.back} onPress={noop} />
            <IconButton icon={Upload} accessibilityLabel={demo.share} onPress={noop} />
          </View>
          <View style={[styles.colorBox, styles.row, { backgroundColor: projectColors.sky }]}>
            <IconButton icon={ChevronLeft} accessibilityLabel={demo.back} onColor onPress={noop} />
            <IconButton icon={Ellipsis} accessibilityLabel={demo.more} onColor onPress={noop} />
          </View>
        </Section>

        <Section title="TextField">
          <TextField label={demo.projectName} value={projectName} onChangeText={setProjectName} />
          <TextField label={demo.message} placeholder={demo.messagePlaceholder} />
          <TextField label={demo.code} value={demo.codeValue} error={demo.codeError} autoCapitalize="characters" />
        </Section>

        <Section title="Segmented">
          <Segmented
            options={[
              { value: 'create', label: demo.create },
              { value: 'join', label: demo.joinWithCode },
            ]}
            value={mode}
            onChange={setMode}
          />
          <Segmented
            options={[
              { value: 'todo', label: strings.taskStatus.todo },
              { value: 'doing', label: strings.taskStatus.doing, activeColor: colors.doing },
              { value: 'done', label: strings.taskStatus.done, activeColor: colors.text },
            ]}
            value={taskStatus}
            onChange={setTaskStatus}
          />
        </Section>

        <Section title="TaskMark">
          {marks.map((status, index) => (
            <View key={index} style={styles.row}>
              <TaskMark status={status} onPress={() => cycleMark(index)} />
              <Text style={[type.item, styles.text]}>{strings.taskStatus[status]}</Text>
            </View>
          ))}
        </Section>

        <Section title="TaskRow">
          <TaskRow
            title={demo.shortTask}
            status="doing"
            dueLabel={demo.today}
            subtasksLabel={demo.subtasks}
            assignee={{ name: radu, color: projectColors.mint }}
            onPress={noop}
            onStatusPress={noop}
          />
          <TaskRow
            title={demo.longTask}
            status="todo"
            dueLabel={demo.date}
            subtasksLabel={demo.noSubtasks}
            assignee={{ name: ana, color: projectColors.peach }}
            onPress={noop}
            onStatusPress={noop}
          />
          <TaskRow title={demo.cardTask} status="done" onPress={noop} onStatusPress={noop} />
        </Section>

        <Section title="TaskCard">
          <View style={styles.column}>
            <TaskCard
              title={demo.cardTask}
              dueLabel={demo.date}
              subtasksLabel={demo.noSubtasks}
              assignee={{ name: ioana, color: colors.doing }}
              onPress={noop}
            />
            <TaskCard
              title={demo.longTask}
              dueLabel={demo.date}
              assignee={{ name: ana, color: projectColors.peach }}
              onPress={noop}
            />
          </View>
        </Section>

        <Section title="ProgressPills">
          <View style={[styles.colorBox, { backgroundColor: projectColors.sky }]}>
            <Text style={[type.meta, styles.ink]}>7 / 2 / 3</Text>
            <ProgressPills done={7} doing={2} todo={3} />
            <ProgressPills done={7} doing={2} todo={3} size="dashboard" />
            <Text style={[type.meta, styles.ink]}>14 / 5 / 6</Text>
            <ProgressPills done={14} doing={5} todo={6} />
            <ProgressPills done={14} doing={5} todo={6} size="dashboard" />
            <Text style={[type.meta, styles.ink]}>0</Text>
            <ProgressPills done={0} doing={0} todo={0} />
          </View>
        </Section>

        <Section title="Avatar">
          <View style={styles.row}>
            <Avatar name={ana} color={projectColors.peach} />
            <Avatar name={radu} color={projectColors.mint} />
            <Avatar name={ioana} color={colors.doing} />
            <Avatar name={ana} color={projectColors.peach} size={128} />
          </View>
          <View style={[styles.colorBox, styles.row, { backgroundColor: projectColors.lemon }]}>
            <Avatar name={ana} color={projectColors.lemon} onColor />
            <Avatar name={radu} color={projectColors.lemon} onColor />
          </View>
        </Section>

        <Section title="ProjectCard">
          <ProjectCard
            name={demo.projectNameValue}
            color={projectColors.sky}
            dueLabel={demo.dueDate}
            members={members}
            done={7}
            doing={2}
            todo={3}
            progressLabel={demo.progress}
            onPress={noop}
          />
          <ProjectCard
            name={demo.longTask}
            color={projectColors.peach}
            members={members.slice(0, 2)}
            done={0}
            doing={0}
            todo={0}
            progressLabel={demo.emptyTitle}
            onPress={noop}
          />
        </Section>

        <Section title="ListState">
          <View style={styles.stateBox}>
            <ListState state="loading" />
          </View>
          <View style={styles.stateBox}>
            <ListState
              state="empty"
              title={demo.emptyTitle}
              message={demo.emptyMessage}
              actionLabel={demo.emptyAction}
              actionIcon={Plus}
              onAction={noop}
            />
          </View>
          <View style={styles.stateBox}>
            <ListState state="error" title={demo.errorTitle} message={demo.errorMessage} onRetry={noop} />
          </View>
        </Section>

        <Section title="BottomBar">
          <BottomBar items={tabs} activeKey={activeTab} onSelect={setActiveTab} />
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={[type.section, styles.text]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: space.xl,
    gap: space.xxxl,
  },
  section: {
    gap: space.md,
  },
  text: {
    color: colors.text,
  },
  ink: {
    color: colors.ink,
  },
  diacritics: {
    fontSize: 24,
    lineHeight: 32,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  colorBox: {
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.md,
  },
  column: {
    width: 286,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.md,
    gap: space.md,
  },
  stateBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.xl,
  },
});
