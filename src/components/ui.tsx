/**
 * Shared UI primitives for the 2026 redesign. One primary action per screen,
 * 48dp minimum tap targets, soft rounded surfaces, no emoji icons.
 */
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useAppStore } from '../store';
import { fonts, getTheme, MIN_TAP_TARGET, radius, spacing, type, type ThemePalette } from '../theme';

export function useTheme(): ThemePalette {
  return getTheme(useAppStore((s) => s.settings.theme));
}

/* ---------- Icons (stroke, 24px grid) ---------- */

const ICONS = {
  today: 'M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z',
  study: 'M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5zM12 6v13.5',
  exam: 'M12 5.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM12 9v4l2.5 2M9.5 3h5',
  progress: 'M5 20V11M12 20V5M19 20v-6',
  close: 'M6 6l12 12M18 6 6 18',
  flag: 'M5 21V4h11l-2 4 2 4H5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  chevron: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  info: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 11v6M12 7.5v.5',
  text: 'M4 19 9 5l5 14M6 14h6M15 19l3-8 3 8M16 16.5h4',
  calendar: 'M5 6h14v14H5zM5 10h14M9 4v4M15 4v4',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5',
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, color, size = 22, stroke = 1.9 }: { name: IconName; color: string; size?: number; stroke?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      <Path d={ICONS[name]} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/* ---------- Layout ---------- */

/** Full screen with safe-area padding. `scroll` for long pages; `bare` for focus-mode screens. */
export function Screen({
  children,
  scroll = true,
  contentStyle,
  footer,
}: {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[{ paddingBottom: spacing.xl }, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top }}>
      {body}
      {footer ? <View style={{ paddingBottom: Math.max(insets.bottom, spacing.md) }}>{footer}</View> : null}
    </View>
  );
}

export function Title({ children, right }: { children: string; right?: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.titleRow}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        {children}
      </Text>
      {right}
    </View>
  );
}

export function Eyebrow({ children, color, style }: { children: string; color?: string; style?: StyleProp<TextStyle> }) {
  const theme = useTheme();
  return <Text style={[styles.eyebrow, { color: color ?? theme.muted }, style]}>{children.toUpperCase()}</Text>;
}

export function Card({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'plain' | 'danger' | 'success' | 'accent' }) {
  const theme = useTheme();
  const bg =
    tone === 'danger' ? theme.dangerSoft : tone === 'success' ? theme.successSoft : tone === 'accent' ? theme.accent : theme.surface;
  const border = tone && tone !== 'plain' ? 'transparent' : theme.border;
  return <View style={[styles.card, { backgroundColor: bg, borderColor: border }, style]}>{children}</View>;
}

/* ---------- Controls ---------- */

type ButtonVariant = 'primary' | 'secondary' | 'ink' | 'ghost' | 'onAccent';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  style,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}) {
  const theme = useTheme();
  const palette: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: theme.accent, fg: theme.onAccent, border: theme.accent },
    secondary: { bg: theme.surface, fg: theme.text, border: theme.border },
    ink: { bg: theme.text, fg: theme.background, border: theme.text },
    ghost: { bg: 'transparent', fg: theme.text, border: 'transparent' },
    onAccent: { bg: theme.mode === 'dark' ? theme.onAccent : '#FFFFFF', fg: theme.mode === 'dark' ? theme.accent : theme.accent, border: 'transparent' },
  };
  const p = palette[variant];
  const big = variant !== 'ghost';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { minHeight: big ? 56 : MIN_TAP_TARGET, backgroundColor: p.bg, borderColor: p.border, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Text style={[styles.buttonLabel, { color: p.fg, fontSize: big ? 17 : 15 }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, color, active }: { icon: IconName; label: string; onPress: () => void; color?: string; active?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: active ? theme.accentSoft : 'transparent', opacity: pressed ? 0.6 : 1 }]}
    >
      <Icon name={icon} color={color ?? (active ? theme.accent : theme.text)} />
    </Pressable>
  );
}

/** Segmented control (e.g. test picker on Today). */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const theme = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.segment, { backgroundColor: theme.surfaceMuted }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segmentItem, on && [styles.segmentOn, { backgroundColor: theme.surface }]]}
          >
            <Text numberOfLines={1} style={{ fontFamily: on ? fonts.uiHeavy : fonts.uiSemi, fontSize: 14, color: on ? theme.text : theme.muted }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pill chips (e.g. test filter on Study). */
export function Chips<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const theme = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.lg }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.chip, { backgroundColor: on ? theme.text : theme.surface, borderColor: on ? theme.text : theme.border }]}
          >
            <Text style={{ fontFamily: on ? fonts.uiHeavy : fonts.uiBold, fontSize: 14, color: on ? theme.background : theme.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function ProgressBar({ value, color, height = 6, track }: { value: number; color?: string; height?: number; track?: string }) {
  const theme = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={{ height, borderRadius: height / 2, backgroundColor: track ?? theme.surfaceMuted, overflow: 'hidden' }}
    >
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height / 2, backgroundColor: color ?? theme.accent }} />
    </View>
  );
}

export function Ring({ value, size = 96, label }: { value: number; size?: number; label: string }) {
  const theme = useTheme();
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View accessible accessibilityLabel={label} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.surfaceMuted} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={theme.accent}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(c * pct) / 100} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 22, color: theme.text }}>{Math.round(pct)}%</Text>
    </View>
  );
}

/** A tappable list row: title, optional subtitle, chevron. */
export function Row({ title, subtitle, onPress, right, icon, tone }: { title: string; subtitle?: string; onPress?: () => void; right?: ReactNode; icon?: IconName; tone?: 'danger' }) {
  const theme = useTheme();
  const bg = tone === 'danger' ? theme.dangerSoft : theme.surface;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: bg, borderColor: tone ? 'transparent' : theme.border, opacity: pressed ? 0.75 : 1 }]}
    >
      {icon ? <Icon name={icon} color={theme.text} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 16, color: theme.text }}>{title}</Text>
        {subtitle ? <Text style={{ fontFamily: fonts.ui, fontSize: 13, lineHeight: 18, color: theme.muted }}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" color={tone === 'danger' ? theme.danger : theme.muted} size={20} /> : null)}
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: { fontFamily: fonts.uiHeavy, fontSize: type.title, letterSpacing: -0.6 },
  eyebrow: { fontFamily: fonts.uiBold, fontSize: type.caption, letterSpacing: 0.5 },
  card: { borderRadius: radius.xl, borderWidth: 1, padding: 18 },
  button: {
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonLabel: { fontFamily: fonts.uiHeavy },
  iconButton: { width: MIN_TAP_TARGET, height: MIN_TAP_TARGET, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 16, gap: 4 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  segmentOn: { elevation: 1, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  chip: { minHeight: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 14, borderRadius: radius.lg, borderWidth: 1 },
});
