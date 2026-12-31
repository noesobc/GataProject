import { Link } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { strings } from '@/strings';
import { colors, space, type } from '@/theme';

export default function ProjectsScreen() {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <Text style={styles.title}>{strings.projects.title}</Text>
      <Link href={{ pathname: '/project/[id]', params: { id: 'demo' } }} style={styles.link}>
        {strings.projects.demoProject}
      </Link>
      <Link href="/project/new" style={styles.link}>
        {strings.projects.haveCode}
      </Link>
      <Link href="/project/new" style={styles.link}>
        {strings.projects.newProject}
      </Link>
      <Link href="/profile" style={styles.link}>
        {strings.projects.profile}
      </Link>
      {/* Temporary: remove with the components preview screen. */}
      <Link href="/components-preview" style={styles.link}>
        {strings.componentsPreview.link}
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
  title: {
    ...type.screen,
    color: colors.text,
  },
  link: {
    ...type.body,
    color: colors.text,
    paddingVertical: space.md,
  },
});
