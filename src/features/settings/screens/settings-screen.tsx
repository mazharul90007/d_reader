import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontSizeControl } from '@/components/ui/font-size-control';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui/screen';
import { ThemePicker } from '@/components/ui/theme-picker';
import { ReadingThemes } from '@/constants/colors';
import { BottomTabInset, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useFontSize } from '@/hooks/use-font-size';
import { useTheme } from '@/hooks/use-theme';

export function SettingsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [fontSize] = useFontSize();

  return (
    <Screen title="Settings">
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
        ]}>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ThemePicker />
        </View>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <FontSizeControl />
          <View style={styles.preview}>
            <ThemedText
              allowFontScaling={false}
              style={{
                color: ReadingThemes.sepia.text,
                fontFamily: Fonts.serif,
                fontWeight: '400',
                fontSize,
                lineHeight: Math.round(fontSize * 1.6),
              }}>
              Alice was beginning to get very tired of sitting by her sister on the bank.
            </ThemedText>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  card: {
    gap: 18,
    padding: 18,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  preview: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: ReadingThemes.sepia.background,
  },
});
