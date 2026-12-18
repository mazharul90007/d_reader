import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/themed-text';
import { OnColor, StatusColors } from '@/constants/colors';
import { useTheme } from '@/hooks/use-theme';

const THUMB = 48;
const PADDING = 4;
/** How much of the track the thumb must cover before letting go confirms. */
const CONFIRM_AT = 0.85;

/** A slider that calls `onConfirm` once its thumb is dragged from the left end to the right. */
export function SwipeToRemove({ onConfirm }: { onConfirm: () => void }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const max = Math.max(0, width - THUMB - PADDING * 2);
  const x = useSharedValue(0);
  const done = useSharedValue(false);

  const confirm = () => onConfirm();

  const pan = usePanGesture({
    onUpdate: (event) => {
      'worklet';
      if (done.get()) return;
      x.set(Math.min(max, Math.max(0, event.translationX)));
    },
    onDeactivate: (event) => {
      'worklet';
      if (done.get()) return;
      if (!event.canceled && max > 0 && x.get() >= max * CONFIRM_AT) {
        done.set(true);
        x.set(
          withTiming(max, { duration: 120 }, (finished) => {
            if (finished) scheduleOnRN(confirm);
          }),
        );
      } else {
        x.set(withTiming(0, { duration: 220 }));
      }
    },
  });

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const fillStyle = useAnimatedStyle(() => ({ width: x.get() + THUMB + PADDING * 2 }));
  const labelStyle = useAnimatedStyle(() => ({
    opacity: max > 0 ? Math.max(0, 1 - (x.get() / max) * 1.6) : 1,
  }));

  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel="Remove from library"
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate') onConfirm();
      }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
      <Animated.View style={[styles.fill, fillStyle]} />
      <Animated.View style={[styles.labelBox, labelStyle]}>
        <ThemedText numberOfLines={1} themeColor="textSecondary" style={styles.label}>
          Swipe to remove
        </ThemedText>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.thumb, thumbStyle]}>
          <SymbolView
            name={{ ios: 'chevron.right.2', android: 'keyboard_double_arrow_right', web: 'keyboard_double_arrow_right' }}
            size={26}
            tintColor={OnColor.text}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    alignSelf: 'stretch',
    height: THUMB + PADDING * 2,
    borderRadius: 999,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 999,
    backgroundColor: StatusColors.error,
    opacity: 0.18,
  },
  labelBox: {
    position: 'absolute',
    left: THUMB + PADDING,
    right: PADDING * 3,
    pointerEvents: 'none',
  },
  label: {
    textAlign: 'center',
    fontWeight: '600',
  },
  thumb: {
    position: 'absolute',
    left: PADDING,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: StatusColors.error,
  },
});
