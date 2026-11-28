/**
 * Theme — readability-first for long study sessions.
 *
 * Warm paper background (NOT harsh pure white), dark ink text, base font
 * ~18px, question text 19–20px, lineHeight ~1.6x, generous spacing,
 * minimum tap target 48dp, one primary action per screen, minimal clutter.
 *
 * Dark mode is a warm dark (#161513), not a cold blue-black, so long
 * night sessions stay comfortable. The mode is persisted in settings
 * (see src/store.ts) — this module only defines the palettes.
 */

export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  mode: ThemeMode;
  /** Page background. */
  background: string;
  /** Card / surface background. */
  surface: string;
  /** Lower-emphasis surface (dividers, input backgrounds). */
  surfaceMuted: string;
  /** Primary text. */
  text: string;
  /** Secondary text. */
  muted: string;
  /** Borders and dividers. */
  border: string;
  /** Primary accent (buttons, active tab, correct answers). */
  accent: string;
  /** Text on a filled accent surface. */
  onAccent: string;
  /** Wrong-answer / danger. */
  danger: string;
  /** Warning / review-due. */
  warning: string;
  /** Success / correct. */
  success: string;
}

export const lightTheme: ThemePalette = {
  mode: 'light',
  background: '#FAF6EF',
  surface: '#FFFFFF',
  surfaceMuted: '#F1EBDD',
  text: '#1A1A18',
  muted: '#6B655A',
  border: '#DDD5C3',
  accent: '#1F5C46',
  onAccent: '#FFFFFF',
  danger: '#B3261E',
  warning: '#8A5A00',
  success: '#1F5C46',
};

export const darkTheme: ThemePalette = {
  mode: 'dark',
  background: '#161513',
  surface: '#221F1C',
  surfaceMuted: '#2E2A26',
  text: '#EDE8DF',
  muted: '#A79E90',
  border: '#3D3831',
  accent: '#7FBFA4',
  onAccent: '#122019',
  danger: '#F28B82',
  warning: '#F2C94C',
  success: '#7FBFA4',
};

export function getTheme(mode: ThemeMode): ThemePalette {
  return mode === 'dark' ? darkTheme : lightTheme;
}

/** Type scale. Base body text is ~18px; questions are 19–20px. */
export const type = {
  body: 18,
  question: 20,
  option: 18,
  small: 15,
  caption: 13,
  title: 24,
  heading: 20,
  /** Line height multiplier for running text (~1.6x). */
  lineHeightMultiplier: 1.6,
} as const;

/** Spacing scale (dp). Generous by design. */
export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** Minimum tap target (dp) — every tappable control must be >= this. */
export const MIN_TAP_TARGET = 48;
