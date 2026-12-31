import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, space, type } from '@/theme';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  icon?: LucideIcon;
  // Fill of the option when active. Must be a light color; defaults to primary.
  activeColor?: string;
};

type SegmentedProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  return (
    <View accessibilityRole="tablist" style={styles.box}>
      {options.map(({ value: optionValue, label, icon: Icon, activeColor = colors.primary }) => {
        const active = optionValue === value;
        const color = active ? colors.ink : colors.text;

        return (
          <Pressable
            key={optionValue}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(optionValue)}
            style={[styles.option, active && { backgroundColor: activeColor }]}
          >
            {Icon ? <Icon size={22} strokeWidth={2} color={color} /> : null}
            <Text style={[type.item, { color }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.button,
    padding: space.xs,
  },
  option: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.field,
  },
});
