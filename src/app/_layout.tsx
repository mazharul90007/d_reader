import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { PdfRendererHost } from '@/features/reader/formats/pdf/pdf-renderer-host';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = useTheme();
  const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.primary,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Before the navigator, so it sits invisibly behind every screen. */}
      <PdfRendererHost />
      <ThemeProvider value={navigationTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="reader/[id]" options={{
              headerTransparent: false,
              headerBackButtonDisplayMode: 'minimal',
              // Horizontal swipes belong to the page turn, not to back navigation.
              gestureEnabled: false,
              fullScreenGestureEnabled: false,
            }} />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
