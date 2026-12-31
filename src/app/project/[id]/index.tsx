import { Link, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { strings } from '@/strings';

export default function DashboardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View>
      <Link href={{ pathname: '/project/[id]', params: { id } }}>{strings.projectTabs.dashboard}</Link>
      <Link href={{ pathname: '/project/[id]/tasks', params: { id } }}>{strings.projectTabs.tasks}</Link>
      <Link href={{ pathname: '/project/[id]/chat', params: { id } }}>{strings.projectTabs.chat}</Link>
      <Link href={{ pathname: '/project/[id]/activity', params: { id } }}>{strings.projectTabs.activity}</Link>
    </View>
  );
}
