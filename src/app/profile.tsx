import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { ListState } from '@/components/ListState';
import { TextField } from '@/components/TextField';
import { avatarColor } from '@/features/auth/avatarColor';
import { useCurrentUser } from '@/features/auth/session';
import { useSignOut } from '@/features/auth/useAuth';
import { useProfile, useUpdateProfileName, type Profile } from '@/features/auth/useProfile';
import { validateName, type FieldError } from '@/features/auth/validation';
import { loadErrorMessage } from '@/features/errors';
import { strings } from '@/strings';
import { colors, radius, space, type } from '@/theme';

export default function ProfileScreen() {
  const user = useCurrentUser();
  // Briefly null after signing out, until the route guard closes this screen.
  if (!user) return null;
  return <ProfileContent userId={user.id} email={user.email ?? ''} />;
}

function ProfileContent({ userId, email }: { userId: string; email: string }) {
  const profile = useProfile(userId);
  const signOut = useSignOut();

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <IconButton icon={ChevronLeft} accessibilityLabel={strings.common.back} onPress={goBack} />
            <Text style={styles.title} accessibilityRole="header">
              {strings.profile.title}
            </Text>
          </View>

          {profile.isPending ? <ListState state="loading" /> : null}
          {profile.isError ? (
            <ListState
              state="error"
              title={strings.profile.loadErrorTitle}
              message={loadErrorMessage(profile.error)}
              onRetry={() => profile.refetch()}
            />
          ) : null}
          {profile.data ? <ProfileForm profile={profile.data} email={email} /> : null}

          <View style={styles.footer}>
            {signOut.isError ? (
              <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
                {strings.profile.logOutError}
              </Text>
            ) : null}
            <Button
              label={strings.profile.logOut}
              variant="secondary"
              loading={signOut.isPending}
              onPress={() => signOut.mutate()}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ProfileForm({ profile, email }: { profile: Profile; email: string }) {
  const update = useUpdateProfileName(profile.id);
  const [name, setName] = useState(profile.name);
  const [nameError, setNameError] = useState<FieldError | undefined>();

  const onChangeName = (value: string) => {
    setName(value);
    setNameError(undefined);
    update.reset();
  };

  const save = () => {
    if (update.isPending) return;
    const error = validateName(name);
    setNameError(error);
    if (error) return;
    update.mutate(name, { onSuccess: (saved) => setName(saved.name) });
  };

  return (
    <View style={styles.form}>
      <View style={styles.avatar}>
        <Avatar name={profile.name} color={avatarColor(profile.id)} size={128} />
      </View>

      <View style={styles.card}>
        <TextField
          label={strings.profile.name}
          value={name}
          onChangeText={onChangeName}
          error={nameError ? strings.fieldErrors[nameError] : undefined}
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={save}
        />
        <View style={styles.emailBlock}>
          <Text style={styles.label}>{strings.profile.email}</Text>
          <Text style={styles.email} selectable>
            {email}
          </Text>
        </View>
      </View>

      <Button label={strings.profile.save} loading={update.isPending} onPress={save} />

      {update.isSuccess ? (
        <Text style={styles.saved} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {strings.profile.saved}
        </Text>
      ) : null}
      {update.isError ? (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {strings.profile.saveError}
        </Text>
      ) : null}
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
  },
  form: {
    gap: space.xl,
  },
  avatar: {
    alignItems: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.xl,
  },
  emailBlock: {
    gap: space.sm,
  },
  label: {
    ...type.label,
    color: colors.text,
  },
  email: {
    ...type.body,
    color: colors.muted,
  },
  saved: {
    ...type.label,
    color: colors.text,
    textAlign: 'center',
  },
  error: {
    ...type.label,
    color: colors.error,
  },
  footer: {
    marginTop: 'auto',
    gap: space.md,
  },
});
