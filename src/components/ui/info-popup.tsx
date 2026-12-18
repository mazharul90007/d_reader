import { BlurView } from 'expo-blur';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Overlays } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

import { useBlurTarget } from './screen';

export type Info = { title: string; text: string };

type Props = {
  /** The note to show. Nothing is drawn while this is null. */
  info: Info | null;
  onClose: () => void;
};

/**
 * A small note card over a blurred screen. Render it as a `Screen` overlay, so there is
 * something behind it to blur. Tapping outside the card, or the back button, closes it.
 */
export function InfoPopup({ info, onClose }: Props) {
  const theme = useTheme();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const blurTarget = useBlurTarget();
  const open = info !== null;

  useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [open, onClose]);

  if (!info) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(140)}
      style={styles.overlay}
    >
      <BlurView
        blurTarget={blurTarget ?? undefined}
        blurMethod="dimezisBlurView"
        intensity={45}
        tint={scheme}
        style={StyleSheet.absoluteFill}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, { backgroundColor: Overlays.backdrop }]}
      />
      <View pointerEvents="box-none" style={styles.center}>
        <Animated.View
          entering={ZoomIn.duration(200)}
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              boxShadow: `0px 12px 32px ${theme.barShadow}`,
            },
          ]}
        >
          <View style={[styles.badge, { backgroundColor: theme.backgroundElement }]}>
            <SymbolView
              name={{ ios: 'info.circle.fill', android: 'info', web: 'info' }}
              size={26}
              tintColor={theme.primary}
            />
          </View>
          <ThemedText accessibilityRole="header" type="smallBold" style={styles.title}>
            {info.title}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.text}>
            {info.text}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: theme.primary },
              pressed && styles.pressed,
            ]}
          >
            <ThemedText type="smallBold" style={{ color: theme.onPrimary }}>
              Got it
            </ThemedText>
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: 10,
    padding: 22,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    letterSpacing: 0.4,
  },
  text: {
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  button: {
    marginTop: 8,
    minWidth: 140,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
