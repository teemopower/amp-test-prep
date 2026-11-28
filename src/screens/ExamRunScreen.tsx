/**
 * Exam run — timed, no feedback until the end. State lives in the persisted
 * store (examInProgress) so the exam survives the app being killed; the clock
 * is wall-time (endsAt), so leaving the app does not pause it.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { questionById, testById, useContent } from '../content/loader';
import { useAppStore } from '../store';
import { fonts, radius, spacing } from '../theme';
import { Button, IconButton, ProgressBar, Screen, useTheme } from '../components/ui';
import { QuestionView } from '../components/QuestionView';
import type { ExamResultParams, RootStackParamList } from '../navigation/AppNavigator';

function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export default function ExamRunScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useTheme();
  const content = useContent();
  const exam = useAppStore((s) => s.examInProgress);
  const patchExam = useAppStore((s) => s.patchExam);
  const [now, setNow] = useState(() => Date.now());
  const [gridOpen, setGridOpen] = useState(false);
  const finished = useRef(false);

  const finish = useCallback(() => {
    const st = useAppStore.getState();
    const current = st.examInProgress;
    if (!current || finished.current) return;
    finished.current = true;
    const test = testById(content, current.test);
    const perArea = new Map<string, { total: number; correct: number }>();
    const missedIds: string[] = [];
    let correct = 0;
    for (const id of current.ids) {
      const q = questionById(content, id);
      if (!q) continue;
      const chosen = current.answers[id];
      const ok = chosen === q.correctIndex;
      if (chosen !== undefined) st.recordAnswer(id, ok);
      if (ok) correct += 1;
      else missedIds.push(id);
      const a = perArea.get(q.area) ?? { total: 0, correct: 0 };
      a.total += 1;
      if (ok) a.correct += 1;
      perArea.set(q.area, a);
    }
    const result: ExamResultParams = {
      test: current.test,
      total: current.ids.length,
      correct,
      passMark: test?.passMark ?? 0.7,
      seconds: Math.round((Math.min(Date.now(), current.endsAt) - current.startedAt) / 1000),
      perArea: [...perArea.entries()].map(([area, v]) => ({ area, ...v })),
      missedIds,
    };
    st.setExam(null);
    navigation.replace('Results', result);
  }, [content, navigation]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (exam && now >= exam.endsAt) finish();
  }, [now, exam, finish]);

  const leave = useCallback(() => {
    Alert.alert('Leave the exam?', 'Your answers are saved and the clock keeps running. Resume from the Exam tab.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', onPress: () => navigation.goBack() },
    ]);
    return true;
  }, [navigation]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', leave);
    return () => sub.remove();
  }, [leave]);

  if (!exam) return <Screen><View /></Screen>;

  const id = exam.ids[exam.index];
  const question = questionById(content, id);
  const answered = Object.keys(exam.answers).length;
  const remaining = exam.endsAt - now;
  const low = remaining < 5 * 60_000;
  const flagged = exam.flagged.includes(id);
  const last = exam.index >= exam.ids.length - 1;

  const go = (index: number) => patchExam({ index: Math.max(0, Math.min(exam.ids.length - 1, index)) });
  const choose = (i: number) => patchExam({ answers: { ...exam.answers, [id]: i } });
  const toggleFlag = () => patchExam({ flagged: flagged ? exam.flagged.filter((f) => f !== id) : [...exam.flagged, id] });
  const confirmFinish = () => {
    const open = exam.ids.length - answered;
    Alert.alert(
      'Submit your exam?',
      open > 0 ? `${open} question${open === 1 ? ' is' : 's are'} unanswered and will count as wrong.` : 'You have answered every question.',
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'Submit', onPress: finish },
      ],
    );
  };

  return (
    <Screen
      footer={
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: spacing.md, paddingTop: 10 }}>
          <Button label="Back" variant="secondary" onPress={() => go(exam.index - 1)} disabled={exam.index === 0} style={{ flex: 1 }} />
          <Button label={last ? 'Submit' : 'Next'} variant={last ? 'primary' : 'ink'} onPress={last ? confirmFinish : () => go(exam.index + 1)} style={{ flex: 2 }} />
        </View>
      }
    >
      <View style={styles.top}>
        <IconButton icon="close" label="Leave exam" onPress={leave} />
        <View style={[styles.timer, { backgroundColor: low ? theme.dangerSoft : theme.surfaceMuted }]} accessible accessibilityLabel={`Time left ${clock(remaining)}`}>
          <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 15, color: low ? theme.danger : theme.text, fontVariant: ['tabular-nums'] }}>{clock(remaining)}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Show all questions" onPress={() => setGridOpen(true)} style={[styles.countBtn, { borderColor: theme.border }]}>
          <Text style={{ fontFamily: fonts.uiBold, fontSize: 14, color: theme.text }}>
            {exam.index + 1} / {exam.ids.length}
          </Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <IconButton icon="flag" label={flagged ? 'Unflag for review' : 'Flag for review'} onPress={toggleFlag} active={flagged} color={flagged ? theme.accent : theme.muted} />
      </View>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: 4 }}>
        <ProgressBar value={(answered / exam.ids.length) * 100} height={4} />
      </View>
      {question ? (
        <View style={{ paddingTop: spacing.sm }}>
          <QuestionView question={question} chosen={exam.answers[id] ?? null} revealed={false} onChoose={choose} />
        </View>
      ) : null}

      <Modal visible={gridOpen} transparent animationType="fade" onRequestClose={() => setGridOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setGridOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: theme.surface }]} onPress={() => undefined}>
            <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 20, color: theme.text }}>All questions</Text>
            <Text style={{ fontFamily: fonts.ui, fontSize: 14, color: theme.muted, marginTop: 4 }}>
              {answered} answered · {exam.flagged.length} flagged · {exam.ids.length - answered} open
            </Text>
            <ScrollView style={{ maxHeight: 360, marginTop: 14 }} contentContainerStyle={styles.grid}>
              {exam.ids.map((qid, i) => {
                const done = exam.answers[qid] !== undefined;
                const f = exam.flagged.includes(qid);
                const here = i === exam.index;
                return (
                  <Pressable
                    key={qid}
                    accessibilityRole="button"
                    accessibilityLabel={`Question ${i + 1}${done ? ', answered' : ''}${f ? ', flagged' : ''}`}
                    onPress={() => {
                      go(i);
                      setGridOpen(false);
                    }}
                    style={[
                      styles.cell,
                      {
                        backgroundColor: done ? theme.accentSoft : theme.background,
                        borderColor: here ? theme.accent : f ? theme.accent : theme.border,
                        borderWidth: here ? 2 : 1,
                        borderStyle: f && !here ? 'dashed' : 'solid',
                      },
                    ]}
                  >
                    <Text style={{ fontFamily: fonts.uiBold, fontSize: 13, color: done ? theme.accent : theme.muted }}>{i + 1}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Button label="Submit exam" onPress={() => { setGridOpen(false); confirmFinish(); }} style={{ marginTop: 16 }} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingTop: 8 },
  timer: { paddingHorizontal: 12, height: 36, borderRadius: 18, justifyContent: 'center' },
  countBtn: { paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, justifyContent: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: 32 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '8.8%', minWidth: 30, aspectRatio: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
