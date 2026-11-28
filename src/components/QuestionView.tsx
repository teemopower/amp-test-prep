/**
 * QuestionView — one question in reading mode: area tag, stem and three
 * options in Literata, sized by the user's text-size setting.
 *
 * States: nothing chosen → one chosen (outlined) → revealed (correct answer
 * green, a wrong pick coral, the rest dimmed). Mock exams never reveal.
 */
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Question } from '../content/types';
import { useAppStore } from '../store';
import { fonts, radius, readingType, spacing } from '../theme';
import { Card, Eyebrow, useTheme } from './ui';

export const SUPPORT_EMAIL = 'hangrygrogu@gmail.com';
const LETTERS = ['A', 'B', 'C'] as const;

export function QuestionView({
  question,
  chosen,
  revealed,
  onChoose,
}: {
  question: Question;
  chosen: number | null;
  revealed: boolean;
  onChoose: (index: number) => void;
}) {
  const theme = useTheme();
  const scale = useAppStore((s) => s.settings.textScale);
  const t = readingType(scale);

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ paddingHorizontal: 22, gap: 12 }}>
        <View style={[styles.areaTag, { backgroundColor: theme.accentSoft }]}>
          <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 12, letterSpacing: 0.3, color: theme.accent }}>
            {question.area.toUpperCase()}
            {question.areaCode ? ` · ${question.areaCode}` : ''}
          </Text>
        </View>
        <Text
          accessibilityRole="header"
          style={{ fontFamily: fonts.readMedium, fontSize: t.stem, lineHeight: Math.round(t.stem * t.lineHeight), color: theme.text }}
        >
          {question.stem}
        </Text>
      </View>

      <View style={{ paddingHorizontal: spacing.md, gap: 10 }}>
        {question.options.map((option, i) => {
          const isChosen = chosen === i;
          const isCorrect = i === question.correctIndex;
          let bg = theme.surface;
          let border = theme.border;
          let badgeBg = theme.surfaceMuted;
          let badgeFg = theme.text;
          let note: { text: string; color: string } | null = null;
          let dim = false;
          if (revealed) {
            if (isCorrect) {
              bg = theme.successSoft;
              border = theme.success;
              badgeBg = theme.success;
              badgeFg = theme.onSuccess;
              note = { text: isChosen ? 'Correct' : 'Correct answer', color: theme.success };
            } else if (isChosen) {
              bg = theme.dangerSoft;
              border = theme.danger;
              badgeBg = theme.danger;
              badgeFg = theme.onDanger;
              note = { text: 'Your answer', color: theme.danger };
            } else {
              dim = true;
            }
          } else if (isChosen) {
            border = theme.accent;
            badgeBg = theme.accent;
            badgeFg = theme.onAccent;
          }
          return (
            <Pressable
              key={i}
              accessibilityRole="radio"
              accessibilityState={{ selected: isChosen, disabled: revealed }}
              accessibilityLabel={`Option ${LETTERS[i]}: ${option}${note ? `. ${note.text}` : ''}`}
              disabled={revealed}
              onPress={() => onChoose(i)}
              style={({ pressed }) => [
                styles.option,
                { backgroundColor: bg, borderColor: border, opacity: dim ? 0.55 : pressed ? 0.8 : 1 },
              ]}
            >
              <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 15, color: badgeFg }}>{LETTERS[i]}</Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                {note ? <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 13, color: note.color }}>{note.text}</Text> : null}
                <Text style={{ fontFamily: fonts.read, fontSize: t.option, lineHeight: Math.round(t.option * 1.5), color: theme.text }}>
                  {option}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The "Why" card shown after an answer: explanation, handbook source, report link. */
export function Explanation({ question, correct, contentVersion }: { question: Question; correct: boolean; contentVersion: number }) {
  const theme = useTheme();
  const scale = useAppStore((s) => s.settings.textScale);
  const t = readingType(scale);
  const report = () => {
    const subject = encodeURIComponent(`A&P Test Prep: problem with ${question.id}`);
    const body = encodeURIComponent(
      `Question ${question.id} (content v${contentVersion})\n\n${question.stem}\n\nWhat looks wrong:\n`,
    );
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`).catch(() => undefined);
  };
  return (
    <Card style={{ marginHorizontal: spacing.md, gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Eyebrow>Why</Eyebrow>
        {!correct ? <Eyebrow color={theme.danger}>Saved to your review list</Eyebrow> : null}
      </View>
      <Text style={{ fontFamily: fonts.read, fontSize: t.explanation, lineHeight: Math.round(t.explanation * 1.6), color: theme.text }}>
        {question.explanation}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <Text style={{ fontFamily: fonts.uiBold, fontSize: 13, color: theme.muted }}>Source: {question.citation}</Text>
        <Pressable accessibilityRole="link" onPress={report} hitSlop={12} style={{ minHeight: 32, justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.uiBold, fontSize: 13, color: theme.accent }}>Report a problem</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  areaTag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  option: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', padding: 14, paddingHorizontal: 16, borderRadius: 18, borderWidth: 2, minHeight: 60 },
  badge: { width: 32, height: 32, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
