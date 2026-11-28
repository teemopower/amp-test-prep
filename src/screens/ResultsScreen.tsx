/**
 * Exam results — pass/fail against the test's pass mark, time used, and a
 * per-area breakdown with the weakest areas first so the next step is obvious.
 */
import { Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { testById, useContent } from '../content/loader';
import { fonts, spacing } from '../theme';
import { Button, Card, Eyebrow, IconButton, ProgressBar, Screen, useTheme } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

export default function ResultsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'Results'>>();
  const theme = useTheme();
  const content = useContent();
  const test = testById(content, params.test);
  const pct = params.total ? params.correct / params.total : 0;
  const passed = pct >= params.passMark;
  const areas = [...params.perArea].sort((a, b) => a.correct / a.total - b.correct / b.total);
  const minutes = Math.max(1, Math.round(params.seconds / 60));
  const missed = params.missedIds.length;
  const done = () => navigation.navigate('Tabs', { screen: 'Exam' });

  return (
    <Screen
      footer={
        <View style={{ paddingHorizontal: spacing.md, paddingTop: 10, gap: 8 }}>
          {missed > 0 ? (
            <Button
              label={`Review the ${missed} I missed`}
              onPress={() => navigation.replace('Session', { spec: { kind: 'ids', test: params.test, ids: params.missedIds, title: 'Missed on exam' } })}
            />
          ) : null}
          <Button label="Done" variant={missed > 0 ? 'ghost' : 'ink'} onPress={done} />
        </View>
      }
    >
      <View style={{ flexDirection: 'row', paddingHorizontal: 8, paddingTop: 8 }}>
        <IconButton icon="close" label="Close results" onPress={done} />
      </View>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Card tone={passed ? 'success' : 'danger'}>
          <Eyebrow color={passed ? theme.success : theme.danger}>{`${(test?.label ?? 'Mock exam').toUpperCase()} · ${passed ? 'PASS' : 'NOT YET'}`}</Eyebrow>
          <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 56, letterSpacing: -1.5, color: theme.text, marginTop: 6 }}>{Math.round(pct * 100)}%</Text>
          <Text style={{ fontFamily: fonts.ui, fontSize: 16, lineHeight: 24, color: theme.text }}>
            {params.correct} of {params.total} right · {Math.round(params.passMark * 100)}% needed · {minutes} min
          </Text>
          <Text style={{ fontFamily: fonts.read, fontSize: 16, lineHeight: 25, color: theme.muted, marginTop: 10 }}>
            {passed
              ? 'That would pass the written test. Keep your streak going so it sticks.'
              : `You were ${Math.max(1, Math.ceil(params.passMark * params.total) - params.correct)} right answers short. Work the weakest areas below, then try again.`}
          </Text>
        </Card>

        <Eyebrow>BY AREA · WEAKEST FIRST</Eyebrow>
        <Card style={{ gap: 16 }}>
          {areas.map((a) => {
            const v = a.total ? a.correct / a.total : 0;
            const weak = v < params.passMark;
            return (
              <View key={a.area} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <Text style={{ flex: 1, fontFamily: fonts.uiSemi, fontSize: 15, color: theme.text }}>{a.area}</Text>
                  <Text style={{ fontFamily: fonts.uiBold, fontSize: 15, color: weak ? theme.danger : theme.muted }}>
                    {a.correct}/{a.total}
                  </Text>
                </View>
                <ProgressBar value={v * 100} color={weak ? theme.danger : theme.success} />
              </View>
            );
          })}
        </Card>
      </View>
    </Screen>
  );
}
