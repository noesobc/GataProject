import { Link } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { strings } from '@/strings';
import { colors, space, type } from '@/theme';

export default function LoginScreen() {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <Text style={styles.title}>{strings.login.title}</Text>
      <Link href="/" replace style={styles.link}>
        {strings.login.submit}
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
