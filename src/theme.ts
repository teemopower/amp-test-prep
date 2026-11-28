/**
 * Theme — readability-first for long study sessions (2026 redesign).
 *
 * Warm paper ground (never harsh pure white), near-black ink, one cobalt
 * accent for actions. Green only ever means "correct", coral only "wrong".
 * Reading text (questions, options, explanations) is Literata, a serif made
 * for long on-screen reading; UI text is Manrope.
 *
 * Dark mode is a warm dark (#161513 / #EDE8DF), not a cold blue-black.
 * The user picks mode and text size; both persist in settings (store.ts).
 */

export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  mode: ThemeMode;
  background: string;
  surface: string;
  /** Tracks, chips, segmented-control wells. */
  surfaceMuted: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  onSuccess: string;
  danger: string;
  dangerSoft: string;
  onDanger: string;
  warning: string;
}

export const lightTheme: ThemePalette = {
  mode: 'light',
  background: '#F7F3EA',
  surface: '#FFFDF8',
  surfaceMuted: '#EFE9DC',
  text: '#17171A',
  muted: '#66625A',
  border: '#E7E0D2',
  accent: '#2F45D3',
  accentSoft: '#E6E9FB',
  onAccent: '#FFFFFF',
  success: '#1B7F52',
  successSoft: '#E2F2E9',
  onSuccess: '#FFFFFF',
  danger: '#C2412F',
  dangerSoft: '#FBE5E1',
  onDanger: '#FFFFFF',
  warning: '#8A5A00',
};

export const darkTheme: ThemePalette = {
  mode: 'dark',
  background: '#161513',
  surface: '#201E1B',
  surfaceMuted: '#2A2723',
  text: '#EDE8DF',
  muted: '#A69E90',
  border: '#34302A',
  accent: '#9AA8FF',
  accentSoft: '#262B4A',
  onAccent: '#141526',
  success: '#6FCF9B',
  successSoft: '#1E2F25',
  onSuccess: '#10241A',
  danger: '#F08A7B',
  dangerSoft: '#3A221E',
  onDanger: '#2A1310',
  warning: '#F2C94C',
};

export function getTheme(mode: ThemeMode): ThemePalette {
  return mode === 'dark' ? darkTheme : lightTheme;
}

/** Font family names as registered in App.tsx (one family per weight on Android). */
export const fonts = {
  read: 'Literata_400Regular',
  readMedium: 'Literata_500Medium',
  readSemi: 'Literata_600SemiBold',
  ui: 'Manrope_500Medium',
  uiSemi: 'Manrope_600SemiBold',
  uiBold: 'Manrope_700Bold',
  uiHeavy: 'Manrope_800ExtraBold',
} as const;

/** Text sizes the user can pick (Progress → Text size). */
export const TEXT_SCALES = [0.9, 1, 1.15, 1.3] as const;
export type TextScale = (typeof TEXT_SCALES)[number];

/** Reading sizes, scaled by the user's text size. UI chrome stays fixed. */
export function readingType(scale: number) {
  return {
    stem: Math.round(21 * scale),
    option: Math.round(17 * scale),
    explanation: Math.round(16 * scale),
    lineHeight: 1.6,
  };
}

/** Fixed UI type scale. */
export const type = {
  title: 30,
  heading: 20,
  body: 16,
  small: 14,
  caption: 13,
} as const;

/** Spacing scale (dp). Generous by design. */
export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
} as const;

/** Minimum tap target (dp) — every tappable control must be >= this. */
export const MIN_TAP_TARGET = 48;
