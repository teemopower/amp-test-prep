/**
 * Mock Exam — real conditions: General 60 questions, Airframe 100,
 * Powerplant 100, 2-hour countdown, 70% pass mark. No explanations
 * during the exam. Results show pass/fail plus a per-area breakdown.
 *
 * When the bank is smaller than the exam size (e.g. sample content),
 * the exam uses a shuffled subset of everything available and says so.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { loadContent, questionsForTest, shuffle } from '../content/loader';
import {
  FREE_QUESTIONS_PER_TEST,
  MOCK_EXAM_CONFIG,
  MOCK_EXAM_PASS_MARK,
  TEST_IDS,
  TEST_LABELS,
  type Question,
  type TestId,
} from '../content/types';
import { useAppStore } from '../store';
import { getTheme, MIN_TAP_TARGET, spacing, type } from '../theme';
import { Card, PrimaryButton, SecondaryButton, SectionTitle } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

interface ExamResult {
  test: TestId;
  total: number;
  correct: number;
  perArea: Record<string, { total: number; correct: number }>;
}

function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function MockExamScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  const isPro = useAppStore((s) => s.isPro);
  const recordAnswer = useAppStore((s) => s.recordAnswer);
  const content = loadContent();

  const [test, setTest] = useState<TestId>('general');
  const [exam, setExam] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [lockedNotice, setLockedNotice] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const answersRef = useRef<Record<string, number>>({});
  const examRef = useRef<Question[] | null>(null);
  const secondsLeftRef = useRef(0);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  useEffect(() => {
    examRef.current = exam;
  }, [exam]);

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
    },
    [],
  );

  const current = exam?.[index] ?? null;

  const finish = (finalAnswers: Record<string, number>, finalExam: Question[]) => {
    if (timerRef.current) clearInterval(timerRef.current);
    let correct = 0;
    const perArea: Record<string, { total: number; correct: number }> = {};
    for (const q of finalExam) {
      const entry = perArea[q.area] ?? { total: 0, correct: 0 };
      entry.total += 1;
      const isCorrect = finalAnswers[q.id] === q.correctIndex;
      if (isCorrect) {
        correct += 1;
        entry.correct += 1;
      }
      perArea[q.area] = entry;
      // Exam answers count toward progress/readiness like any answer.
      recordAnswer(q.id, isCorrect);
    }
    setResult({ test, total: finalExam.length, correct, perArea });
    setExam(null);
  };

  const start = () => {
    const config = MOCK_EXAM_CONFIG[test];
    // A real mock exam needs 60/100 questions but only the first
    // FREE_QUESTIONS_PER_TEST per test are free, so mock exams are a Pro
    // feature. Without this gate the exam rendered the full bank with no
    // lock check at all (paywall bypass, verified in the web smoke test).
    if (!isPro) {
      setLockedNotice(true);
      return;
    }
    setLockedNotice(false);
    const bank = questionsForTest(content, test);
    const pool = shuffle(bank).slice(0, Math.min(config.questions, bank.length));
    if (pool.length === 0) return;
    setResult(null);
    setExam(pool);
    setIndex(0);
    setAnswers({});
    secondsLeftRef.current = config.minutes * 60;
    setSecondsLeft(secondsLeftRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      // Ref-driven countdown: no side effects inside a state updater,
      // so a time-up auto-submit can only fire once.
      secondsLeftRef.current -= 1;
      setSecondsLeft(secondsLeftRef.current);
      if (secondsLeftRef.current <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        if (examRef.current) finish(answersRef.current, examRef.current);
      }
    }, 1000);
  };

  const choose = (optionIndex: number) => {
    if (!current) return;
    setAnswers((prev) => ({ ...prev, [current.id]: optionIndex }));
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Mock Exam</Text>

      {exam === null && result === null && (
        <>
          <Text style={[styles.body, { color: theme.muted }]}>
            Real conditions: 2 hours, 70% to pass. No explanations until you finish.
          </Text>
          <SectionTitle theme={theme}>Test</SectionTitle>
          {TEST_IDS.map((t) => {
            const config = MOCK_EXAM_CONFIG[t];
            const bankSize = questionsForTest(content, t).length;
            return (
              <Pressable
                key={t}
                onPress={() => setTest(t)}
                style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {TEST_LABELS[t]} {test === t ? '✓' : ''}
                </Text>
                <Text style={[styles.body, { color: theme.muted }]}>
                  {config.questions} questions · {config.minutes} minutes · 70% to pass
                  {bankSize < config.questions
                    ? ` — bank has only ${bankSize}, exam will use all ${bankSize}`
                    : ''}
                </Text>
              </Pressable>
            );
          })}
          <PrimaryButton
            label="Start mock exam"
            onPress={start}
            theme={theme}
            style={{ marginTop: spacing.lg }}
          />
          {lockedNotice && (
            <Card theme={theme} style={{ marginTop: spacing.md }}>
              <Text style={[styles.body, { color: theme.text }]}>
                Mock exams need the full bank ({MOCK_EXAM_CONFIG[test].questions} questions), but
                free accounts get the first {FREE_QUESTIONS_PER_TEST} questions per test. Unlock
                Full Access to take real mock exams.
              </Text>
              <PrimaryButton
                label="See Full Access — $29.99"
                onPress={() => navigation.navigate('Paywall')}
                theme={theme}
                style={{ marginTop: spacing.md }}
              />
            </Card>
          )}
        </>
      )}

      {exam !== null && current && (
        <>
          <View style={styles.examHeader}>
            <Text style={[styles.body, { color: theme.text }]}>
              Question {index + 1} of {exam.length}
            </Text>
            <Text style={[styles.timer, { color: secondsLeft < 300 ? theme.danger : theme.text }]}>
              ⏱ {formatTime(secondsLeft)}
            </Text>
          </View>
          <Text style={[styles.stem, { color: theme.text }]}>{current.stem}</Text>
          {current.options.map((option, optionIndex) => {
            const chosen = answers[current.id] === optionIndex;
            return (
              <Pressable
                key={optionIndex}
                onPress={() => choose(optionIndex)}
                style={[
                  styles.option,
                  {
                    backgroundColor: chosen ? theme.accent : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.optionText, { color: chosen ? theme.onAccent : theme.text }]}>
                  {['A', 'B', 'C'][optionIndex]}. {option}
                </Text>
              </Pressable>
            );
          })}
          <View style={styles.navRow}>
            <SecondaryButton
              label="← Back"
              onPress={() => setIndex(Math.max(0, index - 1))}
              theme={theme}
            />
            {index + 1 < exam.length ? (
              <PrimaryButton label="Next →" onPress={() => setIndex(index + 1)} theme={theme} />
            ) : (
              <PrimaryButton label="Finish exam" onPress={() => finish(answers, exam)} theme={theme} />
            )}
          </View>
          <Text style={[styles.body, { color: theme.muted }]}>
            Answered: {Object.keys(answers).length} of {exam.length}
          </Text>
          <SecondaryButton
            label="Quit exam (no score saved)"
            onPress={() => {
              if (timerRef.current) clearInterval(timerRef.current);
              setExam(null);
            }}
            theme={theme}
            style={{ marginTop: spacing.md }}
          />
        </>
      )}

      {result !== null && (
        <>
          <Card theme={theme} style={{ marginBottom: spacing.md }}>
            <Text style={[styles.resultTitle, { color: theme.text }]}>
              {result.correct / result.total >= MOCK_EXAM_PASS_MARK ? '✅ PASS' : '❌ FAIL'}
            </Text>
            <Text style={[styles.body, { color: theme.text }]}>
              {result.correct} of {result.total} correct (
              {Math.round((result.correct / result.total) * 100)}% — 70% needed to pass)
            </Text>
            <Text style={[styles.body, { color: theme.muted }]}>
              {TEST_LABELS[result.test]} mock exam
            </Text>
          </Card>
          <SectionTitle theme={theme}>Per-area breakdown</SectionTitle>
          {Object.entries(result.perArea)
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([areaName, stats]) => (
              <Card key={areaName} theme={theme} style={{ marginBottom: spacing.sm }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{areaName}</Text>
                <Text style={[styles.body, { color: theme.muted }]}>
                  {stats.correct} of {stats.total} correct (
                  {Math.round((stats.correct / stats.total) * 100)}%)
                </Text>
                <View style={[styles.gaugeTrack, { backgroundColor: theme.surfaceMuted }]}>
                  <View
                    style={[
                      styles.gaugeFill,
                      {
                        width: `${(stats.correct / stats.total) * 100}%`,
                        backgroundColor: theme.accent,
                      },
                    ]}
                  />
                </View>
              </Card>
            ))}
          <PrimaryButton
            label="Take another exam"
            onPress={() => setResult(null)}
            theme={theme}
            style={{ marginTop: spacing.md }}
          />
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
  row: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: spacing.sm,
    minHeight: 48,
    padding: spacing.md,
  },
  rowTitle: {
    fontSize: type.body,
    fontWeight: '700',
    marginBottom: 2,
  },
  examHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  timer: {
    fontSize: type.body,
    fontWeight: '700',
  },
  stem: {
    fontSize: type.question,
    fontWeight: '600',
    lineHeight: type.question * type.lineHeightMultiplier,
    marginBottom: spacing.md,
  },
  option: {
    borderRadius: 12,
    borderWidth: 1.5,
    marginBottom: spacing.sm,
    minHeight: MIN_TAP_TARGET,
    padding: spacing.sm,
  },
  optionText: {
    fontSize: type.option,
    lineHeight: type.option * 1.4,
  },
  navRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
  gaugeTrack: {
    borderRadius: 8,
    height: 14,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  gaugeFill: {
    height: '100%',
  },
});
