/**
 * Study — browse by ACS area within a test. Tap an area to see its
 * questions with the answer + explanation + citation shown (study mode).
 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { areasForTest, loadContent, questionsForArea, questionsForTest } from '../content/loader';
import { TEST_IDS, TEST_LABELS, type TestId } from '../content/types';
import { useAppStore } from '../store';
import { getTheme, spacing, type } from '../theme';
import { QuestionCard } from '../components/QuestionCard';
import { SecondaryButton, SectionTitle } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

export default function StudyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  const content = loadContent();
  const [test, setTest] = useState<TestId>('general');
  const [area, setArea] = useState<string | null>(null);

  const areas = areasForTest(content, test);
  const questions = area ? questionsForArea(content, test, area) : [];
  const bank = questionsForTest(content, test);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Study</Text>

      <View style={styles.chips}>
        {TEST_IDS.map((t) => (
          <Pressable
            key={t}
            onPress={() => {
              setTest(t);
              setArea(null);
            }}
            style={[
              styles.chip,
              {
                backgroundColor: t === test ? theme.accent : theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <Text
              style={[styles.chipText, { color: t === test ? theme.onAccent : theme.text }]}
            >
              {TEST_LABELS[t]}
            </Text>
          </Pressable>
        ))}
      </View>

      {area === null ? (
        <>
          <SectionTitle theme={theme}>Areas — {TEST_LABELS[test]}</SectionTitle>
          {areas.length === 0 && (
            <Text style={[styles.body, { color: theme.muted }]}>No questions in this bank yet.</Text>
          )}
          {areas.map((a) => {
            const qs = questionsForArea(content, test, a);
            return (
              <Pressable
                key={a}
                onPress={() => setArea(a)}
                style={[styles.areaRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <Text style={[styles.areaName, { color: theme.text }]}>{a}</Text>
                <Text style={[styles.body, { color: theme.muted }]}>
                  {qs.length} question{qs.length === 1 ? '' : 's'} ›
                </Text>
              </Pressable>
            );
          })}
        </>
      ) : (
        <>
          <SecondaryButton label="← All areas" onPress={() => setArea(null)} theme={theme} />
          <Text style={[styles.areaHeading, { color: theme.text }]}>
            {area} — {questions.length} question{questions.length === 1 ? '' : 's'}
          </Text>
          {questions.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              mode="study"
              theme={theme}
              indexInTest={bank.findIndex((b) => b.id === q.id)}
              onLockedPress={() => navigation.navigate('Paywall')}
            />
          ))}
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  chipText: {
    fontSize: type.body,
    fontWeight: '700',
  },
  body: {
    fontSize: type.body,
    lineHeight: type.body * 1.5,
  },
  areaRow: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: spacing.sm,
    minHeight: 48,
    padding: spacing.md,
  },
  areaName: {
    fontSize: type.body,
    fontWeight: '700',
    marginBottom: 2,
  },
  areaHeading: {
    fontSize: type.heading,
    fontWeight: '700',
    marginVertical: spacing.md,
  },
});
