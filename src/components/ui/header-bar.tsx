import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { OnColor } from '@/constants/colors';
import { useTheme } from '@/hooks/use-theme';

/** Height of the bar below the status bar. */
export const HEADER_HEIGHT = 56;

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

type Props = Omit<ViewProps, 'style'> & {
  /** May be an animated style. */
  style?: ComponentProps<typeof Animated.View>['style'];
  title: string;
  /** Top safe area inset. The bar grows by this much so it sits under the status bar. */
  topInset: number;
  /** Defaults to going back. */
  onBack?: () => void;
  right?: ReactNode;
};

/**
 * The app's top bar: a rounded surface with a back button, the title and room for
 * buttons on the right. It has no position of its own. A screen places it in the layout,
 * and the reader floats it over the page.
 */
export function HeaderBar({ title, topInset, onBack = goBack, right, style, ...rest }: Props) {
  const theme = useTheme();

  return (
    <Animated.View
      {...rest}
      style={[
        styles.bar,
        {
          height: HEADER_HEIGHT + topInset,
          paddingTop: topInset,
          backgroundColor: theme.surface,
          borderColor: theme.border,
          boxShadow: `0px 6px 20px ${theme.barShadow}`,
        },
        style,
      ]}>
      <HeaderButton
        label="Back"
        icon={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
        onPress={onBack}
      />
      <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      {right ?? <View style={styles.edge} />}
    </Animated.View>
  );
}

/** A top bar for a screen in the stack. Sets the status bar inset itself. */
export function AppHeader({ title, onBack, right }: Omit<Props, 'topInset'>) {
  const insets = useSafeAreaInsets();
  return (
    <HeaderBar
      title={title}
      topInset={insets.top}
      onBack={onBack}
      right={right}
      // Keeps the shadow above the content that follows.
      style={styles.inFlow}
    />
  );
}

type ButtonProps = {
  label: string;
  icon: ComponentProps<typeof SymbolView>['name'];
  onPress: () => void;
  /** `soft` is a quiet circle. `brand` is the accent gradient, for the main action. */
  variant?: 'soft' | 'brand';
};

/** A round icon button sized for the bar. */
export function HeaderButton({ label, icon, onPress, variant = 'soft' }: ButtonProps) {
  const theme = useTheme();
  const brand = variant === 'brand';
  const symbol = (
    <SymbolView
      name={icon}
      size={brand ? 20 : 22}
      tintColor={brand ? OnColor.text : theme.text}
    />
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.side, pressed && styles.pressed]}>
      {brand ? (
        <LinearGradient
          colors={theme.brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.circle}>
          {symbol}
        </LinearGradient>
      ) : (
        <View style={[styles.circle, { backgroundColor: theme.backgroundElement }]}>{symbol}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  inFlow: {
    zIndex: 1,
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  edge: {
    width: 8,
  },
  pressed: {
    opacity: 0.6,
  },
  /** The touch area around a button. */
  side: {
    width: 48,
    height: HEADER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    marginHorizontal: 8,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
});
