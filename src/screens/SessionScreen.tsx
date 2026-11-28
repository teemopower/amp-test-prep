/**
 * Session — focus-mode practice. One question at a time: pick → Check answer →
 * explanation with handbook source → Next. No tab bar while reading.
 */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useContent } from '../content/loader';
import { buildSession } from '../sessions';
import { useAppStore } from '../store';
import { fonts, spacing } from '../theme';
import { Button, Card, IconButton, ProgressBar, Screen, useTheme } from '../components/ui';
import { Explanation, QuestionView } from '../components/QuestionView';
import type { RootStackParamList } from '../navigation/AppNavigator';

export default function SessionScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'Session'>>();
  const theme = useTheme();
  const content = useContent();
  const isPro = useAppStore((s) => s.isPro);
  const flaggedIds = useAppStore((s) => s.flaggedIds);
  const recordAnswer = useAppStore((s) => s.recordAnswer);
  const toggleFlag = useAppStore((s) => s.toggleFlag);
  const setLastSession = useAppStore((s) => s.setLastSession);

  // Build the queue once; answering must not reshuffle it under the user.
  const [session] = useState(() => {
    const st = useAppStore.getState();
    return buildSession(params.spec, content, st.progress, st.mistakes, st.isPro);
  });
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [right, setRight] = useState(0);
  const [done, setDone] = useState(false);

  const total = session.questions.length;
  const savedCount = useAppStore((s) => Object.keys(s.mistakes).length);
  const current = session.questions[index];
  const close = () => navigation.goBack();

  if (total === 0 || done) {
    const empty = total === 0;
    const locked = session.lockedCount > 0 && !isPro;
    return (
      <Screen
        footer={
          <View style={{ paddingHorizontal: spacing.md, gap: 8 }}>
            {locked ? <Button label={`Unlock ${session.lockedCount} more questions`} onPress={() => navigation.replace('Paywall', { reason: session.title })} /> : null}
            {empty && params.spec.kind === 'review' && savedCount > 0 ? (
              <Button
                label={`Practice all ${savedCount} saved mistakes now`}
                onPress={() => navigation.replace('Session', { spec: { kind: 'allMistakes', test: params.spec.kind === 'review' ? params.spec.test : undefined } })}
              />
            ) : null}
            <Button label="Done" variant={locked ? 'ghost' : 'ink'} onPress={close} />
          </View>
        }
      >
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: 48, gap: 12 }}>
          <Text style={[styles.eyebrow, { color: theme.muted }]}>{session.title.toUpperCase()}</Text>
          <Text style={{ fontFamily: fonts.readSemi, fontSize: 30, lineHeight: 38, color: theme.text }}>
            {empty ? (params.spec.kind === 'review' ? 'Nothing due today.' : 'Nothing to practice here yet.') : `${right} of ${total} right.`}
          </Text>
          <Text style={{ fontFamily: fonts.ui, fontSize: 16, lineHeight: 24, color: theme.muted }}>
            {empty
              ? locked
                ? 'These questions are part of Full Access.'
                : params.spec.kind === 'review'
                  ? 'Questions you miss come back tomorrow, then in 3 days, then in 7.'
                  : 'Try another area.'
              : right === total
                ? 'Clean sweep. Those count toward your readiness.'
                : `${total - right} added to your review list. They come back tomorrow.`}
          </Text>
          {locked && !empty ? (
            <Card tone="accent" style={{ marginTop: 12 }}>
              <Text style={{ fontFamily: fonts.uiBold, fontSize: 15, lineHeight: 22, color: theme.onAccent }}>
                You have finished the free questions here. {session.lockedCount} more are waiting in Full Access.
              </Text>
            </Card>
          ) : null}
        </View>
      </Screen>
    );
  }

  const flagged = flaggedIds.includes(current.id);
  const correct = chosen === current.correctIndex;

  const check = () => {
    if (chosen === null) return;
    setRevealed(true);
    recordAnswer(current.id, chosen === current.correctIndex);
    if (chosen === current.correctIndex) setRight((r) => r + 1);
    if (params.spec.kind === 'area') setLastSession({ test: params.spec.test, area: params.spec.area });
  };
  const next = () => {
    if (index + 1 >= total) {
      setDone(true);
      return;
    }
    setIndex(index + 1);
    setChosen(null);
    setRevealed(false);
  };

  return (
    <Screen
      footer={
        <View style={{ paddingHorizontal: spacing.md, paddingTop: 10 }}>
          {revealed ? (
            <Button label={index + 1 >= total ? 'Finish' : 'Next question'} variant="ink" onPress={next} />
          ) : (
            <Button label="Check answer" onPress={check} disabled={chosen === null} accessibilityHint="Shows if your answer is right" />
          )}
        </View>
      }
    >
      <View style={styles.top}>
        <IconButton icon="close" label="Close" onPress={close} />
        <View style={{ flex: 1 }}>
          <ProgressBar value={((index + (revealed ? 1 : 0)) / total) * 100} />
        </View>
        <Text style={[styles.count, { color: theme.muted }]}>
          {index + 1}/{total}
        </Text>
        <IconButton icon="flag" label={flagged ? 'Unflag this question' : 'Flag this question'} onPress={() => toggleFlag(current.id)} active={flagged} color={flagged ? theme.accent : theme.muted} />
      </View>
      <View style={{ paddingTop: spacing.sm, gap: spacing.md }}>
        <QuestionView question={current} chosen={chosen} revealed={revealed} onChoose={setChosen} />
        {revealed ? <Explanation question={current} correct={correct} contentVersion={content.version} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingTop: 8 },
  count: { fontFamily: fonts.uiBold, fontSize: 14 },
  eyebrow: { fontFamily: fonts.uiHeavy, fontSize: 13, letterSpacing: 0.5 },
});
