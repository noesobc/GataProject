import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { strings } from '@/strings';

type TasksView = 'list' | 'board';

export default function TasksScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [view, setView] = useState<TasksView>('list');

  return (
    <View>
      <Pressable accessibilityRole="button" onPress={() => setView('list')}>
        <Text>{strings.tasks.listView}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setView('board')}>
        <Text>{strings.tasks.boardView}</Text>
      </Pressable>
      <Text>{view === 'list' ? strings.tasks.listView : strings.tasks.boardView}</Text>
      <Link href={{ pathname: '/project/[id]/tasks/[taskId]', params: { id, taskId: 'demo' } }}>
        {strings.tasks.demoTask}
      </Link>
      <Link href={{ pathname: '/project/[id]/tasks/[taskId]', params: { id, taskId: 'new' } }}>
        {strings.tasks.add}
      </Link>
      <Link href={{ pathname: '/project/[id]', params: { id } }}>{strings.projectTabs.dashboard}</Link>
      <Link href={{ pathname: '/project/[id]/chat', params: { id } }}>{strings.projectTabs.chat}</Link>
      <Link href={{ pathname: '/project/[id]/activity', params: { id } }}>{strings.projectTabs.activity}</Link>
    </View>
  );
}
