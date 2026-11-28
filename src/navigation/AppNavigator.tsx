/**
 * AppNavigator — bottom-tab navigator (React Navigation, NOT Expo Router).
 *
 * 6 tabs: Home · Study · Practice · Mock Exam · Mistakes · Progress.
 * A native stack wraps the tabs so the Paywall can be pushed from any
 * tab (e.g. from a locked question card).
 */
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import StudyScreen from '../screens/StudyScreen';
import PracticeScreen from '../screens/PracticeScreen';
import MockExamScreen from '../screens/MockExamScreen';
import MistakesScreen from '../screens/MistakesScreen';
import ProgressScreen from '../screens/ProgressScreen';
import PaywallScreen from '../screens/PaywallScreen';
import { getTheme } from '../theme';
import { useAppStore } from '../store';

export type TabParamList = {
  Home: undefined;
  Study: undefined;
  Practice: undefined;
  MockExam: undefined;
  Mistakes: undefined;
  Progress: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  Paywall: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const TAB_ICONS: Record<keyof TabParamList, string> = {
  Home: '🏠',
  Study: '📖',
  Practice: '✏️',
  MockExam: '📝',
  Mistakes: '🔁',
  Progress: '📊',
};

function Tabs() {
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => (
          <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.6 }}>{TAB_ICONS[route.name]}</Text>
        ),
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        // lineHeight is required: on web (react-native-web) the label's
        // line box collapses and clips descenders. 14px fixes web and is
        // identical on native. flexShrink: 0 stops the tab item's column
        // flex layout from squeezing the label below its line height.
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', lineHeight: 14, flexShrink: 0 },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Study" component={StudyScreen} />
      <Tab.Screen name="Practice" component={PracticeScreen} />
      <Tab.Screen name="MockExam" component={MockExamScreen} options={{ tabBarLabel: 'Mock Exam' }} />
      <Tab.Screen name="Mistakes" component={MistakesScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const theme = getTheme(useAppStore((s) => s.settings.theme));
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: theme.surface },
          headerTintColor: theme.text,
          headerTitleStyle: { fontSize: 18 },
        }}
      >
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="Paywall"
          component={PaywallScreen}
          options={{ title: 'Full Access' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
