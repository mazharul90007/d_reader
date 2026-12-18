import { LinearGradient } from 'expo-linear-gradient';
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnColor } from '@/constants/colors';
import { TabBar } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Icon = SymbolViewProps['name'];

const tabs = [
  {
    name: 'index',
    href: '/',
    label: 'Home',
    icon: { ios: 'house', android: 'home', web: 'home' },
    activeIcon: { ios: 'house.fill', android: 'home', web: 'home' },
  },
  {
    name: 'library',
    href: '/library',
    label: 'Library',
    icon: { ios: 'books.vertical', android: 'menu_book', web: 'menu_book' },
    activeIcon: { ios: 'books.vertical.fill', android: 'menu_book', web: 'menu_book' },
  },
  {
    name: 'settings',
    href: '/settings',
    label: 'Settings',
    icon: { ios: 'gearshape', android: 'settings', web: 'settings' },
    activeIcon: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  },
] as const;

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <FloatingBar>
          {tabs.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton label={tab.label} icon={tab.icon} activeIcon={tab.activeIcon} />
            </TabTrigger>
          ))}
        </FloatingBar>
      </TabList>
    </Tabs>
  );
}

function FloatingBar({ style, children, ...props }: ComponentProps<typeof View>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View {...props} style={[styles.container, { bottom: Math.max(insets.bottom, TabBar.margin) }]}>
      <View
        style={[styles.bar, {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          boxShadow: `0px 10px 30px ${theme.barShadow}`,
        }]}>
        {children}
      </View>
    </View>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & {
  ref?: ComponentProps<typeof Pressable>['ref'];
  label: string;
  icon: Icon;
  activeIcon: Icon;
};

function TabButton({ label, icon, activeIcon, isFocused, style, ...props }: TabButtonProps) {
  const theme = useTheme();
  const active = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    active.set(
      withTiming(isFocused ? 1 : 0, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [isFocused, active]);

  const itemStyle = useAnimatedStyle(() => ({
    flexGrow: interpolate(active.get(), [0, 1], [1, 2.1]),
  }));
  const pillStyle = useAnimatedStyle(() => ({
    opacity: active.get(),
    transform: [{ scale: interpolate(active.get(), [0, 1], [0.7, 1]) }],
  }));

  return (
    <Animated.View style={[styles.item, itemStyle]}>
      <Pressable
        {...props}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: !!isFocused }}
        style={styles.button}>
        <Animated.View style={[styles.pill, pillStyle]}>
          <LinearGradient
            colors={theme.brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <SymbolView
          name={isFocused ? activeIcon : icon}
          size={23}
          tintColor={isFocused ? OnColor.text : theme.textSecondary}
        />
        {isFocused && (
          <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.label, { minWidth: label.length * 9 }]}>
            {label}
          </Animated.Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
    pointerEvents: 'box-none',
  },
  bar: {
    width: '100%',
    maxWidth: 420,
    height: TabBar.height,
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: 7,
    gap: 4,
    borderRadius: TabBar.height / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  item: {
    flexBasis: 0,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  pill: {
    ...StyleSheet.absoluteFill,
    borderRadius: TabBar.height / 2,
    overflow: 'hidden',
  },
  label: {
    color: OnColor.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    // With the minWidth set on each label, this leaves slack for Android system fonts
    // that draw wider than they measure. Without it the label is truncated.
    flexShrink: 1,
  },
});
