/**
 * Home — pick a test. Each card shows the readiness gauge (honest: %
 * of the bank answered correctly at least once) and the free-vs-Pro
 * status for that test.
 */
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { loadContent, questionsForTest } from '../content/loader';
import { FREE_QUESTIONS_PER_TEST, TEST_IDS, TEST_LABELS, type TestId } from '../content/types';
import { readinessForTest, useAppStore } from '../store';
import { getTheme, spacing, type } from '../theme';
import { Card, PrimaryButton, SectionTitle } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  const isPro = useAppStore((s) => s.isPro);
  const progress = useAppStore((s) => s.progress);
  const setTheme = useAppStore((s) => s.setTheme);
  const content = loadContent();

  const readiness = (test: TestId) =>
    readinessForTest(
      progress,
      questionsForTest(content, test).map((q) => q.id),
    );

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>A&P Test Prep</Text>
      <Text style={[styles.subtitle, { color: theme.muted }]}>
        FAA mechanic — General, Airframe & Powerplant
      </Text>

      {content.hasSamples && (
        <Card theme={theme} style={{ marginBottom: spacing.md }}>
          <Text style={[styles.note, { color: theme.warning }]}>
            Sample content: the real question bank isn&apos;t loaded yet, so you&apos;re seeing 2
            sample questions per test.
          </Text>
        </Card>
      )}

      <SectionTitle theme={theme}>Pick a test</SectionTitle>
      {TEST_IDS.map((test) => {
        const count = content.counts[test];
        const ready = readiness(test);
        return (
          <Card key={test} theme={theme} style={{ marginBottom: spacing.md }}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{TEST_LABELS[test]}</Text>
            <Text style={[styles.body, { color: theme.muted }]}>
              {count} question{count === 1 ? '' : 's'} in bank
              {content.sources[test] === 'sample' ? ' (sample)' : ''}
            </Text>
            <View style={[styles.gaugeTrack, { backgroundColor: theme.surfaceMuted }]}>
              <View
                style={[styles.gaugeFill, { width: `${ready}%`, backgroundColor: theme.accent }]}
              />
            </View>
            <Text style={[styles.body, { color: theme.text }]}>Readiness: {ready}%</Text>
            <Text style={[styles.body, { color: theme.muted }]}>
              {isPro
                ? 'Pro — full bank unlocked'
                : count <= FREE_QUESTIONS_PER_TEST
                  ? `Free: first ${FREE_QUESTIONS_PER_TEST} questions — whole bank free so far`
                  : `Free: first ${FREE_QUESTIONS_PER_TEST} questions · ${count - FREE_QUESTIONS_PER_TEST} locked behind Pro`}
            </Text>
            {!isPro && (
              <PrimaryButton
                label="Unlock Full Access — $29.99"
                onPress={() => navigation.navigate('Paywall')}
                theme={theme}
                style={{ marginTop: spacing.sm }}
              />
            )}
          </Card>
        );
      })}

      <SectionTitle theme={theme}>Appearance</SectionTitle>
      <Card theme={theme}>
        <PrimaryButton
          label={theme.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onPress={() => setTheme(theme.mode === 'dark' ? 'light' : 'dark')}
          theme={theme}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: type.body,
    lineHeight: type.body * 1.5,
    marginBottom: spacing.lg,
  },
  note: {
    fontSize: type.body,
    lineHeight: type.body * 1.5,
  },
  cardTitle: {
    fontSize: type.heading,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  body: {
    fontSize: type.body,
    lineHeight: type.body * 1.5,
    marginBottom: spacing.xs,
  },
  gaugeTrack: {
    borderRadius: 8,
    height: 14,
    marginVertical: spacing.sm,
    overflow: 'hidden',
  },
  gaugeFill: {
    height: '100%',
  },
});
