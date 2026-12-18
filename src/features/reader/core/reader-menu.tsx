import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  Easing,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import {
  AppThemes,
  OnColor,
  Overlays,
  ReadingThemes,
  type ReadingTheme,
  type ThemeName,
} from '@/constants/colors';
import { usePageColor } from '@/hooks/use-page-color';
import { PageDesigns, usePageDesign, type PageDesign } from '@/hooks/use-page-design';
import { useReadingMode } from '@/hooks/use-reading-mode';
import { useTheme, useThemeName } from '@/hooks/use-theme';
import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

import { PaperLayers } from './paper-layers';

type Icon = SymbolViewProps['name'];

const reduceMotion = ReduceMotion.System;
/** Pause between one option appearing and the next. */
const STAGGER = 55;

/** `delay` holds back the appearing only, so a closing menu does not wait. */
function useProgress(active: boolean, delay = 0) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(
      withDelay(
        active ? delay : 0,
        withTiming(active ? 1 : 0, {
          duration: active ? 280 : 140,
          easing: active ? Easing.out(Easing.back(1.4)) : Easing.out(Easing.cubic),
          reduceMotion,
        }),
      ),
    );
  }, [active, delay, progress]);
  return progress;
}

function useRiseStyle(progress: SharedValue<number>) {
  return useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, progress.get())),
    transform: [{ translateY: interpolate(progress.get(), [0, 1], [24, 0]) }],
  }));
}

/**
 * The floating button in the bottom right corner of a reader, and the actions that
 * rise out of it. `visible` follows the reader's header.
 */
