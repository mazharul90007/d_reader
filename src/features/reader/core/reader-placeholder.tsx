import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ReadingThemes } from '@/constants/colors';
import { Spacing } from '@/constants/theme';

export function ReaderPlaceholder({ label }: { label: string }) {
  const theme = ReadingThemes.sepia;

  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      <ThemedText style={[styles.text, { color: theme.text }]}>
        {label} reader is not implemented yet.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  text: {
    textAlign: 'center',
  },
});
