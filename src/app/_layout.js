// _layout.js — root of the app (Expo Router). Every file in src/app/ is a screen;
// this layout wraps them all in a Stack navigator with our dark theme.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        {/* No swipe-back during a game, so a stray swipe cannot quit it */}
        <Stack.Screen name="game" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="history" />
        <Stack.Screen name="rules" options={{ presentation: 'modal' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
