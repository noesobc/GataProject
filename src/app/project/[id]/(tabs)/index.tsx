import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { strings } from '@/strings';
import { colors, space, type } from '@/theme';

export default function DashboardScreen() {
  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <Text style={styles.title}>{strings.projectTabs.dashboard}</Text>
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
});