export function ReaderMenu({
  document,
  visible,
  bottomInset,
  pageColors = false,
  pageDesigns = false,
  onGoToPage,
}: {
  document: DocumentItem;
  visible: boolean;
  bottomInset: number;
  /** Opens the go to page dialog. The button is left out without it. */
  onGoToPage?: () => void;
  /** Offer the page color choice. */
  pageColors?: boolean;
  /** Offer the page design pictures. Only for books drawn as text. */
  pageDesigns?: boolean;
}) {
  const theme = useTheme();
  const [mode, setMode] = useReadingMode();
  const [open, setOpen] = useState(false);
  const [picker, setPicker] = useState<'theme' | 'page' | 'design' | null>(null);
  const [adding, setAdding] = useState<'idle' | 'busy' | 'done'>('idle');

  const addToLibrary = async () => {
    if (adding !== 'idle') return;
    setAdding('busy');
    try {
      const extension = document.uri.split('.').pop();
      await documentsRepository.add({
        id: document.id,
        uri: document.uri,
        name: `${document.title}.${extension}`,
      });
      setAdding('done');
      Alert.alert('Added to library', `"${document.title}" is now in your library.`);
    } catch (error) {
      console.warn(error);
      setAdding('idle');
      Alert.alert('Could not add the file', 'Please try again.');
    }
  };
  if (!visible && (open || picker)) {
    setOpen(false);
    setPicker(null);
  }

  const close = () => {
    setOpen(false);
    setPicker(null);
  };

  const shown = useProgress(visible);
  const buttonStyle = useRiseStyle(shown);
  const arrowStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(open ? '180deg' : '0deg', { reduceMotion }) }],
  }));

  // Listed top to bottom. They all appear together.
  const actions: { label: string; icon: Icon; onPress: () => void; extra?: React.ReactNode }[] = [
    ...(document.preview && adding !== 'done'
      ? [
          {
            label: 'Add to library',
            icon: {
              ios: 'rectangle.stack.badge.plus',
              android: 'library_add',
              web: 'library_add',
            } as const,
            onPress: () => {
              close();
              void addToLibrary();
            },
          },
        ]
      : []),
    ...(onGoToPage
      ? [
          {
            label: 'Go to page',
            icon: {
              ios: 'arrow.right.doc.on.clipboard',
              android: 'find_in_page',
              web: 'find_in_page',
            } as const,
            onPress: () => {
              close();
              onGoToPage();
            },
          },
        ]
      : []),
    {
      label: 'Theme',
      icon: { ios: 'paintpalette.fill', android: 'palette', web: 'palette' },
      onPress: () => setPicker((value) => (value === 'theme' ? null : 'theme')),
      extra: picker === 'theme' && <ThemeDots />,
    },
    ...(pageColors
      ? [
          {
            label: 'Page color',
            icon: {
              ios: 'circle.lefthalf.filled',
              android: 'contrast',
              web: 'contrast',
            } as const,
            onPress: () => setPicker((value) => (value === 'page' ? null : 'page')),
            extra: picker === 'page' && <PageDots />,
          },
        ]
      : []),
    ...(pageDesigns
      ? [
          {
            label: 'Page design',
            icon: { ios: 'photo.fill', android: 'wallpaper', web: 'wallpaper' } as const,
            onPress: () => setPicker((value) => (value === 'design' ? null : 'design')),
            extra: picker === 'design' && <DesignChoices />,
          },
        ]
      : []),
    mode === 'turn'
      ? {
          label: 'Scroll view',
          icon: { ios: 'arrow.up.and.down', android: 'swap_vert', web: 'swap_vert' },
          onPress: () => {
            close();
            setMode('scroll');
          },
        }
      : {
          label: 'Book view',
          icon: { ios: 'book.fill', android: 'auto_stories', web: 'auto_stories' },
          onPress: () => {
            close();
            setMode('turn');
          },
        },
  ];

  return (
    <View style={[StyleSheet.absoluteFill, styles.layer]}>
      {open && (
        <Pressable
          accessibilityLabel="Close menu"
          onPress={close}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        />
      )}
      <View style={[styles.column, { bottom: bottomInset + 40 }]}>
        {actions.map((action, index) => (
          <Action
            key={index}
            {...action}
            open={open}
            // The one nearest the button comes first, then each one above it.
            delay={(actions.length - 1 - index) * STAGGER}
          />
        ))}
        <Animated.View style={[{ pointerEvents: visible ? 'auto' : 'none' }, buttonStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={open ? 'Close reading menu' : 'Open reading menu'}
            accessibilityState={{ expanded: open }}
            onPress={() => (open ? close() : setOpen(true))}
            style={[styles.main, { boxShadow: `0px 8px 20px ${theme.heroShadow}` }]}>
            <LinearGradient
              colors={theme.brandGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, styles.round]}
            />
            <Animated.View style={arrowStyle}>
              <SymbolView
                name={{ ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' }}
                size={26}
                tintColor={OnColor.text}
              />
            </Animated.View>
          </Pressable>
        </Animated.View>
        <Animated.View style={[{ pointerEvents: visible ? 'auto' : 'none' }, buttonStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Home"
            onPress={() => router.dismissTo('/')}
            style={({ pressed }) => [
              styles.home,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                boxShadow: `0px 6px 16px ${theme.barShadow}`,
              },
              pressed && styles.pressed,
            ]}>
            <SymbolView
              name={{ ios: 'house.fill', android: 'home', web: 'home' }}
              size={26}
              tintColor={theme.primary}
            />
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

function Action({
  label,
  icon,
  onPress,
  open,
  delay,
  extra,
}: {
  label: string;
  icon: Icon;
  onPress: () => void;
  open: boolean;
  delay: number;
  extra?: React.ReactNode;
}) {
  const theme = useTheme();
  const style = useRiseStyle(useProgress(open, delay));
  const surface = {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    boxShadow: `0px 6px 16px ${theme.barShadow}`,
  };

  return (
    <Animated.View
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[styles.action, { pointerEvents: open ? 'box-none' : 'none' }, style]}>
      {extra}
      {/* The label is part of the button. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        {!extra && (
          <View style={[styles.label, surface]}>
            <ThemedText type="smallBold">{label}</ThemedText>
          </View>
        )}
        <View style={[styles.icon, surface]}>
          <SymbolView name={icon} size={23} tintColor={theme.primary} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

function PageDots() {
  const theme = useTheme();
  const [selected, setSelected] = usePageColor();
  const [design, setDesign] = usePageDesign();

  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.dots,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          boxShadow: `0px 6px 16px ${theme.barShadow}`,
        },
      ]}>
      {(Object.keys(ReadingThemes) as ReadingTheme[]).map((name) => (
        <Pressable
          key={name}
          accessibilityRole="radio"
          accessibilityLabel={`${ReadingThemes[name].label} page`}
          accessibilityState={{ checked: !design && name === selected }}
          hitSlop={4}
          onPress={() => {
            setDesign(null);
            setSelected(name);
          }}
          style={[
            styles.dot,
            {
              backgroundColor: ReadingThemes[name].background,
              borderWidth: !design && name === selected ? 2 : 1,
              borderColor: !design && name === selected ? theme.primary : theme.backgroundSelected,
            },
          ]}>
          {!design && name === selected && (
            <SymbolView
              name={{ ios: 'checkmark', android: 'check', web: 'check' }}
              size={18}
              tintColor={ReadingThemes[name].text}
            />
          )}
        </Pressable>
      ))}
    </View>
  );
}

function DesignChoices() {
  const theme = useTheme();
  const [selected, setSelected] = usePageDesign();

  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.dots,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          boxShadow: `0px 6px 16px ${theme.barShadow}`,
        },
      ]}>
      {(Object.keys(PageDesigns) as PageDesign[]).map((name) => (
        <Pressable
          key={name}
          accessibilityRole="radio"
          accessibilityLabel={`${PageDesigns[name].label} page design`}
          accessibilityState={{ checked: name === selected }}
          hitSlop={4}
          onPress={() => setSelected(name)}
          style={[
            styles.swatch,
            {
              backgroundColor: PageDesigns[name].background,
              borderWidth: name === selected ? 2 : 1,
              borderColor: name === selected ? theme.primary : theme.backgroundSelected,
            },
          ]}>
          <PaperLayers paper={{ image: PageDesigns[name].image }} />
          {name === selected && (
            <SymbolView
              name={{ ios: 'checkmark', android: 'check', web: 'check' }}
              size={18}
              tintColor={PageDesigns[name].text}
            />
          )}
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel="No page design"
        accessibilityState={{ checked: selected === null }}
        hitSlop={4}
        onPress={() => setSelected(null)}
        style={[
          styles.swatch,
          {
            borderWidth: selected === null ? 2 : 1,
            borderColor: selected === null ? theme.primary : theme.backgroundSelected,
          },
        ]}>
        <SymbolView
          name={{ ios: 'xmark', android: 'close', web: 'close' }}
          size={16}
          tintColor={theme.textSecondary}
        />
      </Pressable>
    </View>
  );
}

function ThemeDots() {
  const theme = useTheme();
  const [selected, setSelected] = useThemeName();

  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.dots,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          boxShadow: `0px 6px 16px ${theme.barShadow}`,
        },
      ]}>
      {(Object.keys(AppThemes) as ThemeName[]).map((name) => (
        <Pressable
          key={name}
          accessibilityRole="radio"
          accessibilityLabel={`${AppThemes[name].label} theme`}
          accessibilityState={{ checked: name === selected }}
          hitSlop={4}
          onPress={() => setSelected(name)}>
          <LinearGradient
            colors={AppThemes[name].heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.dot}>
            {name === selected && (
              <SymbolView
                name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                size={18}
                tintColor={OnColor.text}
              />
            )}
          </LinearGradient>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    zIndex: 99999,
    pointerEvents: 'box-none',
  },
  backdrop: {
    backgroundColor: Overlays.backdrop,
  },
  column: {
    position: 'absolute',
    right: 20,
    alignItems: 'flex-end',
    gap: 14,
    pointerEvents: 'box-none',
  },
  main: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: {
    borderRadius: 28,
  },
  home: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 4,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  dots: {
    flexDirection: 'row',
    gap: 10,
    padding: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
