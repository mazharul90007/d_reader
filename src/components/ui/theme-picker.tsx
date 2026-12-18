import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppThemes, getThemeColors, Overlays, type ThemeName } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme, useThemeName } from '@/hooks/use-theme';

export function ThemePicker() {
  const theme = useTheme();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [selected, setSelected] = useThemeName();

  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {(Object.keys(AppThemes) as ThemeName[]).map((name) => {
        const colors = getThemeColors(name, scheme);
        const checked = name === selected;
        return (
          <Pressable
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={`${colors.label} theme`}
            accessibilityState={{ checked }}
            onPress={() => setSelected(name)}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
            <View style={[styles.ring, checked && { borderColor: theme.primary }]}>
              {/* A miniature of the home screen, drawn in this theme's colors. */}
              <View
                style={[
                  styles.preview,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}>
                <View style={[styles.line, styles.heading, { backgroundColor: colors.text }]} />
                <View style={[styles.line, styles.accent, { backgroundColor: colors.primary }]} />
                <LinearGradient
                  colors={colors.heroGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.hero}
                />
                <View
                  style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <LinearGradient
                    colors={colors.brandGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.pill}
                  />
                </View>
              </View>
              {checked && (
                <View style={[styles.badge, { backgroundColor: theme.primary }]}>
                  <SymbolView
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    size={11}
                    tintColor={theme.onPrimary}
                  />
                </View>
              )}
            </View>
            <ThemedText
              type={checked ? 'smallBold' : 'small'}
              themeColor={checked ? 'text' : 'textSecondary'}
              numberOfLines={1}
              style={styles.name}>
              {colors.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  option: {
    flex: 1,
    gap: 8,
  },
  pressed: {
    opacity: 0.7,
  },
  ring: {
    padding: 2,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Overlays.none,
  },
  preview: {
    height: 84,
    padding: 6,
    gap: 5,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  line: {
    height: 4,
    borderRadius: 2,
  },
  heading: {
    width: '70%',
  },
  accent: {
    width: '45%',
  },
  hero: {
    height: 28,
    borderRadius: 8,
  },
  bar: {
    marginTop: 'auto',
    height: 12,
    padding: 2,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pill: {
    width: '45%',
    height: '100%',
    borderRadius: 4,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    textAlign: 'center',
  },
});
