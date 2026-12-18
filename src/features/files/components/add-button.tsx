import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import type { DeviceFile } from '@/services/device-files/types';

type Props = { file: DeviceFile; busy: boolean; onAdd: () => void };

/** Adds a file that is not in the library yet. Shows a check once it is. */
export function AddButton({ file, busy, onAdd }: Props) {
  const theme = useTheme();
  const added = file.libraryId !== null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={added ? `${file.title} is in your library` : `Add ${file.title} to library`}
      accessibilityState={{ disabled: added || busy, busy }}
      disabled={added || busy}
      onPress={onAdd}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: added ? theme.backgroundElement : theme.primary },
        pressed && styles.pressed,
      ]}>
      {busy ? (
        <ActivityIndicator size="small" color={theme.onPrimary} />
      ) : (
        <SymbolView
          name={
            added
              ? { ios: 'checkmark', android: 'check', web: 'check' }
              : { ios: 'rectangle.stack.badge.plus', android: 'library_add', web: 'library_add' }
          }
          size={20}
          tintColor={added ? theme.textSecondary : theme.onPrimary}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  pressed: {
    opacity: 0.6,
  },
});
