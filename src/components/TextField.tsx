import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { strings } from '@/strings';
import { colors, radius, space, type } from '@/theme';

type TextFieldProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label: string;
  error?: string;
  // Hides the text and adds a button to show it. Replaces secureTextEntry.
  // The text starts hidden again whenever the field is mounted.
  passwordToggle?: boolean;
};

const TOGGLE_SIZE = 48;
// Inner width of the 2 px border, so the 48 x 48 button fits inside the 52 px field.
const TOGGLE_INSET = 2;

export function TextField({ label, error, passwordToggle = false, secureTextEntry, multiline = false, ...inputProps }: TextFieldProps) {
  const [visible, setVisible] = useState(false);
  const ToggleIcon = visible ? EyeOff : Eye;

  return (
    <View style={styles.container}>
      <Text style={[type.label, styles.label]}>{label}</Text>
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          secureTextEntry={passwordToggle ? !visible : secureTextEntry}
          multiline={multiline}
          style={[
            type.body,
            styles.input,
            multiline ? styles.multiline : styles.singleLine,
            passwordToggle && styles.inputWithToggle,
            error ? styles.inputError : null,
          ]}
          {...inputProps}
        />
        {passwordToggle ? (
          // A Pressable does not take focus on press, so the keyboard stays open.
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? strings.common.hidePassword : strings.common.showPassword}
            onPress={() => setVisible((current) => !current)}
            style={styles.toggle}
          >
            <ToggleIcon size={22} strokeWidth={2} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={[type.meta, styles.error]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space.sm,
  },
  label: {
    color: colors.text,
  },
  input: {
    borderRadius: radius.field,
    backgroundColor: colors.raised,
    borderWidth: 2,
    borderColor: colors.raised,
    paddingHorizontal: space.lg,
    color: colors.text,
  },
  singleLine: {
    height: 52,
  },
  // Grows with the text, starting at two field heights.
  multiline: {
    minHeight: 104,
    paddingVertical: space.md,
    textAlignVertical: 'top',
  },
  // Long text scrolls before reaching the button instead of running under it.
  inputWithToggle: {
    paddingRight: TOGGLE_SIZE + TOGGLE_INSET,
  },
  inputError: {
    borderColor: colors.error,
  },
  toggle: {
    position: 'absolute',
    top: TOGGLE_INSET,
    right: TOGGLE_INSET,
    width: TOGGLE_SIZE,
    height: TOGGLE_SIZE,
    borderRadius: radius.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: colors.error,
  },
});
