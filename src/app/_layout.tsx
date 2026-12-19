import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { PdfRendererHost } from '@/features/reader/formats/pdf/pdf-renderer-host';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { pruneReadingLog } from '@/services/reading-goal/reading-goal';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = useTheme();
  useEffect(pruneReadingLog, []);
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
      {/* What the status bar returns to after a reader has hidden it. */}
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <ThemeProvider value={navigationTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* Draws its own header, shared with the readers. */}
          <Stack.Screen name="files" options={{ headerShown: false }} />
          <Stack.Screen name="open" options={{ headerShown: false, animation: 'none' }} />
          <Stack.Screen name="reader/[id]" options={{
              // Readers draw their own header, which hides while reading.
              headerShown: false,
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
