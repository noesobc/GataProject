import { Stack } from 'expo-router';

import { strings } from '@/strings';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: strings.projects.title }} />
      <Stack.Screen name="login" options={{ title: strings.login.title }} />
      <Stack.Screen name="profile" options={{ title: strings.profile.title }} />
      <Stack.Screen name="project/new" options={{ title: strings.newProject.title }} />
      <Stack.Screen name="project/[id]/index" options={{ title: strings.projectTabs.dashboard }} />
      <Stack.Screen name="project/[id]/tasks/index" options={{ title: strings.projectTabs.tasks }} />
      <Stack.Screen name="project/[id]/tasks/[taskId]" options={{ title: strings.taskDetail.title }} />
      <Stack.Screen name="project/[id]/chat" options={{ title: strings.projectTabs.chat }} />
      <Stack.Screen name="project/[id]/activity" options={{ title: strings.projectTabs.activity }} />
    </Stack>
  );
}
