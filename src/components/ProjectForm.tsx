import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { DateField } from '@/components/DateField';
import { TextField } from '@/components/TextField';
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

        <DateField
          label={strings.newProject.dueDate}
          value={values.dueDate}
          onChange={(date) => change('dueDate', date)}
          placeholder={strings.newProject.chooseDate}
          clearLabel={strings.newProject.clearDate}
        />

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
