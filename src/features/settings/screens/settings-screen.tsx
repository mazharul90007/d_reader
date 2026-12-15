import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';

export function SettingsScreen() {
  return (
    <Screen title="Settings">
      <ThemedText themeColor="textSecondary" style={styles.placeholder}>
        Reading theme, font size and page animation options will live here.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    paddingHorizontal: Spacing.four,
    textAlign: 'center',
  },
});
