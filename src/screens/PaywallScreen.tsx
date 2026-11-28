/**
 * Paywall — one-time Full Access unlock ($29.99): every question in all
 * three tests, all mock exams, no limits. The free tier is the first 50
 * questions per test.
 *
 * Payments are NOT wired yet (no RevenueCat project / Play product /
 * public key). The Buy button reports that honestly instead of failing;
 * see src/payments.ts.
 */
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { FREE_QUESTIONS_PER_TEST } from '../content/types';
import {
  FULL_ACCESS_PRICE,
  purchaseFullAccess,
  restorePurchases,
  UNCONFIGURED_MESSAGE,
} from '../payments';
import { useAppStore } from '../store';
import { getTheme, spacing, type } from '../theme';
import { Card, PrimaryButton, SecondaryButton, SectionTitle } from '../components/ui';

export default function PaywallScreen() {
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  const isPro = useAppStore((s) => s.isPro);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    const result = await purchaseFullAccess();
    if (result.ok) {
      setMessage('Full Access unlocked — thank you! The whole bank is yours.');
    } else if (result.reason === 'cancelled') {
      setMessage('Purchase cancelled — no charge was made.');
    } else {
      setMessage(result.message ?? UNCONFIGURED_MESSAGE);
    }
    setBusy(false);
  };

  const restore = async () => {
    setBusy(true);
    setMessage(null);
    const result = await restorePurchases();
    if (result.ok) {
      setMessage(
        result.isPro
          ? 'Full Access restored — welcome back!'
          : 'No previous purchase found for this account.',
      );
    } else {
      setMessage(result.message ?? UNCONFIGURED_MESSAGE);
    }
    setBusy(false);
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Full Access</Text>
      {isPro ? (
        <Card theme={theme}>
          <Text style={[styles.body, { color: theme.text }]}>
            You already have Full Access — every question in all three tests is unlocked.
          </Text>
        </Card>
      ) : (
        <>
          <Card theme={theme} style={{ marginBottom: spacing.md }}>
            <SectionTitle theme={theme}>One-time {FULL_ACCESS_PRICE}</SectionTitle>
            <Text style={[styles.body, { color: theme.text }]}>✓ All questions — General, Airframe & Powerplant</Text>
            <Text style={[styles.body, { color: theme.text }]}>✓ All mock exams under real conditions</Text>
            <Text style={[styles.body, { color: theme.text }]}>✓ Mistakes review & spaced repetition</Text>
            <Text style={[styles.body, { color: theme.text }]}>✓ No subscription — pay once, keep it</Text>
            <Text style={[styles.body, { color: theme.muted }]}>
              Free tier: the first {FREE_QUESTIONS_PER_TEST} questions per test.
            </Text>
          </Card>
          <PrimaryButton
            label={busy ? 'Working…' : `Unlock Full Access — ${FULL_ACCESS_PRICE}`}
            onPress={buy}
            theme={theme}
            disabled={busy}
          />
          <SecondaryButton
            label="Restore Purchases"
            onPress={restore}
            theme={theme}
            style={{ marginTop: spacing.sm }}
          />
          {message !== null && (
            <Text style={[styles.message, { color: theme.muted }]}>{message}</Text>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: spacing.md,
  },
  body: {
    fontSize: type.body,
    lineHeight: type.body * 1.5,
    marginBottom: spacing.xs,
  },
  message: {
    fontSize: type.body,
    lineHeight: type.body * 1.5,
    marginTop: spacing.md,
  },
});
