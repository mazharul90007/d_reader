import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppThemes, OnColor, type ThemeName } from '@/constants/colors';
import { useTheme, useThemeName } from '@/hooks/use-theme';

export function ThemePicker() {
  const theme = useTheme();
  const [selected, setSelected] = useThemeName();

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">Theme</ThemedText>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {(Object.keys(AppThemes) as ThemeName[]).map((name) => {
          const { label, heroGradient } = AppThemes[name];
          const checked = name === selected;
          return (
            <Pressable
              key={name}
              accessibilityRole="radio"
              accessibilityLabel={`${label} theme`}
              accessibilityState={{ checked }}
              onPress={() => setSelected(name)}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: checked ? theme.primary : theme.backgroundElement,
                },
                pressed && styles.pressed,
              ]}>
              <LinearGradient
                colors={heroGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.swatch}>
                {checked && (
                  <SymbolView
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    size={22}
                    tintColor={OnColor.text}
                  />
                )}
              </LinearGradient>
              <ThemedText type="small" themeColor={checked ? 'text' : 'textSecondary'}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 2,
  },
  pressed: {
    opacity: 0.7,
  },
  swatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
