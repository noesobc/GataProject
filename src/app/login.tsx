import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { authErrorKey, type AuthErrorKey } from '@/features/auth/errors';
import { useSignIn, useSignUp } from '@/features/auth/useAuth';
import { validateSignIn, validateSignUp, type AuthField, type FieldErrors } from '@/features/auth/validation';
import { strings } from '@/strings';
import { colors, projectColors, radius, space, type } from '@/theme';

type Mode = 'signIn' | 'signUp';

// Decorative progress blocks in the top half, as in 01-login.png.
const BARS = [
  { height: 44, kind: 'done' },
  { height: 72, kind: 'done' },
  { height: 56, kind: 'done' },
  { height: 100, kind: 'done' },
  { height: 84, kind: 'done' },
  { height: 108, kind: 'doing' },
  { height: 64, kind: 'doing' },
  { height: 92, kind: 'todo' },
  { height: 52, kind: 'todo' },
] as const;

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const signIn = useSignIn();
  const signUp = useSignUp();

  const [mode, setMode] = useState<Mode>('signIn');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);

  const pending = signIn.isPending || signUp.isPending;
  const isSignUp = mode === 'signUp';

  const edit = (field: AuthField, setValue: (value: string) => void) => (value: string) => {
    setValue(value);
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setServerError(null);
  };

  const switchMode = () => {
    setMode(isSignUp ? 'signIn' : 'signUp');
    setFieldErrors({});
    setServerError(null);
  };

  const submit = () => {
    if (pending) return;
    const errors = isSignUp ? validateSignUp({ name, email, password }) : validateSignIn({ email, password });
    setFieldErrors(errors);
    setServerError(null);
    if (Object.keys(errors).length > 0) return;

    const onError = (error: unknown) => setServerError(authErrorKey(error));
    if (isSignUp) signUp.mutate({ name, email, password }, { onError });
    else signIn.mutate({ email, password }, { onError });
  };

  const fieldError = (field: AuthField) => {
    const error = fieldErrors[field];
    return error ? strings.fieldErrors[error] : undefined;
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView
        bounces={false}
        overScrollMode="never"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={[styles.hero, { paddingTop: insets.top + space.xxxl }]}>
          <Text style={styles.appName}>{strings.login.appName}</Text>
          <Text style={styles.tagline}>{strings.login.tagline}</Text>
          <View style={styles.bars} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {BARS.map((bar, index) => (
              <View key={index} style={[styles.bar, barStyles[bar.kind], { height: bar.height }]} />
            ))}
          </View>
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xxl }]}>
          <Text style={styles.title} accessibilityRole="header">
            {isSignUp ? strings.login.signUpTitle : strings.login.title}
          </Text>

          {isSignUp ? (
            <TextField
              label={strings.login.name}
              value={name}
              onChangeText={edit('name', setName)}
              error={fieldError('name')}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              returnKeyType="next"
            />
          ) : null}
          <TextField
            label={strings.login.email}
            value={email}
            onChangeText={edit('email', setEmail)}
            error={fieldError('email')}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />
          {/* Keyed by mode so the password is hidden again when switching between sign-in and sign-up. */}
          <TextField
            key={mode}
            label={strings.login.password}
            value={password}
            onChangeText={edit('password', setPassword)}
            error={fieldError('password')}
            passwordToggle
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            textContentType={isSignUp ? 'newPassword' : 'password'}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={submit}
          />

          {serverError ? (
            <Text style={styles.serverError} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {strings.authErrors[serverError]}
            </Text>
          ) : null}

          <View style={styles.submit}>
            <Button
              label={isSignUp ? strings.login.signUpSubmit : strings.login.submit}
              loading={pending}
              onPress={submit}
            />
          </View>

          <View style={styles.switch}>
            <Text style={styles.switchText}>{isSignUp ? strings.login.haveAccount : strings.login.noAccount}</Text>
            <Pressable accessibilityRole="button" disabled={pending} onPress={switchMode} style={styles.switchButton}>
              <Text style={styles.switchLink}>{isSignUp ? strings.login.signInLink : strings.login.createOne}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const barStyles = StyleSheet.create({
  done: { backgroundColor: colors.ink },
  doing: { backgroundColor: colors.doing },
  todo: { borderWidth: 2, borderColor: colors.ink },
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flexGrow: 1,
  },
  hero: {
    flexGrow: 1,
    backgroundColor: projectColors.lilac,
    paddingHorizontal: space.xl,
    // Leaves room for the sheet, which overlaps the hero by its corner radius.
    paddingBottom: radius.sheet + space.xl,
    gap: space.md,
  },
  appName: {
    ...type.number,
    color: colors.ink,
  },
  tagline: {
    ...type.body,
    color: colors.ink,
    maxWidth: 280,
  },
  bars: {
    marginTop: 'auto',
    paddingTop: space.xxl,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
  },
  bar: {
    flex: 1,
    borderRadius: radius.pill,
  },
  sheet: {
    marginTop: -radius.sheet,
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    gap: space.lg,
  },
  title: {
    ...type.header,
    color: colors.text,
  },
  serverError: {
    ...type.label,
    color: colors.error,
  },
  submit: {
    marginTop: space.sm,
  },
  switch: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchText: {
    ...type.body,
    color: colors.muted,
  },
  switchButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  switchLink: {
    ...type.body,
    fontFamily: type.label.fontFamily,
    color: colors.text,
    textDecorationLine: 'underline',
  },
});
