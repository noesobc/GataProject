import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { formatFieldDate, parseDateString, toDateString } from '@/features/dates';
import {
  cleanProject,
  validateProject,
  type ProjectColor,
  type ProjectFieldErrors,
  type ProjectFormValues,
  type ProjectInput,
} from '@/features/projects/validation';
import { strings } from '@/strings';
import { colors, projectColors, radius, space, type } from '@/theme';

type ProjectFormProps = {
  initialValues?: ProjectFormValues;
  submitLabel: string;
  // Muted sentence between the fields and the button.
  note?: string;
  loading: boolean;
  serverError?: string;
  onSubmit: (input: ProjectInput) => void;
  // Called when any field changes, so the screen can clear a server error.
  onEdit?: () => void;
};

const emptyValues: ProjectFormValues = { name: '', description: '', dueDate: null, color: 'sky' };
const colorKeys = Object.keys(projectColors) as ProjectColor[];

// Create and edit share this form: name, description, due date and color.
export function ProjectForm({ initialValues = emptyValues, submitLabel, note, loading, serverError, onSubmit, onEdit }: ProjectFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ProjectFieldErrors>({});

  const change = <K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (key === 'name' || key === 'description') setErrors((current) => ({ ...current, [key]: undefined }));
    onEdit?.();
  };

  const submit = () => {
    if (loading) return;
    const found = validateProject(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSubmit(cleanProject(values));
  };

  const pickDate = () => {
    DateTimePickerAndroid.open({
      value: values.dueDate ? parseDateString(values.dueDate) : new Date(),
      mode: 'date',
      onValueChange: (_event, date) => change('dueDate', toDateString(date)),
    });
  };

  return (
    <View style={styles.form}>
      <View style={styles.card}>
        <TextField
          label={strings.newProject.name}
          value={values.name}
          onChangeText={(text) => change('name', text)}
          error={errors.name ? strings.fieldErrors[errors.name] : undefined}
          autoCapitalize="sentences"
          returnKeyType="done"
        />
        <TextField
          label={strings.newProject.description}
          value={values.description}
          onChangeText={(text) => change('description', text)}
          error={errors.description ? strings.fieldErrors[errors.description] : undefined}
          autoCapitalize="sentences"
          returnKeyType="done"
        />

        <View style={styles.field}>
          <Text style={styles.label}>{strings.newProject.dueDate}</Text>
          <View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${strings.newProject.dueDate}: ${
                values.dueDate ? formatFieldDate(values.dueDate) : strings.newProject.chooseDate
              }`}
              onPress={pickDate}
              style={[styles.dateInput, values.dueDate ? styles.dateInputWithClear : null]}
            >
              <Text style={[type.body, { color: values.dueDate ? colors.text : colors.muted }]}>
                {values.dueDate ? formatFieldDate(values.dueDate) : strings.newProject.chooseDate}
              </Text>
            </Pressable>
            {values.dueDate ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.newProject.clearDate}
                onPress={() => change('dueDate', null)}
                style={styles.clear}
              >
                <X size={22} strokeWidth={2} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>{strings.newProject.color}</Text>
          <View accessibilityRole="radiogroup" style={styles.colors}>
            {colorKeys.map((key) => {
              const selected = values.color === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="radio"
                  accessibilityLabel={strings.newProject.colorNames[key]}
                  accessibilityState={{ checked: selected }}
                  onPress={() => change('color', key)}
                  style={[styles.swatch, selected && styles.swatchSelected]}
                >
                  <View style={[styles.swatchFill, { backgroundColor: projectColors[key] }]} />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {note ? <Text style={styles.note}>{note}</Text> : null}

      <View style={styles.footer}>
        {serverError ? (
          <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {serverError}
          </Text>
        ) : null}
        <Button label={submitLabel} loading={loading} onPress={submit} />
      </View>
    </View>
  );
}

const FIELD_HEIGHT = 52;
const CLEAR_SIZE = 48;
const CLEAR_INSET = (FIELD_HEIGHT - CLEAR_SIZE) / 2;
const SWATCH_SIZE = 52;

const styles = StyleSheet.create({
  form: {
    flexGrow: 1,
    gap: space.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.xl,
  },
  field: {
    gap: space.sm,
  },
  label: {
    ...type.label,
    color: colors.text,
  },
  dateInput: {
    height: FIELD_HEIGHT,
    borderRadius: radius.field,
    backgroundColor: colors.raised,
    // Same invisible 2 px border as TextField, so the text lines up with the other fields.
    borderWidth: 2,
    borderColor: colors.raised,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
  },
  dateInputWithClear: {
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
  colors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
  },
  // The selected color gets a ring, so the choice does not depend on color alone.
  swatch: {
    width: SWATCH_SIZE,
    height: SWATCH_SIZE,
    borderRadius: radius.field,
    borderWidth: 3,
    borderColor: 'transparent',
    padding: 3,
  },
  swatchSelected: {
    borderColor: colors.text,
  },
  swatchFill: {
    flex: 1,
    borderRadius: radius.pill,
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
