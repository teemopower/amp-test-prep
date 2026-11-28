/**
 * AppNavigator — React Navigation (NOT Expo Router).
 *
 * Four tabs: Today · Study · Exam · Progress. Mistakes and flagged questions
 * live on Today (due reviews) and Progress (full lists).
 *
 * Focus-mode screens (practice session, mock exam, results, paywall, about,
 * flagged list) are pushed on a native stack above the tabs, so the tab bar
 * gets out of the way while reading.
 */
import { NavigationContainer, DefaultTheme, DarkTheme, type NavigatorScreenParams } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TodayScreen from '../screens/TodayScreen';
import StudyScreen from '../screens/StudyScreen';
import ExamHomeScreen from '../screens/ExamHomeScreen';
import ProgressScreen from '../screens/ProgressScreen';
import SessionScreen from '../screens/SessionScreen';
import ExamRunScreen from '../screens/ExamRunScreen';
import ResultsScreen from '../screens/ResultsScreen';
import PaywallScreen from '../screens/PaywallScreen';
import AboutScreen from '../screens/AboutScreen';
import FlaggedScreen from '../screens/FlaggedScreen';
import { Icon, useTheme, type IconName } from '../components/ui';
import { fonts } from '../theme';
import type { SessionSpec } from '../sessions';
import type { TestId } from '../content/types';

export type TabParamList = {
  Today: undefined;
  Study: undefined;
  Exam: undefined;
  Progress: undefined;
};

export interface ExamResultParams {
  test: TestId;
  total: number;
  correct: number;
  passMark: number;
  seconds: number;
  perArea: { area: string; total: number; correct: number }[];
  missedIds: string[];
}

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Session: { spec: SessionSpec };
  ExamRun: undefined;
  Results: ExamResultParams;
  Paywall: { reason?: string } | undefined;
  About: undefined;
  Flagged: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const TAB_ICONS: Record<keyof TabParamList, IconName> = {
  Today: 'today',
  Study: 'study',
  Exam: 'exam',
  Progress: 'progress',
};

function Tabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color }) => (
          <Icon name={TAB_ICONS[route.name]} color={color} stroke={focused ? 2.2 : 1.9} />
        ),
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          height: 64 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        // lineHeight keeps descenders from clipping on web exports.
        tabBarLabelStyle: { fontFamily: fonts.uiBold, fontSize: 12, lineHeight: 15, flexShrink: 0 },
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} />
      <Tab.Screen name="Study" component={StudyScreen} />
      <Tab.Screen name="Exam" component={ExamHomeScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const theme = useTheme();
  const base = theme.mode === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <NavigationContainer
      theme={{
        ...base,
        colors: { ...base.colors, background: theme.background, card: theme.surface, text: theme.text, border: theme.border, primary: theme.accent },
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Session" component={SessionScreen} />
        <Stack.Screen name="ExamRun" component={ExamRunScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Results" component={ResultsScreen} />
        <Stack.Screen name="Paywall" component={PaywallScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="About" component={AboutScreen} />
        <Stack.Screen name="Flagged" component={FlaggedScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
