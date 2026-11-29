/**
 * Progress tab — honest stats (streak, answered, accuracy, readiness per test),
 * the review lists (mistakes due, flagged), and settings: theme, reading size,
 * exam date, daily goal, content updates, purchase restore.
 */
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { questionsForTest, useContent } from '../content/loader';
import { checkForContentUpdate } from '../content/remote';
import { restorePurchases, STORE_ACCOUNT, UNCONFIGURED_MESSAGE } from '../payments';
import {
  accuracyForQuestions,
  DAILY_GOAL_CHOICES,
  daysUntil,
  dueMistakes,
  localDate,
  readinessForTest,
  streakDays,
  useAppStore,
} from '../store';
import { fonts, radius, spacing, TEXT_SCALES, type TextScale } from '../theme';
import { Button, Card, Eyebrow, Icon, ProgressBar, Row, Screen, Segmented, Title, useTheme } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

const SCALE_LABELS: Record<TextScale, string> = { 0.9: 'S', 1: 'M', 1.15: 'L', 1.3: 'XL' };

function prettyDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return localDate(new Date(y, m - 1, d + n));
}

function Stat({ value, label }: { value: string; label: string }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 28, letterSpacing: -0.6, color: theme.text }}>{value}</Text>
      <Text style={{ fontFamily: fonts.uiSemi, fontSize: 13, color: theme.muted }}>{label}</Text>
    </View>
  );
}

