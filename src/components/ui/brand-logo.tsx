import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

const AMBER = '#F59E0B';

/**
 * DReader brand: a gradient badge with "DR" next to the "DReader" wordmark.
 * "D" uses the theme color and "Reader" uses amber. The black-and-white theme stays monochrome.
 */
export function BrandLogo({ size = 40 }: { size?: number }) {
  const theme = useTheme();
  const accent = theme.monochrome ? theme.text : AMBER;
  const markColors = theme.monochrome
    ? ([theme.text, theme.text] as const)
    : ([theme.brandGradient[0], theme.brandGradient[1]] as const);
  const markText = theme.monochrome ? theme.background : '#FFFFFF';

  return (
    <View accessible accessibilityRole="header" accessibilityLabel="DReader" style={styles.row}>
      <LinearGradient
        colors={markColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.mark,
          {
            width: size,
            height: size,
            borderRadius: size * 0.3,
            boxShadow: `0px 6px 14px ${theme.buttonShadow}`,
          },
        ]}>
        <Text style={[styles.markText, { fontSize: size * 0.4, color: markText }]}>
          D<Text style={{ color: accent }}>R</Text>
        </Text>
      </LinearGradient>
      <Text style={[styles.word, { fontSize: size * 0.58, color: theme.primary }]}>
        D<Text style={{ color: accent }}>Reader</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  word: {
    fontWeight: '800',
    letterSpacing: -0.4,
  },
});
