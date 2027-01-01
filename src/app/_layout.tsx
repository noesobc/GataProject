import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListState } from '@/components/ListState';
import { SessionProvider, useSession } from '@/features/auth/session';
import { queryClient } from '@/lib/queryClient';
import { strings } from '@/strings';
import { colors, fonts, space } from '@/theme';

SplashScreen.preventAutoHideAsync();

// Restoring the session is instant from storage, but can take up to ~30 s offline
// with an expired token. After this delay the splash gives way to a loading state.
const SPLASH_MAX_MS = 1500;

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <StatusBar style="light" />
        <AppNavigator />
      </SessionProvider>
    </QueryClientProvider>
  );
}

function AppNavigator() {
  const session = useSession();
  const [fontsLoaded, fontError] = useFonts({
    [fonts.title]: BricolageGrotesque_700Bold,
    [fonts.body]: Figtree_400Regular,
    [fonts.medium]: Figtree_500Medium,
    [fonts.strong]: Figtree_600SemiBold,
  });
  // If a font fails, the app still opens with the system font instead of staying blank.
  const fontsReady = fontsLoaded || fontError !== null;
  const [splashTimedOut, setSplashTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSplashTimedOut(true), SPLASH_MAX_MS);
    return () => clearTimeout(timer);
  }, []);

  const splashDone = fontsReady && (session.status !== 'loading' || splashTimedOut);

  useEffect(() => {
    if (splashDone) SplashScreen.hideAsync();
  }, [splashDone]);

  if (!splashDone) return null;

  if (session.status === 'loading') {
    return (
      <View accessible accessibilityLabel={strings.common.loading} style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (session.status === 'unreachable') {
    return (
      <SafeAreaView style={styles.unreachable}>
        <ListState
          state="error"
          title={strings.session.unreachableTitle}
          message={strings.session.unreachableMessage}
          onRetry={session.retry}
        />
      </SafeAreaView>
    );
  }

  const signedIn = session.status === 'signedIn';

  // With a session /login does not exist, so Back cannot return to it; without one, only /login exists.
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="project/new" />
        <Stack.Screen name="project/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  unreachable: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: colors.bg,
    paddingHorizontal: space.xl,
  },
});
