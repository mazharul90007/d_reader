import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useEffect, type ReactNode } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { HEADER_HEIGHT, HeaderBar, HeaderButton } from '@/components/ui/header-bar';
import { useTheme } from '@/hooks/use-theme';

export const READER_HEADER_HEIGHT = HEADER_HEIGHT;

type Props = {
  visible: boolean;
  title: string;
  /** Top safe area inset, measured while the status bar was showing. */
  topInset: number;
  right?: ReactNode;
  /** While locked, the header is replaced by an unlock button and the reader cannot be left. */
  locked: boolean;
  /** The lock button is left out without it. */
  onLock?: () => void;
  onUnlock: () => void;
};

/**
 * The reader's top bar. It floats over the page, so showing or hiding it never changes
 * the page size. The system status bar comes and goes with it.
 */
export function ReaderHeader({
  visible,
  title,
  topInset,
  right,
  locked,
  onLock,
  onUnlock,
}: Props) {
  const theme = useTheme();
  const height = READER_HEADER_HEIGHT + topInset;
  const shown = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    shown.set(withTiming(visible ? 1 : 0, { duration: 220, reduceMotion: ReduceMotion.System }));
  }, [visible, shown]);

  useEffect(() => {
    if (!locked) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [locked]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.get() > 0 ? 1 : 0,
    transform: [{ translateY: (shown.get() - 1) * height }],
  }));

  return (
    <>
      <StatusBar hidden={!visible} animated />
      <Stack.Screen options={{ gestureEnabled: !locked }} />
      {locked && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unlock screen"
          onPress={onUnlock}
          style={[styles.side, styles.unlock, { top: topInset }]}>
          <View
            style={[
              styles.unlockCircle,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <SymbolView
              name={{ ios: 'lock.open.fill', android: 'lock_open', web: 'lock_open' }}
              size={22}
              tintColor={theme.text}
            />
          </View>
        </Pressable>
      )}
      <HeaderBar
        title={title}
        topInset={topInset}
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
        style={[styles.header, { pointerEvents: visible ? 'auto' : 'none' }, style]}
        right={
          <>
            {right && <View style={styles.side}>{right}</View>}
            {onLock && (
              <HeaderButton
                label="Lock screen"
                icon={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
                variant="brand"
                onPress={onLock}
              />
            )}
            {!right && !onLock && <View style={styles.edge} />}
          </>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100000,
  },
  edge: {
    width: 8,
  },
  side: {
    width: 48,
    height: READER_HEADER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlock: {
    position: 'absolute',
    right: 8,
    zIndex: 100000,
  },
  unlockCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.75,
  },
});
