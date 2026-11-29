/**
 * About — what the app is (and is not), where the content comes from, and
 * the legal/support links. Kept honest: not FAA-affiliated, content drafted
 * from public-domain FAA handbooks and not reviewed by a certificated mechanic.
 */
import Constants from 'expo-constants';
import { Linking, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useContent } from '../content/loader';
import { SUPPORT_EMAIL } from '../components/QuestionView';
import { fonts, spacing } from '../theme';
import { Card, Eyebrow, IconButton, Row, Screen, useTheme } from '../components/ui';

export const SITE = 'https://teemopower.github.io/amp-test-prep';

const SOURCES = [
  { title: 'Aviation Maintenance Technician Handbook — General', code: 'FAA-H-8083-30B', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/amt_general_handbook' },
  { title: 'Aviation Maintenance Technician Handbook — Airframe', code: 'FAA-H-8083-31B', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/amt_airframe_handbook' },
  { title: 'Aviation Maintenance Technician Handbook — Powerplant', code: 'FAA-H-8083-32B', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/amt_powerplant_handbook' },
  { title: 'Aviation Mechanic Airman Certification Standards', code: 'FAA-S-ACS-1', url: 'https://www.faa.gov/training_testing/testing/acs' },
];

export default function AboutScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const content = useContent();
  const open = (url: string) => Linking.openURL(url).catch(() => undefined);
  const body = { fontFamily: fonts.read, fontSize: 16, lineHeight: 26, color: theme.text } as const;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingTop: 8 }}>
        <IconButton icon="back" label="Back" onPress={() => navigation.goBack()} />
        <Text style={{ fontFamily: fonts.uiHeavy, fontSize: 20, color: theme.text, marginLeft: 4 }}>About</Text>
      </View>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingTop: spacing.sm }}>
        <Card tone="danger">
          <Text style={{ fontFamily: fonts.uiBold, fontSize: 15, lineHeight: 22, color: theme.text }}>
            Not affiliated with or endorsed by the FAA. A study aid only; it does not replace approved training or the official test.
          </Text>
        </Card>
        <Text style={body}>
          Questions are written from the public-domain FAA handbooks and certification standards below, with a handbook reference on every answer. They were drafted with software help and spot-checked, but not reviewed by a certificated A&P mechanic. If something looks wrong, tap “Report a problem” under the answer.
        </Text>

        <Eyebrow>SOURCES</Eyebrow>
        <View style={{ gap: 8 }}>
          {SOURCES.map((s) => (
            <Row key={s.code} title={s.code} subtitle={s.title} onPress={() => open(s.url)} />
          ))}
        </View>

        <Eyebrow>HELP & LEGAL</Eyebrow>
        <View style={{ gap: 8 }}>
          <Row icon="mail" title="Contact support" subtitle={SUPPORT_EMAIL} onPress={() => open(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('A&P Test Prep')}`)} />
          <Row icon="info" title="Privacy policy" onPress={() => open(`${SITE}/privacy/`)} />
          <Row icon="info" title="Terms of use" onPress={() => open(`${SITE}/terms/`)} />
        </View>

        <Text style={{ fontFamily: fonts.ui, fontSize: 13, color: theme.muted, textAlign: 'center', marginTop: spacing.sm }}>
          Version {Constants.expoConfig?.version ?? '1.0.0'} · Questions v{content.version} · {content.questions.length.toLocaleString()} questions
        </Text>
      </View>
    </Screen>
  );
}