export default function ProgressScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useTheme();
  const content = useContent();
  const progress = useAppStore((s) => s.progress);
  const mistakes = useAppStore((s) => s.mistakes);
  const flaggedIds = useAppStore((s) => s.flaggedIds);
  const dailyLog = useAppStore((s) => s.dailyLog);
  const settings = useAppStore((s) => s.settings);
  const isPro = useAppStore((s) => s.isPro);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetProgress = useAppStore((s) => s.resetProgress);

  const [dateOpen, setDateOpen] = useState(false);
  const [draftDate, setDraftDate] = useState(settings.examDate ?? addDays(localDate(), 30));
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const allIds = content.questions.map((q) => q.id);
  const answered = allIds.filter((id) => (progress[id]?.seen ?? 0) > 0).length;
  const { accuracy } = accuracyForQuestions(progress, allIds);
  const due = dueMistakes(mistakes).length;
  const streak = streakDays(dailyLog);
  const daysLeft = daysUntil(settings.examDate);

  const checkUpdates = async () => {
    setChecking(true);
    setNote(null);
    const r = await checkForContentUpdate();
    setChecking(false);
    if (r.updated) setNote(`Updated to content v${r.version}${r.added ? ` · ${r.added} new questions` : ''}.`);
    else setNote(r.message ?? `You have the latest questions (v${content.version}).`);
  };

  const restore = async () => {
    const r = await restorePurchases();
    if (r.ok) Alert.alert(r.isPro ? 'Full Access restored' : 'No purchase found', r.isPro ? 'Every question is unlocked.' : `There is no earlier purchase on this ${STORE_ACCOUNT}.`);
    else Alert.alert('Could not restore', r.message ?? UNCONFIGURED_MESSAGE);
  };

  const confirmReset = () =>
    Alert.alert('Reset all progress?', 'Answers, streak, review list and flags are erased. Your purchase is kept.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetProgress },
    ]);

  return (
    <Screen>
      <Title>Progress</Title>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <Stat value={String(streak)} label="day streak" />
            <Stat value={answered.toLocaleString()} label="answered" />
            <Stat value={accuracy === null ? '–' : `${Math.round(accuracy * 100)}%`} label="accuracy" />
          </View>
        </Card>

        <Eyebrow>READINESS</Eyebrow>
        <Card style={{ gap: 16 }}>
          {content.tests.map((t) => {
            const ids = questionsForTest(content, t.id).map((q) => q.id);
            const r = readinessForTest(progress, ids);
            return (
              <View key={t.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: fonts.uiSemi, fontSize: 16, color: theme.text }}>{t.label}</Text>
                  <Text style={{ fontFamily: fonts.uiBold, fontSize: 16, color: theme.text }}>{Math.round(r)}%</Text>
                </View>
                <ProgressBar value={r} />
              </View>
            );
          })}
          <Text style={{ fontFamily: fonts.ui, fontSize: 13, lineHeight: 19, color: theme.muted }}>
            Share of each bank you have answered right at least once.
          </Text>
        </Card>

        <View style={{ gap: 8 }}>
          <Row
            icon="refresh"
            title="Review mistakes"
            subtitle={due ? `${due} due today` : 'Nothing due today'}
            onPress={() => navigation.navigate('Session', { spec: { kind: 'review' } })}
          />
          <Row
            icon="study"
            title="Practice all mistakes now"
            subtitle={Object.keys(mistakes).length ? `${Object.keys(mistakes).length} saved, due or not` : 'None saved'}
            onPress={() => navigation.navigate('Session', { spec: { kind: 'allMistakes' } })}
          />
          <Row icon="flag" title="Flagged questions" subtitle={flaggedIds.length ? `${flaggedIds.length} saved` : 'None yet'} onPress={() => navigation.navigate('Flagged')} />
        </View>

        <Eyebrow>SETTINGS</Eyebrow>
        <Card style={{ gap: 20 }}>
          <View style={styles.setting}>
            <Icon name="moon" color={theme.text} />
            <Text style={[styles.label, { color: theme.text }]}>Dark mode</Text>
            <Switch
              value={settings.theme === 'dark'}
              onValueChange={(v) => updateSettings({ theme: v ? 'dark' : 'light' })}
              trackColor={{ true: theme.accent, false: theme.border }}
              thumbColor={theme.surface}
              accessibilityLabel="Dark mode"
            />
          </View>
          <View style={{ gap: 10 }}>
            <View style={styles.setting}>
              <Icon name="text" color={theme.text} />
              <Text style={[styles.label, { color: theme.text }]}>Question text size</Text>
            </View>
            <Segmented
              options={TEXT_SCALES.map((s) => ({ value: String(s), label: SCALE_LABELS[s] }))}
              value={String(settings.textScale)}
              onChange={(v) => updateSettings({ textScale: Number(v) as TextScale })}
            />
          </View>
          <View style={{ gap: 10 }}>
            <View style={styles.setting}>
              <Icon name="check" color={theme.text} />
              <Text style={[styles.label, { color: theme.text }]}>Daily goal</Text>
            </View>
            <Segmented
              options={DAILY_GOAL_CHOICES.map((g) => ({ value: String(g), label: String(g) }))}
              value={String(settings.dailyGoal)}
              onChange={(v) => updateSettings({ dailyGoal: Number(v) })}
            />
          </View>
          <Pressable accessibilityRole="button" onPress={() => setDateOpen(true)} style={styles.setting}>
            <Icon name="calendar" color={theme.text} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.text }]}>Exam date</Text>
              <Text style={{ fontFamily: fonts.ui, fontSize: 14, color: theme.muted, marginTop: 2 }}>
                {settings.examDate ? `${prettyDate(settings.examDate)}${daysLeft !== null && daysLeft >= 0 ? ` · ${daysLeft} days` : ''}` : 'Not set'}
              </Text>
            </View>
            <Icon name="chevron" color={theme.muted} size={18} />
          </Pressable>
        </Card>

        <Card style={{ gap: 12 }}>
          <View style={styles.setting}>
            <Icon name="refresh" color={theme.text} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.text }]}>Question bank</Text>
              <Text style={{ fontFamily: fonts.ui, fontSize: 14, color: theme.muted, marginTop: 2 }}>
                {content.questions.length.toLocaleString()} questions · v{content.version}
              </Text>
            </View>
            {checking ? <ActivityIndicator color={theme.accent} /> : null}
          </View>
          <Button label="Check for new questions" variant="secondary" onPress={checkUpdates} disabled={checking} />
          {note ? <Text style={{ fontFamily: fonts.ui, fontSize: 14, lineHeight: 20, color: theme.muted }}>{note}</Text> : null}
        </Card>

        <View style={{ gap: 8 }}>
          {!isPro ? <Row icon="info" title="Unlock Full Access" subtitle="Every question and all mock exams" onPress={() => navigation.navigate('Paywall')} /> : null}
          <Row icon="refresh" title="Restore purchase" onPress={restore} />
          <Row icon="info" title="About & sources" onPress={() => navigation.navigate('About')} />
          <Row icon="close" title="Reset progress" tone="danger" onPress={confirmReset} />
        </View>
      </View>

      <Modal visible={dateOpen} transparent animationType="fade" onRequestClose={() => setDateOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setDateOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: theme.surface }]} onPress={() => undefined}>
            <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 20, color: theme.text }}>When is your exam?</Text>
            <Text style={{ fontFamily: fonts.readSemi, fontSize: 24, color: theme.text, textAlign: 'center', marginVertical: 20 }}>{prettyDate(draftDate)}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[
                { l: '−7', n: -7 },
                { l: '−1', n: -1 },
                { l: '+1', n: 1 },
                { l: '+7', n: 7 },
                { l: '+30', n: 30 },
              ].map((b) => (
                <Button
                  key={b.l}
                  label={b.l}
                  variant="secondary"
                  style={{ flex: 1, paddingHorizontal: 0 }}
                  disabled={b.n < 0 && addDays(draftDate, b.n) < localDate()}
                  onPress={() => setDraftDate(addDays(draftDate, b.n))}
                />
              ))}
            </View>
            <Text style={{ fontFamily: fonts.ui, fontSize: 13, color: theme.muted, textAlign: 'center', marginTop: 8 }}>days</Text>
            <View style={{ gap: 8, marginTop: 16 }}>
              <Button
                label="Save date"
                onPress={() => {
                  updateSettings({ examDate: draftDate });
                  setDateOpen(false);
                }}
              />
              {settings.examDate ? (
                <Button
                  label="Clear date"
                  variant="ghost"
                  onPress={() => {
                    updateSettings({ examDate: null });
                    setDateOpen(false);
                  }}
                />
              ) : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  setting: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  label: { flex: 1, fontFamily: fonts.uiSemi, fontSize: 16 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: 32 },
});
