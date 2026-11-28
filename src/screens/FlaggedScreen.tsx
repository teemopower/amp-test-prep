/**
 * Flagged — questions the user saved to revisit or report. Practise them as a
 * set, or report/unflag one at a time.
 */
import { Linking, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { questionById, testById, useContent } from '../content/loader';
import { SUPPORT_EMAIL } from '../components/QuestionView';
import { useAppStore } from '../store';
import { fonts, spacing } from '../theme';
import { Button, Card, IconButton, Screen, useTheme } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

export default function FlaggedScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useTheme();
  const content = useContent();
  const flaggedIds = useAppStore((s) => s.flaggedIds);
  const toggleFlag = useAppStore((s) => s.toggleFlag);
  const questions = flaggedIds.map((id) => questionById(content, id)).filter((q) => q !== undefined);

  const report = (id: string) => {
    const subject = encodeURIComponent(`Question ${id}`);
    const body = encodeURIComponent(`Question ${id} (content v${content.version})\n\nWhat looks wrong:\n`);
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`).catch(() => undefined);
  };

  return (
    <Screen
      footer={
        questions.length > 0 ? (
          <View style={{ paddingHorizontal: spacing.md, paddingTop: 10 }}>
            <Button
              label={`Practice these ${questions.length}`}
              onPress={() =>
                navigation.navigate('Session', {
                  spec: { kind: 'ids', test: questions[0].test, ids: questions.map((q) => q.id), title: 'Flagged' },
                })
              }
            />
          </View>
        ) : undefined
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingTop: 8 }}>
        <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
        <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 20, color: theme.text, marginLeft: 4 }}>Flagged</Text>
      </View>
      <View style={{ paddingHorizontal: spacing.lg, gap: 10, paddingTop: spacing.sm }}>
        {questions.length === 0 ? (
          <Text style={{ fontFamily: fonts.read, fontSize: 17, lineHeight: 27, color: theme.muted, marginTop: 24 }}>
            Tap the flag on any question to save it here, to revisit later or to report a problem.
          </Text>
        ) : (
          questions.map((q) => (
            <Card key={q.id} style={{ gap: 10 }}>
              <Text style={{ fontFamily: fonts.uiBold, fontSize: 12, letterSpacing: 0.5, color: theme.muted }}>
                {(testById(content, q.test)?.label ?? q.test).toUpperCase()} · {q.area.toUpperCase()}
              </Text>
              <Text style={{ fontFamily: fonts.read, fontSize: 16, lineHeight: 25, color: theme.text }} numberOfLines={4}>
                {q.stem}
              </Text>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <Pressable accessibilityRole="button" onPress={() => report(q.id)} hitSlop={12}>
                  <Text style={{ fontFamily: fonts.uiBold, fontSize: 14, color: theme.accent }}>Report a problem</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => toggleFlag(q.id)} hitSlop={12}>
                  <Text style={{ fontFamily: fonts.uiBold, fontSize: 14, color: theme.muted }}>Unflag</Text>
                </Pressable>
              </View>
            </Card>
          ))
        )}
      </View>
    </Screen>
  );
}
