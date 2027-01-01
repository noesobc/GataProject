import { Stack, useLocalSearchParams } from 'expo-router';

import { ProjectIdProvider } from '@/features/projects/projectId';
import { colors } from '@/theme';

export default function ProjectLayout() {
  // In a layout, the params include the [id] segment whichever screen inside is focused.
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!id) return null;

  return (
    <ProjectIdProvider projectId={id}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </ProjectIdProvider>
  );
}
