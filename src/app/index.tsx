import { Link } from 'expo-router';
import { View } from 'react-native';

import { strings } from '@/strings';

export default function ProjectsScreen() {
  return (
    <View>
      <Link href={{ pathname: '/project/[id]', params: { id: 'demo' } }}>
        {strings.projects.demoProject}
      </Link>
      <Link href="/project/new">{strings.projects.haveCode}</Link>
      <Link href="/project/new">{strings.projects.newProject}</Link>
      <Link href="/profile">{strings.projects.profile}</Link>
    </View>
  );
}
