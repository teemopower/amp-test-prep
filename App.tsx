/**
 * A&P Test Prep — FAA Mechanic. Expo app (SDK 58) for Android and iPhone.
 *
 * Startup: load fonts and any previously downloaded question bank, then show
 * the app. A check for new questions runs in the background (content only —
 * see src/content/remote.ts). Payments configure in the background and never
 * block startup.
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
// Per-weight imports: the package index would bundle every weight (~4 MB).
import { Literata_400Regular } from '@expo-google-fonts/literata/400Regular';
import { Literata_500Medium } from '@expo-google-fonts/literata/500Medium';
import { Literata_600SemiBold } from '@expo-google-fonts/literata/600SemiBold';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { loadContent } from './src/content/loader';
import { checkForContentUpdate, loadCachedContent } from './src/content/remote';
import { configurePayments } from './src/payments';
import { getTheme } from './src/theme';
import { useAppStore } from './src/store';

export default function App() {
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  const [fontsLoaded, fontError] = useFonts({
    Literata_400Regular,
    Literata_500Medium,
    Literata_600SemiBold,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });
  const [contentReady, setContentReady] = useState(false);

  useEffect(() => {
    const bundled = loadContent();
    if (bundled.errors.length > 0) console.warn(`[app] ${bundled.errors.length} content error(s) in the bundled bank.`);
    loadCachedContent()
      .finally(() => setContentReady(true))
      .then(() => checkForContentUpdate())
      .catch(() => undefined);
    configurePayments().catch((error) => console.warn('[app] payments configure failed:', error));
  }, []);

  // Fonts that fail to load fall back to the system font rather than blocking the app.
  if ((!fontsLoaded && !fontError) || !contentReady) {
    return <View style={{ flex: 1, backgroundColor: theme.background }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <AppNavigator />
    </SafeAreaProvider>
  );
}
