import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Shown in place of the file list until the user has allowed file access. */
export function AccessCard({ onPress, style }: Props) {
  const theme = useTheme();

  return (
    <View
      style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, style]}>
      <SymbolView
        name={{ ios: 'lock.open', android: 'folder_open', web: 'folder_open' }}
        size={40}
        tintColor={theme.primary}
      />
      <ThemedText type="small" themeColor="textSecondary" style={styles.message}>
        Allow file access to see all the PDF, EPUB, Word and text files on your phone.
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: theme.primary },
          pressed && styles.pressed,
        ]}>
        <ThemedText type="smallBold" themeColor="onPrimary" style={styles.label}>
          Allow access
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 12,
    padding: 22,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  message: {
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  button: {
    minHeight: 44,
    minWidth: 180,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 999,
  },
  label: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
