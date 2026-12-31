import { Link } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { strings } from '@/strings';
import { colors, space, type } from '@/theme';

export default function ProfileScreen() {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <Text style={styles.title}>{strings.profile.title}</Text>
      <Link href="/login" replace style={styles.link}>
        {strings.profile.logOut}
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
    ...type.header,
    color: colors.text,
  },
  link: {
    ...type.body,
    color: colors.text,
    paddingVertical: space.md,
  },
});
