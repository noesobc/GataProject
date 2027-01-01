import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { ProjectForm } from '@/components/ProjectForm';
import { Segmented } from '@/components/Segmented';
import { TextField } from '@/components/TextField';
import { projectErrorKey } from '@/features/projects/errors';
import { useCreateProject, useJoinProject } from '@/features/projects/useProjects';
import { validateInviteCode, type InviteCodeError } from '@/features/projects/validation';
import { strings } from '@/strings';
import { colors, radius, space, type } from '@/theme';

type Mode = 'create' | 'join';

const modes = [
  { value: 'create', label: strings.newProject.createTab },
  { value: 'join', label: strings.newProject.joinTab },
] as const;

const openProject = (id: string) => router.replace({ pathname: '/project/[id]', params: { id } });

export default function AddProjectScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'join' ? 'join' : 'create');

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <IconButton icon={ChevronLeft} accessibilityLabel={strings.common.back} onPress={goBack} />
            <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
              {strings.newProject.title}
            </Text>
          </View>

          <Segmented options={modes} value={mode} onChange={setMode} />

          {mode === 'create' ? <CreateProject /> : <JoinProject />}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function CreateProject() {
  const create = useCreateProject();

  return (
    <ProjectForm
      submitLabel={strings.newProject.create}
      note={strings.newProject.codeNote}
      loading={create.isPending}
      serverError={create.isError ? strings.projectErrors[projectErrorKey(create.error)] : undefined}
      onEdit={() => create.reset()}
      onSubmit={(input) => create.mutate(input, { onSuccess: openProject })}
    />
  );
}

function JoinProject() {
  const join = useJoinProject();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<InviteCodeError | undefined>();

  const serverErrorKey = join.isError ? projectErrorKey(join.error) : undefined;
  // A wrong code belongs to the field; any other server error goes above the button.
  let fieldMessage: string | undefined;
  if (codeError) fieldMessage = strings.fieldErrors[codeError];
  else if (serverErrorKey === 'invalidCode') fieldMessage = strings.projectErrors.invalidCode;
  const serverMessage = serverErrorKey && serverErrorKey !== 'invalidCode' ? strings.projectErrors[serverErrorKey] : undefined;

  const onChangeCode = (value: string) => {
    setCode(value.toUpperCase());
    setCodeError(undefined);
    join.reset();
  };

  const submit = () => {
    if (join.isPending) return;
    const error = validateInviteCode(code);
    setCodeError(error);
    if (error) return;
    join.mutate(code, { onSuccess: openProject });
  };

  return (
    <View style={styles.form}>
      <View style={styles.card}>
        <TextField
          label={strings.newProject.code}
          value={code}
          onChangeText={onChangeCode}
          error={fieldMessage}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          returnKeyType="done"
          onSubmitEditing={submit}
        />
      </View>
      <Text style={styles.note}>{strings.newProject.joinNote}</Text>

      <View style={styles.footer}>
        {serverMessage ? (
          <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {serverMessage}
          </Text>
        ) : null}
        <Button label={strings.newProject.join} loading={join.isPending} onPress={submit} />
      </View>
    </View>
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
  form: {
    flexGrow: 1,
    gap: space.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.xl,
  },
  note: {
    ...type.body,
    color: colors.muted,
  },
  footer: {
    marginTop: 'auto',
    gap: space.md,
  },
  error: {
    ...type.label,
    color: colors.error,
  },
});
