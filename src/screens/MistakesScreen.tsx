/**
 * Mistakes — spaced-repetition review queue (questions due today or
 * overdue) plus the full list of missed questions, and the Flagged
 * section. Re-quiz due questions in practice mode; each correct
 * re-answer pushes the next review further out (1 → 3 → 7 days).
 */
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { loadContent, questionsForTest } from '../content/loader';
import { dueMistakes, useAppStore } from '../store';
import { getTheme, spacing, type } from '../theme';
import { QuestionCard } from '../components/QuestionCard';
import { Card, PrimaryButton, SectionTitle } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

export default function MistakesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  const mistakes = useAppStore((s) => s.mistakes);
  const flaggedIds = useAppStore((s) => s.flaggedIds);
  const content = loadContent();

  const byId = new Map(content.questions.map((q) => [q.id, q]));
  const due = dueMistakes(mistakes)
    .map((id) => byId.get(id))
    .filter((q): q is NonNullable<typeof q> => q !== undefined);
  const allMissed = Object.keys(mistakes)
    .map((id) => byId.get(id))
    .filter((q): q is NonNullable<typeof q> => q !== undefined);
  const flagged = flaggedIds
    .map((id) => byId.get(id))
    .filter((q): q is NonNullable<typeof q> => q !== undefined);

  const [reviewing, setReviewing] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const current = due[reviewIndex] ?? null;

  const indexInTest = (id: string) => {
    const q = byId.get(id);
    if (!q) return 0;
    return questionsForTest(content, q.test).findIndex((b) => b.id === id);
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Mistakes</Text>

      {reviewing && current ? (
        <>
          <Text style={[styles.body, { color: theme.muted }]}>
            Review {reviewIndex + 1} of {due.length} due today
          </Text>
          <QuestionCard
            key={current.id}
            question={current}
            mode="practice"
            theme={theme}
            indexInTest={indexInTest(current.id)}
            onLockedPress={() => navigation.navigate('Paywall')}
          />
          <PrimaryButton
            label={reviewIndex + 1 >= due.length ? 'Finish review' : 'Next due question'}
            onPress={() => {
              if (reviewIndex + 1 >= due.length) {
                setReviewing(false);
                setReviewIndex(0);
              } else {
                setReviewIndex(reviewIndex + 1);
              }
            }}
            theme={theme}
          />
        </>
      ) : (
        <>
          <SectionTitle theme={theme}>Due for review ({due.length})</SectionTitle>
          {due.length === 0 ? (
            <Text style={[styles.body, { color: theme.muted }]}>
              Nothing due today. Wrong answers come back tomorrow, then in 3 days, then 7 days
              after each correct re-answer.
            </Text>
          ) : (
            <>
              <Text style={[styles.body, { color: theme.muted }]}>
                {due.length} question{due.length === 1 ? '' : 's'} due today or overdue.
              </Text>
              <PrimaryButton
                label="Start review"
                onPress={() => {
                  setReviewIndex(0);
                  setReviewing(true);
                }}
                theme={theme}
                style={{ marginVertical: spacing.sm }}
              />
            </>
          )}

          <SectionTitle theme={theme}>All missed ({allMissed.length})</SectionTitle>
          {allMissed.length === 0 ? (
            <Text style={[styles.body, { color: theme.muted }]}>
              No mistakes yet — answer a question wrong in Practice or a mock exam and it lands here.
            </Text>
          ) : (
            allMissed.map((q) => {
              const entry = mistakes[q.id];
              return (
                <Card key={q.id} theme={theme} style={{ marginBottom: spacing.sm }}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{q.stem}</Text>
                  <Text style={[styles.body, { color: theme.muted }]}>
                    {q.area} · next review {entry?.nextReview ?? '—'} · streak{' '}
                    {entry?.streak ?? 0}
                  </Text>
                </Card>
              );
            })
          )}

          <SectionTitle theme={theme}>Flagged ({flagged.length})</SectionTitle>
          {flagged.length === 0 ? (
            <Text style={[styles.body, { color: theme.muted }]}>
              Flag any question you think is wrong (the ⚑ button under every question). Flagged
              questions are listed here so you can report them after launch.
            </Text>
          ) : (
            flagged.map((q) => (
              <Card key={q.id} theme={theme} style={{ marginBottom: spacing.sm }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{q.stem}</Text>
                <Text style={[styles.body, { color: theme.muted }]}>
                  {q.id} · {q.area} · {q.citation}
                </Text>
              </Card>
            ))
          )}
        </>
      )}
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
    fontSize: type.body,
    fontWeight: '600',
    lineHeight: type.body * 1.5,
    marginBottom: spacing.xs,
  },
});
