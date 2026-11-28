/**
 * QuestionCard — one question, its options, explanation, citation,
 * and the "Flag this question" affordance.
 *
 * Modes:
 *   'study'    — the correct answer and explanation are shown up front
 *                (browse-and-learn); tapping an option still records an
 *                answer for progress tracking.
 *   'practice' — options are hidden answers until one is tapped; the
 *                explanation + citation appear instantly after answering.
 *
 * Every question view in the app uses this component, so the flag button
 * and citation are present everywhere a question appears.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FREE_QUESTIONS_PER_TEST, isSampleQuestion, type Question } from '../content/types';
import { useAppStore } from '../store';
import { MIN_TAP_TARGET, spacing, type, type ThemePalette } from '../theme';
import { PrimaryButton } from './ui';

const OPTION_LETTERS = ['A', 'B', 'C'] as const;

export function QuestionCard({
  question,
  mode,
  theme,
  indexInTest,
  onLockedPress,
}: {
  question: Question;
  mode: 'study' | 'practice';
  theme: ThemePalette;
  /** 0-based position in the test bank — drives the free-50 gate. */
  indexInTest: number;
  /** Called when the user taps a locked (Pro-only) question. */
  onLockedPress?: () => void;
}) {
  const isPro = useAppStore((s) => s.isPro);
  const recordAnswer = useAppStore((s) => s.recordAnswer);
  const flaggedIds = useAppStore((s) => s.flaggedIds);
  const toggleFlag = useAppStore((s) => s.toggleFlag);
  const [selected, setSelected] = useState<number | null>(null);

  const locked = !isPro && indexInTest >= FREE_QUESTIONS_PER_TEST;
  const isFlagged = flaggedIds.includes(question.id);
  const revealed = mode === 'study' || selected !== null;
  const wasCorrect = selected !== null && selected === question.correctIndex;

  if (locked) {
    return (
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.lockTitle, { color: theme.text }]}>🔒 Pro question</Text>
        <Text style={[styles.body, { color: theme.muted }]}>
          Question {indexInTest + 1} is beyond the free {FREE_QUESTIONS_PER_TEST} questions for
          this test. Unlock full access to study the whole bank.
        </Text>
        <PrimaryButton
          label="See Full Access — $29.99"
          onPress={() => onLockedPress?.()}
          theme={theme}
        />
      </View>
    );
  }

  const choose = (index: number) => {
    if (mode === 'study') {
      // In study mode the answer is already visible; a tap still records
      // progress so study taps count toward readiness.
      recordAnswer(question.id, index === question.correctIndex);
      setSelected(index);
      return;
    }
    if (selected !== null) return; // one answer per question per view
    setSelected(index);
    recordAnswer(question.id, index === question.correctIndex);
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.meta, { color: theme.muted }]}>
        {question.id} · {question.area}
        {question.areaCode ? ` (${question.areaCode})` : ''}
        {isSampleQuestion(question) ? ' · SAMPLE' : ''}
      </Text>
      <Text style={[styles.stem, { color: theme.text }]}>{question.stem}</Text>

      {question.options.map((option, index) => {
        const isCorrect = index === question.correctIndex;
        const isChosen = selected === index;
        let backgroundColor = theme.surfaceMuted;
        let borderColor = theme.border;
        if (revealed && isCorrect) {
          backgroundColor = theme.success;
          borderColor = theme.success;
        } else if (revealed && isChosen && !isCorrect) {
          backgroundColor = theme.danger;
          borderColor = theme.danger;
        }
        const textColor =
          revealed && (isCorrect || (isChosen && !isCorrect)) ? theme.onAccent : theme.text;
        return (
          <Pressable
            key={index}
            onPress={() => choose(index)}
            style={[styles.option, { backgroundColor, borderColor }]}
          >
            <Text style={[styles.optionLetter, { color: textColor }]}>
              {OPTION_LETTERS[index]}.
            </Text>
            <Text style={[styles.optionText, { color: textColor }]}>{option}</Text>
          </Pressable>
        );
      })}

      {revealed && (
        <View style={styles.explanation}>
          <Text style={[styles.result, { color: wasCorrect || mode === 'study' ? theme.success : theme.danger }]}>
            {mode === 'study'
              ? 'Correct answer: ' + OPTION_LETTERS[question.correctIndex]
              : wasCorrect
                ? '✓ Correct'
                : `✗ Incorrect — the correct answer is ${OPTION_LETTERS[question.correctIndex]}`}
          </Text>
          <Text style={[styles.body, { color: theme.text }]}>{question.explanation}</Text>
          <Text style={[styles.citation, { color: theme.muted }]}>{question.citation}</Text>
        </View>
      )}

      <Pressable
        onPress={() => toggleFlag(question.id)}
        style={[styles.flagButton, { borderColor: theme.border }]}
        hitSlop={8}
      >
        <Text style={[styles.flagText, { color: isFlagged ? theme.warning : theme.muted }]}>
          {isFlagged ? '★ Flagged — thank you' : '⚑ Flag this question'}
        </Text>
      </Pressable>
      {isFlagged && (
        <Text style={[styles.flagNote, { color: theme.muted }]}>
          Flagged questions are listed in the Mistakes tab so you can report errors after launch.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  meta: {
    fontSize: type.caption,
    marginBottom: spacing.sm,
  },
  stem: {
    fontSize: type.question,
    fontWeight: '600',
    lineHeight: type.question * type.lineHeightMultiplier,
    marginBottom: spacing.md,
  },
  option: {
    alignItems: 'flex-start',
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: 'row',
    marginBottom: spacing.sm,
    minHeight: MIN_TAP_TARGET,
    padding: spacing.sm,
  },
  optionLetter: {
    fontSize: type.option,
    fontWeight: '700',
    marginRight: spacing.sm,
  },
  optionText: {
    flex: 1,
    fontSize: type.option,
    lineHeight: type.option * 1.4,
  },
  explanation: {
    marginTop: spacing.sm,
  },
  result: {
    fontSize: type.body,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  body: {
    fontSize: type.body,
    lineHeight: type.body * type.lineHeightMultiplier,
  },
  citation: {
    fontSize: type.small,
    fontStyle: 'italic',
    marginTop: spacing.sm,
  },
  flagButton: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    borderWidth: 1,
    marginTop: spacing.md,
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  flagText: {
    fontSize: type.small,
    fontWeight: '600',
  },
  flagNote: {
    fontSize: type.caption,
    marginTop: spacing.xs,
  },
  lockTitle: {
    fontSize: type.heading,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
});
