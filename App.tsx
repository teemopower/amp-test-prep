/**
 * A&P Test Prep — FAA Mechanic. Android-only Expo app (SDK 58).
 *
 * Entry point: renders the bottom-tab navigator. Content loads
 * synchronously from bundled local JSON (see src/content/loader.ts);
 * payments configure in the background and never block startup.
 */
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { loadContent } from './src/content/loader';
import { configurePayments } from './src/payments';
import { getTheme } from './src/theme';
import { useAppStore } from './src/store';

export default function App() {
  const themeMode = useAppStore((s) => s.settings.theme);
  const theme = getTheme(themeMode);

  useEffect(() => {
    const content = loadContent();
    if (content.errors.length > 0) {
      console.warn(`[app] ${content.errors.length} content error(s) — see loader report.`);
    }
    // Payments configure is best-effort: unconfigured until the
    // RevenueCat project + Play product + key exist (see src/payments.ts).
    // It must never crash startup.
    configurePayments().catch((error) => {
      console.warn('[app] payments configure failed:', error);
    });
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <AppNavigator />
    </SafeAreaProvider>
  );
}
