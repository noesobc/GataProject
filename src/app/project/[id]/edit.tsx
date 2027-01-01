import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/IconButton';
import { ListState } from '@/components/ListState';
import { ProjectForm } from '@/components/ProjectForm';
import { loadErrorMessage } from '@/features/errors';
import { projectErrorKey } from '@/features/projects/errors';
import { useProjectId } from '@/features/projects/projectId';
import { useProject, useUpdateProject, type Project } from '@/features/projects/useProjects';
import { strings } from '@/strings';
import { colors, space, type } from '@/theme';

export default function EditProjectScreen() {
  const id = useProjectId();
  const project = useProject(id);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  let content;
  if (project.data) {
    content = <EditForm project={project.data} />;
  } else if (project.isPending) {
    content = <ListState state="loading" />;
  } else if (project.isError) {
    content = (
      <ListState
        state="error"
        title={strings.dashboard.loadErrorTitle}
        message={loadErrorMessage(project.error)}
        onRetry={() => project.refetch()}
      />
    );
  } else {
    content = (
      <ListState
        state="empty"
        title={strings.projectUnavailable.title}
        message={strings.projectUnavailable.message}
        actionLabel={strings.projectUnavailable.action}
        onAction={() => router.dismissTo('/')}
      />
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <IconButton icon={ChevronLeft} accessibilityLabel={strings.common.back} onPress={goBack} />
            <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
              {strings.editProject.title}
            </Text>
          </View>
          {content}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function EditForm({ project }: { project: Project }) {
  const update = useUpdateProject(project.id);

  return (
    <ProjectForm
      initialValues={{
        name: project.name,
        description: project.description ?? '',
        dueDate: project.dueDate,
        color: project.color,
      }}
      submitLabel={strings.editProject.save}
      loading={update.isPending}
      serverError={update.isError ? strings.projectErrors[projectErrorKey(update.error)] : undefined}
      onEdit={() => update.reset()}
      onSubmit={(input) => update.mutate(input, { onSuccess: () => router.back() })}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.xl,
    gap: space.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  title: {
    ...type.header,
    color: colors.text,
    flex: 1,
  },
});
