/**
 * Study — every ACS area of a test with its own readiness bar. Search narrows
 * the list; tapping an area starts a practice session there.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { areasForTest, playableIds, questionsForArea, testById, useContent } from '../content/loader';
import { FREE_QUESTIONS_PER_TEST } from '../content/types';
import { correctOnceCount, useAppStore } from '../store';
import { fonts, spacing } from '../theme';
import { Chips, Icon, ProgressBar, Screen, Title, useTheme } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

export default function StudyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useTheme();
  const content = useContent();
  const progress = useAppStore((s) => s.progress);
  const isPro = useAppStore((s) => s.isPro);
  const selected = useAppStore((s) => s.settings.selectedTest);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const lastSession = useAppStore((s) => s.lastSession);
  const [query, setQuery] = useState('');

  const test = testById(content, selected) ?? content.tests[0];
  const allowed = useMemo(
    () => (test ? playableIds(content, test.id, isPro, FREE_QUESTIONS_PER_TEST) : new Set<string>()),
    [content, test, isPro],
  );
  if (!test) return <Screen><Title>Study</Title></Screen>;

  const q = query.trim().toLowerCase();
  const areas = areasForTest(content, test.id).filter((a) => !q || a.toLowerCase().includes(q));

  return (
    <Screen>
      <Title>Study</Title>
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <View style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Icon name="search" color={theme.muted} size={18} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${areasForTest(content, test.id).length} ${test.label} areas`}
            placeholderTextColor={theme.muted}
            accessibilityLabel="Search areas"
            style={{ flex: 1, fontFamily: fonts.ui, fontSize: 15, color: theme.text, minHeight: 46 }}
          />
        </View>
      </View>
      {content.tests.length > 1 ? (
        <View style={{ paddingBottom: spacing.md }}>
          <Chips options={content.tests.map((t) => ({ value: t.id, label: t.label }))} value={test.id} onChange={(v) => updateSettings({ selectedTest: v })} />
        </View>
      ) : null}

      <View style={{ paddingHorizontal: spacing.lg, gap: 10 }}>
        {areas.length === 0 ? (
          <Text style={{ fontFamily: fonts.ui, fontSize: 15, color: theme.muted }}>No areas match “{query}”.</Text>
        ) : null}
        {areas.map((area) => {
          const qs = questionsForArea(content, test.id, area);
          const right = correctOnceCount(progress, qs.map((x) => x.id));
          const pct = qs.length ? Math.round((right / qs.length) * 100) : 0;
          const free = qs.filter((x) => allowed.has(x.id)).length;
          const inProgress = lastSession?.test === test.id && lastSession.area === area;
          const sub = !isPro && free === 0 ? 'Full Access' : inProgress ? `${right} of ${qs.length} · in progress` : right === 0 ? 'Not started' : `${pct}% ready`;
          return (
            <Pressable
              key={area}
              accessibilityRole="button"
              accessibilityLabel={`${area}, ${qs.length} questions, ${sub}`}
              onPress={() => (!isPro && free === 0 ? navigation.navigate('Paywall', { reason: area }) : navigation.navigate('Session', { spec: { kind: 'area', test: test.id, area } }))}
              style={({ pressed }) => [styles.area, { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.8 : 1 }]}
            >
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <Text style={{ flex: 1, fontFamily: fonts.uiBold, fontSize: 16, lineHeight: 22, color: theme.text }}>{area}</Text>
                <Text style={{ fontFamily: fonts.uiBold, fontSize: 13, color: theme.muted }}>{qs.length} Qs</Text>
              </View>
              <ProgressBar value={pct} />
              <Text style={{ fontFamily: fonts.uiSemi, fontSize: 13, color: inProgress ? theme.accent : theme.muted }}>{sub}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1 },
  area: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 10 },
});
