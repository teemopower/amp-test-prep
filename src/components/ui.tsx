/**
 * Shared small UI primitives. One primary action per screen, generous
 * spacing, minimum 48dp tap targets (see src/theme.ts).
 */
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { MIN_TAP_TARGET, spacing, type ThemePalette } from '../theme';

export function PrimaryButton({
  label,
  onPress,
  theme,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  theme: ThemePalette;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primary,
        { backgroundColor: disabled ? theme.muted : theme.accent, opacity: pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Text style={[styles.primaryLabel, { color: theme.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  theme,
  style,
}: {
  label: string;
  onPress: () => void;
  theme: ThemePalette;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondary,
        { borderColor: theme.border, backgroundColor: theme.surface, opacity: pressed ? 0.8 : 1 },
        style,
      ]}
    >
      <Text style={[styles.secondaryLabel, { color: theme.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({
  children,
  theme,
  style,
}: {
  children: React.ReactNode;
  theme: ThemePalette;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, style]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, theme }: { children: React.ReactNode; theme: ThemePalette }) {
  return <Text style={[styles.sectionTitle, { color: theme.text }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  primary: {
    alignItems: 'center',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: MIN_TAP_TARGET,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  primaryLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  secondary: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: 'center',
    minHeight: MIN_TAP_TARGET,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  secondaryLabel: {
    fontSize: 18,
    fontWeight: '600',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: spacing.md,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
});
