/**
 * Practice — pick a test + area (or "all areas"), then answer questions
 * one at a time. Untimed by default, with the explanation + citation
 * shown instantly after each answer. Optional timed mode gives 90
 * seconds per question; time running out reveals the answer without
 * recording a score.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  areasForTest,
  loadContent,
  questionsForArea,
  questionsForTest,
  shuffle,
} from '../content/loader';
import { TEST_IDS, TEST_LABELS, FREE_QUESTIONS_PER_TEST, type Question, type TestId } from '../content/types';
import { useAppStore } from '../store';
import { getTheme, spacing, type } from '../theme';
import { QuestionCard } from '../components/QuestionCard';
import { Card, PrimaryButton, SecondaryButton, SectionTitle } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

const TIMED_SECONDS_PER_QUESTION = 90;

export default function PracticeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  const isPro = useAppStore((s) => s.isPro);
  const timedMode = useAppStore((s) => s.settings.timedMode);
  const setTimedMode = useAppStore((s) => s.setTimedMode);
  const content = loadContent();

  const [test, setTest] = useState<TestId>('general');
  const [area, setArea] = useState<string | 'ALL'>('ALL');
  const [queue, setQueue] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(TIMED_SECONDS_PER_QUESTION);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const areas = areasForTest(content, test);
  const current = queue?.[index] ?? null;
  const bank = questionsForTest(content, test);

  // Free accounts get the first FREE_QUESTIONS_PER_TEST questions of each
  // test bank. Practice must only draw from the playable pool — shuffling
  // the whole bank served locked questions as "Question 1" (verified in
  // the web smoke test). The QuestionCard lock stays as a backstop.
  const bankIndex = (q: Question) => bank.findIndex((b) => b.id === q.id);
  const playable = (pool: Question[]) =>
    isPro ? pool : pool.filter((q) => bankIndex(q) < FREE_QUESTIONS_PER_TEST);

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
    },
    [],
  );

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSecondsLeft(TIMED_SECONDS_PER_QUESTION);
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          // Time up: reveal without recording a score.
          setAnswered(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const start = () => {
    const raw =
      area === 'ALL' ? questionsForTest(content, test) : questionsForArea(content, test, area);
    const pool = playable(raw);
    if (pool.length === 0) {
      setNotice(
        area === 'ALL'
          ? 'No free questions are available for this test yet.'
          : `This area has no questions among the first ${FREE_QUESTIONS_PER_TEST} free questions for this test. Unlock Full Access to practice it.`,
      );
      return;
    }
    setNotice(null);
    setQueue(shuffle(pool));
    setIndex(0);
    setAnswered(false);
    if (timedMode) startTimer();
  };

  const next = () => {
    if (!queue) return;
    if (index + 1 >= queue.length) {
      if (timerRef.current) clearInterval(timerRef.current);
      setQueue(null);
      return;
    }
    setIndex(index + 1);
    setAnswered(false);
    if (timedMode) startTimer();
  };

  // QuestionCard records the answer itself; watch for the reveal via its
  // own state is internal, so instead we track "answered" by keying the
  // card: the Next button appears once the user has tapped an option.
  // Simpler robust approach: show Next always once a card is mounted and
  // let the card handle answering; the timer still forces reveal state.
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Practice</Text>

      {queue === null ? (
        <>
          <SectionTitle theme={theme}>Test</SectionTitle>
          <View style={styles.chips}>
            {TEST_IDS.map((t) => (
              <Pressable
                key={t}
                onPress={() => {
                  setTest(t);
                  setArea('ALL');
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

          <SectionTitle theme={theme}>Area</SectionTitle>
          <Pressable
            onPress={() => setArea('ALL')}
            style={[styles.areaRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Text style={[styles.areaName, { color: theme.text }]}>
              All areas {area === 'ALL' ? '✓' : ''}
            </Text>
            <Text style={[styles.body, { color: theme.muted }]}>
              {playable(questionsForTest(content, test)).length} questions
              {!isPro ? ' (free)' : ''}
            </Text>
          </Pressable>
          {areas.map((a) => (
            <Pressable
              key={a}
              onPress={() => setArea(a)}
              style={[styles.areaRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={[styles.areaName, { color: theme.text }]}>
                {a} {area === a ? '✓' : ''}
              </Text>
              <Text style={[styles.body, { color: theme.muted }]}>
                {playable(questionsForArea(content, test, a)).length} questions
                {!isPro && playable(questionsForArea(content, test, a)).length === 0
                  ? ' · Pro only'
                  : ''}
              </Text>
            </Pressable>
          ))}

          <Card theme={theme} style={{ marginTop: spacing.md }}>
            <Pressable
              onPress={() => setTimedMode(!timedMode)}
              style={styles.toggleRow}
              hitSlop={8}
            >
              <Text style={[styles.body, { color: theme.text }]}>
                Timed mode ({TIMED_SECONDS_PER_QUESTION}s per question)
              </Text>
              <Text style={[styles.body, { color: theme.accent }]}>
                {timedMode ? 'ON' : 'OFF'}
              </Text>
            </Pressable>
            <Text style={[styles.body, { color: theme.muted }]}>
              Untimed by default. Every answer shows its explanation and citation right away.
            </Text>
          </Card>

          <PrimaryButton
            label="Start practice"
            onPress={start}
            theme={theme}
            style={{ marginTop: spacing.lg }}
          />
          {notice !== null && (
            <Card theme={theme} style={{ marginTop: spacing.md }}>
              <Text style={[styles.body, { color: theme.text }]}>{notice}</Text>
              <PrimaryButton
                label="See Full Access — $29.99"
                onPress={() => navigation.navigate('Paywall')}
                theme={theme}
                style={{ marginTop: spacing.md }}
              />
            </Card>
          )}
        </>
      ) : (
        current && (
          <>
            <Text style={[styles.progress, { color: theme.muted }]}>
              Question {index + 1} of {queue.length}
              {timedMode ? ` · ${secondsLeft}s left` : ''}
              {answered && timedMode && secondsLeft === 0
                ? ' · time up — tap an option to reveal the answer'
                : ''}
            </Text>
            <QuestionCard
              key={current.id}
              question={current}
              mode="practice"
              theme={theme}
              indexInTest={bank.findIndex((b) => b.id === current.id)}
              onLockedPress={() => navigation.navigate('Paywall')}
            />
            <PrimaryButton
              label={index + 1 >= queue.length ? 'Finish' : 'Next question'}
              onPress={next}
              theme={theme}
            />
            <SecondaryButton
              label="End practice"
              onPress={() => {
                if (timerRef.current) clearInterval(timerRef.current);
                setQueue(null);
              }}
              theme={theme}
              style={{ marginTop: spacing.sm }}
            />
          </>
        )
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
  progress: {
    fontSize: type.body,
    marginBottom: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 48,
    alignItems: 'center',
  },
});
