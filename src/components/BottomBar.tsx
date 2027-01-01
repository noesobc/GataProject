import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, space, type } from '@/theme';

export type BottomBarItem = {
  key: string;
  label: string;
  icon: LucideIcon;
};

type BottomBarProps = {
  items: readonly BottomBarItem[];
  activeKey: string;
  onSelect: (key: string) => void;
};

export function BottomBar({ items, activeKey, onSelect }: BottomBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View accessibilityRole="tablist" style={[styles.bar, { paddingBottom: insets.bottom + space.sm }]}>
      {items.map(({ key, label, icon: Icon }) => {
        const active = key === activeKey;

        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(key)}
            style={styles.item}
          >
            {/* Never flattened: a flattened view that gets its fill later loses the rounded corners on Android. */}
            <View collapsable={false} style={[styles.iconBlock, active && styles.iconBlockActive]}>
              <Icon size={22} strokeWidth={2} color={active ? colors.ink : colors.muted} />
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingTop: space.md,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    gap: space.xs,
  },
  iconBlock: {
    width: 56,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBlockActive: {
    backgroundColor: colors.primary,
  },
  label: {
    ...type.meta,
    color: colors.muted,
  },
  labelActive: {
    fontFamily: fonts.strong,
    color: colors.text,
  },
});
