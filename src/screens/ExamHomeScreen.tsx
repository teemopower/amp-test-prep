/**
 * Exam tab — set up a timed mock exam that mirrors the real FAA written test:
 * question count, time limit and pass mark come from the test definition, so
 * new tests published as content get a mock exam automatically.
 */
import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { questionsForTest, shuffle, testById, useContent } from '../content/loader';
import { useAppStore } from '../store';
import { fonts, spacing } from '../theme';
import { Button, Card, Chips, Eyebrow, Icon, Screen, Title, useTheme } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

function Rule({ icon, text }: { icon: 'exam' | 'calendar' | 'check' | 'flag'; text: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <Icon name={icon} color={theme.accent} size={20} />
      <Text style={{ flex: 1, fontFamily: fonts.ui, fontSize: 15, lineHeight: 22, color: theme.text }}>{text}</Text>
    </View>
  );
}

export default function ExamHomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useTheme();
  const content = useContent();
  const isPro = useAppStore((s) => s.isPro);
  const selected = useAppStore((s) => s.settings.selectedTest);
  const exam = useAppStore((s) => s.examInProgress);
  const setExam = useAppStore((s) => s.setExam);
  const [testId, setTestId] = useState(testById(content, selected) ? selected : content.tests[0]?.id);
  const test = testId ? testById(content, testId) : undefined;

  // Wall-clock "now", refreshed whenever the tab gains focus (render must stay pure).
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(useCallback(() => setNow(Date.now()), []));
  // An exam whose time ran out while the app was closed is still shown: opening it grades it.
  const resumable = exam;
  const expired = !!exam && exam.endsAt <= now;
  const resumeTest = resumable ? testById(content, resumable.test) : undefined;

  if (!test) {
    return (
      <Screen>
        <Title>Mock exam</Title>
      </Screen>
    );
  }

  const bank = questionsForTest(content, test.id);
  const count = Math.min(test.examQuestions, bank.length);
  const minutes = bank.length < test.examQuestions ? Math.max(10, Math.round((test.examMinutes * count) / test.examQuestions)) : test.examMinutes;

  const begin = () => {
    const ids = shuffle(bank).slice(0, count).map((q) => q.id);
    const t0 = Date.now();
    setExam({ test: test.id, ids, answers: {}, flagged: [], index: 0, startedAt: t0, endsAt: t0 + minutes * 60_000 });
    navigation.navigate('ExamRun');
  };

  const start = () => {
    if (!isPro) {
      navigation.navigate('Paywall', { reason: 'Mock exams' });
      return;
    }
    if (resumable && !expired) {
      Alert.alert('Start a new exam?', 'Your exam in progress will be discarded.', [
        { text: 'Keep it', style: 'cancel' },
        { text: 'Start new', style: 'destructive', onPress: begin },
      ]);
      return;
    }
    begin();
  };

  return (
    <Screen
      footer={
        <View style={{ paddingHorizontal: spacing.md, paddingTop: 10 }}>
          <Button label={isPro ? 'Start exam' : `Unlock mock exams`} onPress={start} disabled={count === 0} />
        </View>
      }
    >
      <Title>Mock exam</Title>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        {resumable ? (
          <Card tone="accent">
            <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 13, letterSpacing: 0.5, color: theme.onAccent, opacity: 0.85 }}>{expired ? 'FINISHED' : 'IN PROGRESS'}</Text>
            <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 20, color: theme.onAccent, marginTop: 4 }}>
              {resumeTest?.label ?? 'Exam'} · {Object.keys(resumable.answers).length}/{resumable.ids.length} answered
            </Text>
            <Text style={{ fontFamily: fonts.ui, fontSize: 15, color: theme.onAccent, opacity: 0.9, marginTop: 4 }}>
              {expired ? 'Time is up. Your answers are saved.' : `${Math.max(1, Math.round((resumable.endsAt - now) / 60_000))} minutes left on the clock`}
            </Text>
            <Button label={expired ? 'See results' : 'Resume'} variant="onAccent" onPress={() => navigation.navigate('ExamRun')} style={{ marginTop: 14 }} />
          </Card>
        ) : null}

        <Chips options={content.tests.map((t) => ({ value: t.id, label: t.label }))} value={test.id} onChange={setTestId} />

        <Card>
          <Eyebrow>{test.label.toUpperCase()}</Eyebrow>
          <View style={{ flexDirection: 'row', marginTop: 12, marginBottom: 18 }}>
            {[
              { n: String(count), l: 'questions' },
              { n: String(minutes), l: 'minutes' },
              { n: `${Math.round(test.passMark * 100)}%`, l: 'to pass' },
            ].map((s) => (
              <View key={s.l} style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 30, color: theme.text, letterSpacing: -0.6 }}>{s.n}</Text>
                <Text style={{ fontFamily: fonts.uiSemi, fontSize: 14, color: theme.muted }}>{s.l}</Text>
              </View>
            ))}
          </View>
          <View style={{ gap: 12 }}>
            <Rule icon="calendar" text="The clock keeps running if you leave the app. Your answers are saved as you go." />
            <Rule icon="check" text="No answers are shown until you finish, just like the real test." />
            <Rule icon="flag" text="Flag anything you want to come back to before you submit." />
          </View>
        </Card>
        {!isPro ? (
          <Text style={{ fontFamily: fonts.ui, fontSize: 14, lineHeight: 21, color: theme.muted, textAlign: 'center' }}>
            Mock exams draw from the full question bank and are part of Full Access.
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}
