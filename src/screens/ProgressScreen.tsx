/**
 * Progress — readiness gauge per test, per-area accuracy bars, questions
 * answered counts, and settings (theme, timed mode, reset progress).
 */
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { areasForTest, loadContent, questionsForArea, questionsForTest } from '../content/loader';
import { TEST_IDS, TEST_LABELS, type TestId } from '../content/types';
import { accuracyForQuestions, readinessForTest, useAppStore } from '../store';
import { getTheme, spacing, type } from '../theme';
import { Card, PrimaryButton, SecondaryButton, SectionTitle } from '../components/ui';

export default function ProgressScreen() {
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  const progress = useAppStore((s) => s.progress);
  const settings = useAppStore((s) => s.settings);
  const setTheme = useAppStore((s) => s.setTheme);
  const setTimedMode = useAppStore((s) => s.setTimedMode);
  const resetProgress = useAppStore((s) => s.resetProgress);
  const content = loadContent();

  const totalAnswered = Object.values(progress).reduce((sum, p) => sum + p.seen, 0);
  const totalCorrect = Object.values(progress).reduce((sum, p) => sum + p.correct, 0);

  const gauge = (test: TestId) => {
    const ids = questionsForTest(content, test).map((q) => q.id);
    return readinessForTest(progress, ids);
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Progress</Text>

      <Card theme={theme} style={{ marginBottom: spacing.lg }}>
        <Text style={[styles.body, { color: theme.text }]}>
          {totalAnswered} question{totalAnswered === 1 ? '' : 's'} answered · {totalCorrect}{' '}
          correct
          {totalAnswered > 0 ? ` (${Math.round((totalCorrect / totalAnswered) * 100)}% accuracy)` : ''}
        </Text>
        <Text style={[styles.body, { color: theme.muted }]}>
          Readiness only climbs when you answer a question correctly — it never flatters.
        </Text>
      </Card>

      {TEST_IDS.map((test) => {
        const ready = gauge(test);
        return (
          <Card key={test} theme={theme} style={{ marginBottom: spacing.md }}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {TEST_LABELS[test]} — {ready}% ready
            </Text>
            <View style={[styles.gaugeTrack, { backgroundColor: theme.surfaceMuted }]}>
              <View
                style={[styles.gaugeFill, { width: `${ready}%`, backgroundColor: theme.accent }]}
              />
            </View>
            {areasForTest(content, test).map((areaName) => {
              const ids = questionsForArea(content, test, areaName).map((q) => q.id);
              const stats = accuracyForQuestions(progress, ids);
              return (
                <View key={areaName} style={styles.areaRow}>
                  <Text style={[styles.body, { color: theme.text }]}>{areaName}</Text>
                  <Text style={[styles.body, { color: theme.muted }]}>
                    {stats.accuracy === null
                      ? 'not attempted'
                      : `${Math.round(stats.accuracy * 100)}% · ${stats.correct}/${stats.answered}`}
                  </Text>
                  <View style={[styles.gaugeTrack, { backgroundColor: theme.surfaceMuted }]}>
                    <View
                      style={[
                        styles.gaugeFill,
                        {
                          width: `${(stats.accuracy ?? 0) * 100}%`,
                          backgroundColor: theme.accent,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </Card>
        );
      })}

      <SectionTitle theme={theme}>Settings</SectionTitle>
      <Card theme={theme}>
        <PrimaryButton
          label={theme.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onPress={() => setTheme(theme.mode === 'dark' ? 'light' : 'dark')}
          theme={theme}
        />
        <SecondaryButton
          label={`Timed practice: ${settings.timedMode ? 'ON' : 'OFF'}`}
          onPress={() => setTimedMode(!settings.timedMode)}
          theme={theme}
          style={{ marginTop: spacing.sm }}
        />
        <SecondaryButton
          label="Reset all progress"
          onPress={resetProgress}
          theme={theme}
          style={{ marginTop: spacing.sm }}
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
    marginBottom: spacing.md,
  },
  body: {
    fontSize: type.body,
    lineHeight: type.body * 1.5,
    marginBottom: spacing.xs,
  },
  cardTitle: {
    fontSize: type.heading,
    fontWeight: '700',
    marginBottom: spacing.sm,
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
  areaRow: {
    marginBottom: spacing.sm,
  },
});
