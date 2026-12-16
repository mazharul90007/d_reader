import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { FONT_SIZES, useFontSize } from '@/hooks/use-font-size';
import { useTheme } from '@/hooks/use-theme';

export function FontSizeControl() {
  const theme = useTheme();
  const [fontSize, setFontSize] = useFontSize();
  const index = FONT_SIZES.indexOf(fontSize);

  const button = (step: -1 | 1) => {
    const next = FONT_SIZES[index + step];
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={step < 0 ? 'Decrease font size' : 'Increase font size'}
        disabled={next === undefined}
        onPress={() => setFontSize(next)}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: theme.backgroundElement },
          (pressed || next === undefined) && styles.dimmed,
        ]}>
        <ThemedText style={[styles.letter, { fontSize: step < 0 ? 17 : 26 }]}>A</ThemedText>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="smallBold">Font size</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {fontSize}
        </ThemedText>
      </View>
      <View style={styles.row}>
        {button(-1)}
        <View style={styles.steps}>
          {FONT_SIZES.map((size, i) => (
            <View
              key={size}
              style={[styles.step, { backgroundColor: i <= index ? theme.primary : theme.border }]}
            />
          ))}
        </View>
        {button(1)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  button: {
    width: 56,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: {
    opacity: 0.4,
  },
  letter: {
    fontFamily: Fonts.serif,
    lineHeight: 34,
    fontWeight: '700',
  },
  steps: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  step: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
});
