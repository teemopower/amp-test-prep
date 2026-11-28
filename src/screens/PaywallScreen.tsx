/**
 * Paywall — one-time Full Access unlock. Free tier is the first
 * FREE_QUESTIONS_PER_TEST questions of each test. Payments report honestly
 * when RevenueCat is not configured yet (see src/payments.ts).
 */
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { FREE_QUESTIONS_PER_TEST } from '../content/types';
import { useContent } from '../content/loader';
import { FULL_ACCESS_PRICE, isReviewCode, purchaseFullAccess, restorePurchases, UNCONFIGURED_MESSAGE } from '../payments';
import { useAppStore } from '../store';
import { fonts, radius, spacing } from '../theme';
import { Button, Card, Icon, IconButton, Screen, useTheme } from '../components/ui';
import type { RootStackParamList } from '../navigation/AppNavigator';

function Perk({ title, body }: { title: string; body: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 14 }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: theme.accentSoft, alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
        <Icon name="check" color={theme.accent} size={16} stroke={2.4} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.uiBold, fontSize: 16, color: theme.text }}>{title}</Text>
        <Text style={{ fontFamily: fonts.ui, fontSize: 15, lineHeight: 22, color: theme.muted, marginTop: 2 }}>{body}</Text>
      </View>
    </View>
  );
}

export default function PaywallScreen() {
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'Paywall'>>();
  const theme = useTheme();
  const content = useContent();
  const isPro = useAppStore((s) => s.isPro);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const unlockWithCode = useAppStore((s) => s.unlockWithCode);

  const applyCode = () => {
    if (isReviewCode(code)) {
      unlockWithCode();
      setCodeOpen(false);
      setMessage('Code accepted. Full Access is unlocked on this device.');
    } else {
      setMessage("That code isn't valid.");
    }
  };
  const total = content.questions.length;
  const testNames = content.tests.map((t) => t.label).join(', ');

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    const r = await purchaseFullAccess();
    setBusy(false);
    if (r.ok) setMessage('Full Access unlocked. Thank you!');
    else if (r.reason === 'cancelled') setMessage('Purchase cancelled. You were not charged.');
    else setMessage(r.message ?? UNCONFIGURED_MESSAGE);
  };

  const restore = async () => {
    setBusy(true);
    setMessage(null);
    const r = await restorePurchases();
    setBusy(false);
    if (r.ok) setMessage(r.isPro ? 'Full Access restored. Welcome back.' : 'No earlier purchase found on this Google account.');
    else setMessage(r.message ?? UNCONFIGURED_MESSAGE);
  };

  return (
    <Screen
      footer={
        isPro ? (
          <View style={{ paddingHorizontal: spacing.md, paddingTop: 10 }}>
            <Button label="Done" variant="ink" onPress={() => navigation.goBack()} />
          </View>
        ) : (
          <View style={{ paddingHorizontal: spacing.md, paddingTop: 10, gap: 6 }}>
            <Button label={busy ? 'Working…' : `Unlock for ${FULL_ACCESS_PRICE}`} onPress={buy} disabled={busy} />
            <Button label="Restore purchase" variant="ghost" onPress={restore} disabled={busy} />
          </View>
        )
      }
    >
      <View style={{ flexDirection: 'row', paddingHorizontal: 8, paddingTop: 8 }}>
        <IconButton icon="close" label="Close" onPress={() => navigation.goBack()} />
      </View>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 13, letterSpacing: 0.5, color: theme.accent }}>
          {(params?.reason ?? 'Full Access').toUpperCase()}
        </Text>
        <Text style={{ fontFamily: fonts.readSemi, fontSize: 32, lineHeight: 40, color: theme.text }}>
          {isPro ? 'You have Full Access.' : 'Study the whole bank, once and for all.'}
        </Text>
        {isPro ? (
          <Text style={{ fontFamily: fonts.ui, fontSize: 16, lineHeight: 24, color: theme.muted }}>Every question and every mock exam is unlocked on this account.</Text>
        ) : (
          <>
            <Card style={{ gap: 18 }}>
              <Perk title={`All ${total.toLocaleString()} questions`} body={`${testNames}, including every new question we add.`} />
              <Perk title="Timed mock exams" body="Real question counts, time limits and pass marks." />
              <Perk title="Pay once" body={`${FULL_ACCESS_PRICE}, no subscription, no ads.`} />
            </Card>
            <Text style={{ fontFamily: fonts.ui, fontSize: 14, lineHeight: 21, color: theme.muted, textAlign: 'center' }}>
              Free: the first {FREE_QUESTIONS_PER_TEST} questions of every test.
            </Text>
            {codeOpen ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={code}
                  onChangeText={setCode}
                  placeholder="Enter code"
                  placeholderTextColor={theme.muted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  onSubmitEditing={applyCode}
                  accessibilityLabel="Access code"
                  style={{
                    flex: 1,
                    minHeight: 48,
                    borderRadius: radius.lg,
                    borderWidth: 1,
                    borderColor: theme.border,
                    backgroundColor: theme.surface,
                    paddingHorizontal: 14,
                    fontFamily: fonts.uiSemi,
                    fontSize: 16,
                    color: theme.text,
                  }}
                />
                <Button label="Apply" variant="secondary" onPress={applyCode} disabled={!code.trim()} />
              </View>
            ) : (
              <Pressable accessibilityRole="button" onPress={() => setCodeOpen(true)} hitSlop={12} style={{ alignSelf: 'center', minHeight: 32, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.uiBold, fontSize: 14, color: theme.muted }}>Have a code?</Text>
              </Pressable>
            )}
          </>
        )}
        {message ? (
          <Card tone="accent">
            <Text style={{ fontFamily: fonts.uiBold, fontSize: 15, lineHeight: 22, color: theme.onAccent }}>{message}</Text>
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}
