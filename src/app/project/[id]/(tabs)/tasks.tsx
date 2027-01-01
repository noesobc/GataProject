import { Link, useLocalSearchParams } from 'expo-router';
import { Columns2, Menu } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Segmented } from '@/components/Segmented';
import { strings } from '@/strings';
import { colors, space, type } from '@/theme';

type TasksView = 'list' | 'board';

const viewOptions = [
  { value: 'list', label: strings.tasks.listView, icon: Menu },
  { value: 'board', label: strings.tasks.boardView, icon: Columns2 },
] as const;

export default function TasksScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [view, setView] = useState<TasksView>('list');

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>{strings.projectTabs.tasks}</Text>
        <View style={styles.switcher}>
          <Segmented options={viewOptions} value={view} onChange={setView} />
        </View>
      </View>
      <Link href={{ pathname: '/project/[id]/tasks/[taskId]', params: { id, taskId: 'demo' } }} style={styles.link}>
        {strings.tasks.demoTask}
      </Link>
      <Link href={{ pathname: '/project/[id]/tasks/[taskId]', params: { id, taskId: 'new' } }} style={styles.link}>
        {strings.tasks.add}
      </Link>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    gap: space.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  title: {
    ...type.screen,
    color: colors.text,
    flex: 1,
  },
  switcher: {
    width: 220,
  },
  link: {
    ...type.body,
    color: colors.text,
    paddingVertical: space.md,
  },
});
