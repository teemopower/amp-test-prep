/**
 * Today — the home tab. Pick a test, see honest readiness, jump back into the
 * last area, clear today's due reviews, or do a quick 10. Shows the daily goal
 * and days until the exam when the user has set them.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { areasForTest, questionById, questionsForArea, questionsForTest, testById, useContent } from '../content/loader';
import { correctOnceCount, daysUntil, dueMistakes, localDate, readinessForTest, streakDays, useAppStore } from '../store';
import { fonts, spacing } from '../theme';
import { Button, Card, Eyebrow, Icon, ProgressBar, Ring, Screen, Segmented, Title, useTheme } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';
import type { SessionSpec } from '../sessions';

function weekdayLabel(d: Date): string {
  return ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][d.getDay()];
}

export default function TodayScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useTheme();
  const content = useContent();
  const progress = useAppStore((s) => s.progress);
  const mistakes = useAppStore((s) => s.mistakes);
  const settings = useAppStore((s) => s.settings);
  const dailyLog = useAppStore((s) => s.dailyLog);
  const lastSession = useAppStore((s) => s.lastSession);
  const exam = useAppStore((s) => s.examInProgress);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const test = testById(content, settings.selectedTest) ?? content.tests[0];
  if (!test) return <Screen><Title>Today</Title></Screen>;

  const bank = questionsForTest(content, test.id);
  const ids = bank.map((q) => q.id);
  const ready = readinessForTest(progress, ids);
  const rightCount = correctOnceCount(progress, ids);

  const areas = areasForTest(content, test.id);
  const area =
    lastSession && lastSession.test === test.id && areas.includes(lastSession.area)
      ? lastSession.area
      : areas.find((a) => questionsForArea(content, test.id, a).some((q) => !(progress[q.id]?.correct ?? 0))) ?? areas[0];
  const areaQs = area ? questionsForArea(content, test.id, area) : [];
  const areaRight = correctOnceCount(progress, areaQs.map((q) => q.id));
  const resuming = !!lastSession && lastSession.test === test.id && lastSession.area === area;

  const due = dueMistakes(mistakes).filter((id) => questionById(content, id)?.test === test.id);
  const savedCount = Object.keys(mistakes).filter((id) => questionById(content, id)?.test === test.id).length;
  const now = new Date();
  const doneToday = dailyLog[localDate(now)] ?? 0;
  const streak = streakDays(dailyLog, now);
  const daysLeft = daysUntil(settings.examDate, now);

  const open = (spec: SessionSpec) => navigation.navigate('Session', { spec });

  const sub = [weekdayLabel(now), streak > 0 ? `${streak}-DAY STREAK` : null, daysLeft !== null ? `EXAM IN ${daysLeft} DAY${daysLeft === 1 ? '' : 'S'}` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <Screen>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg }}>
        <Eyebrow>{sub}</Eyebrow>
      </View>
      <Title>Today</Title>

      {content.tests.length > 1 ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: 4 }}>
          <Segmented
            options={content.tests.map((t) => ({ value: t.id, label: t.label }))}
            value={test.id}
            onChange={(v) => updateSettings({ selectedTest: v })}
          />
        </View>
      ) : null}

      <View style={{ paddingHorizontal: spacing.lg, gap: 12, marginTop: spacing.md }}>
        {content.hasSamples ? (
          <Card tone="danger">
            <Text style={[styles.body, { color: theme.text }]}>Sample content: the full question bank isn&apos;t loaded in this build.</Text>
          </Card>
        ) : null}

        <Card style={styles.readiness}>
          <Ring value={ready} label={`${test.label} readiness ${ready} percent`} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{test.label} readiness</Text>
            <Text style={[styles.body, { color: theme.muted }]}>
              {rightCount.toLocaleString()} of {bank.length.toLocaleString()} answered right at least once. It only goes up.
            </Text>
          </View>
        </Card>

        <Card style={{ gap: 8, padding: spacing.lg }} tone="accent">
          <Eyebrow color={theme.onAccent} style={{ opacity: 0.85 }}>
            {resuming ? 'Pick up where you left off' : 'Next up'}
          </Eyebrow>
          <Text style={{ fontFamily: fonts.readSemi, fontSize: 22, lineHeight: 29, color: theme.onAccent }}>{area}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <ProgressBar
                value={areaQs.length ? (areaRight / areaQs.length) * 100 : 0}
                color={theme.onAccent}
                track={theme.mode === 'dark' ? 'rgba(20,21,38,0.25)' : 'rgba(255,255,255,0.28)'}
              />
            </View>
            <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 14, color: theme.onAccent }}>
              {areaRight} / {areaQs.length}
            </Text>
          </View>
          <Button
            label={resuming ? 'Continue' : 'Start'}
            variant="onAccent"
            onPress={() => area && open({ kind: 'area', test: test.id, area })}
            style={{ marginTop: 6 }}
          />
        </Card>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${due.length} mistakes due today`}
            disabled={due.length === 0}
            onPress={() => open({ kind: 'review', test: test.id })}
            style={({ pressed }) => [styles.tile, { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.8 : 1 }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: due.length ? theme.danger : theme.success }} />
              <Eyebrow color={due.length ? theme.danger : theme.success}>{due.length ? 'Due today' : 'All clear'}</Eyebrow>
            </View>
            <Text style={[styles.big, { color: theme.text }]}>{due.length}</Text>
            <Text style={[styles.small, { color: theme.muted }]}>mistakes to review</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quick 10, mixed weak areas"
            onPress={() => open({ kind: 'quick', test: test.id })}
            style={({ pressed }) => [styles.tile, { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.8 : 1 }]}
          >
            <Eyebrow color={theme.accent}>Quick 10</Eyebrow>
            <Text style={[styles.big, { color: theme.text }]}>~8 min</Text>
            <Text style={[styles.small, { color: theme.muted }]}>mixed weak areas</Text>
          </Pressable>
        </View>
        {savedCount > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => open({ kind: 'allMistakes', test: test.id })}
            hitSlop={8}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={{ fontFamily: fonts.uiBold, fontSize: 15, color: theme.accent }}>
              Practice all {savedCount} saved {savedCount === 1 ? 'mistake' : 'mistakes'} now
            </Text>
            <Icon name="chevron" color={theme.accent} size={16} />
          </Pressable>
        ) : null}

        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Eyebrow>Daily goal</Eyebrow>
            <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 14, color: doneToday >= settings.dailyGoal ? theme.success : theme.text }}>
              {Math.min(doneToday, settings.dailyGoal)} / {settings.dailyGoal}
            </Text>
          </View>
          <ProgressBar value={(doneToday / settings.dailyGoal) * 100} color={doneToday >= settings.dailyGoal ? theme.success : theme.accent} />
          {settings.examDate === null ? (
            <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Tabs', { screen: 'Progress' })} hitSlop={8}>
              <Text style={[styles.small, { color: theme.muted }]}>Set your exam date in Progress to see how many days you have left.</Text>
            </Pressable>
          ) : null}
        </Card>

        <Pressable
          accessibilityRole="button"
          onPress={() => (exam ? navigation.navigate('ExamRun') : navigation.navigate('Tabs', { screen: 'Exam' }))}
          style={({ pressed }) => [styles.examRow, { borderColor: theme.border, opacity: pressed ? 0.8 : 1 }]}
        >
          <Icon name="exam" color={theme.text} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 15, color: theme.text }}>{exam ? 'Resume mock exam' : 'Mock exam'}</Text>
            <Text style={[styles.small, { color: theme.muted }]}>
              {exam
                ? `${Object.keys(exam.answers).length} of ${exam.ids.length} answered`
                : `${test.examQuestions} questions · ${Math.round(test.examMinutes / 60 * 10) / 10} hours · ${Math.round(test.passMark * 100)}% to pass`}
            </Text>
          </View>
          <Icon name="chevron" color={theme.muted} size={20} />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  readiness: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  cardTitle: { fontFamily: fonts.uiHeavy, fontSize: 17 },
  body: { fontFamily: fonts.ui, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 19 },
  big: { fontFamily: fonts.uiHeavy, fontSize: 24 },
  tile: { flex: 1, padding: 16, borderRadius: 20, borderWidth: 1, gap: 6, minHeight: 120 },
  examRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', minHeight: 64 },
});
