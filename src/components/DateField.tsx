import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { X } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatFieldDate, parseDateString, toDateString } from '@/features/dates';
import { colors, radius, space, type } from '@/theme';

type DateFieldProps = {
  label: string;
  // "YYYY-MM-DD" or null.
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder: string;
  // Accessibility label of the button that removes the date.
  clearLabel: string;
};

// Looks like a TextField and opens the Android date picker. The X removes the date.
export function DateField({ label, value, onChange, placeholder, clearLabel }: DateFieldProps) {
  const pick = () => {
    DateTimePickerAndroid.open({
      value: value ? parseDateString(value) : new Date(),
      mode: 'date',
      onValueChange: (_event, date) => onChange(toDateString(date)),
    });
  };

  const shown = value ? formatFieldDate(value) : placeholder;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${shown}`}
          onPress={pick}
          style={[styles.input, value ? styles.inputWithClear : null]}
        >
          <Text style={[type.body, { color: value ? colors.text : colors.muted }]}>{shown}</Text>
        </Pressable>
        {value ? (
          <Pressable accessibilityRole="button" accessibilityLabel={clearLabel} onPress={() => onChange(null)} style={styles.clear}>
            <X size={22} strokeWidth={2} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const FIELD_HEIGHT = 52;
const CLEAR_SIZE = 48;
const CLEAR_INSET = (FIELD_HEIGHT - CLEAR_SIZE) / 2;

const styles = StyleSheet.create({
  field: {
    gap: space.sm,
  },
  label: {
    ...type.label,
    color: colors.text,
  },
  input: {
    height: FIELD_HEIGHT,
    borderRadius: radius.field,
    backgroundColor: colors.raised,
    // Same invisible 2 px border as TextField, so the text lines up with the other fields.
    borderWidth: 2,
    borderColor: colors.raised,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
  },
  inputWithClear: {
    paddingRight: CLEAR_SIZE + CLEAR_INSET,
  },
  clear: {
    position: 'absolute',
    top: CLEAR_INSET,
    right: CLEAR_INSET,
    width: CLEAR_SIZE,
    height: CLEAR_SIZE,
    borderRadius: radius.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
