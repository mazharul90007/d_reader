import { BlurTargetView } from 'expo-blur';
import {
  createContext,
  useContext,
  useRef,
  type ComponentRef,
  type PropsWithChildren,
  type ReactNode,
  type RefObject,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BlurTargetContext = createContext<RefObject<ComponentRef<typeof BlurTargetView> | null> | null>(null);

/** The part of the screen an `overlay` can blur. Null outside a `Screen`. */
export function useBlurTarget() {
  return useContext(BlurTargetContext);
}

/** Shared container for top-level (tab) screens. */
export function Screen({
  title,
  action,
  overlay,
  children,
}: PropsWithChildren<{
  title: string;
  action?: ReactNode;
  /** Drawn over the whole screen, outside the part that blurs. Read `useBlurTarget` in it. */
  overlay?: ReactNode;
}>) {
  const theme = useTheme();
  const blurTarget = useRef<ComponentRef<typeof BlurTargetView> | null>(null);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <BlurTargetContext value={blurTarget}>
        <BlurTargetView ref={blurTarget} style={styles.container}>
          <View style={[styles.content, styles.header]}>
            <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
              {title}
            </ThemedText>
            {action}
          </View>
          {children}
        </BlurTargetView>
        {overlay}
      </BlurTargetContext>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    // Takes the free width. Some Android system fonts draw wider than they measure,
    // and a box sized to the text would cut off the last letter.
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: Spacing.three,
  },
});
