import { SymbolView } from 'expo-symbols';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BookCover } from '@/components/ui/book-cover';
import { Overlays } from '@/constants/colors';
import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DocumentItem } from '@/types/document';

import { SwipeToRemove } from './swipe-to-remove';

type Props = {
  /** The book to confirm. The sheet is closed while this is null. */
  document: DocumentItem | null;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Bottom sheet asking for confirmation before a book is removed from the library. */
export function RemoveSheet({ document, onCancel, onConfirm }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={document !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}>
      {document && (
        // A modal is a separate native view tree, so gestures need their own root here.
        <GestureHandlerRootView style={styles.root}>
          <Pressable
            accessibilityLabel="Cancel"
            onPress={onCancel}
            style={[StyleSheet.absoluteFill, { backgroundColor: Overlays.backdrop }]}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.sheet,
              { backgroundColor: theme.surface, paddingBottom: insets.bottom + 20 },
            ]}>
            <View style={[styles.handle, { backgroundColor: theme.backgroundElement }]} />
            <BookCover document={document} width={92} />
            <ThemedText accessibilityRole="header" style={styles.title}>
              Remove from library?
            </ThemedText>
            <ThemedText type="smallBold" numberOfLines={2} style={styles.center}>
              {document.title}
            </ThemedText>
            <View style={[styles.note, { backgroundColor: theme.backgroundElement }]}>
              <SymbolView
                name={{ ios: 'info.circle', android: 'info', web: 'info' }}
                size={20}
                tintColor={theme.primary}
              />
              <ThemedText type="small" themeColor="textSecondary" style={styles.noteText}>
                It is removed from DReader with your reading position. A file in your phone&apos;s
                folders is not deleted.
              </ThemedText>
            </View>
            <View style={styles.slider}>
              <SwipeToRemove onConfirm={onConfirm} />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              <ThemedText style={styles.buttonLabel}>Cancel</ThemedText>
            </Pressable>
          </View>
        </GestureHandlerRootView>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 12,
    paddingTop: 10,
    paddingHorizontal: 20,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 999,
    marginBottom: 8,
  },
  title: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    marginTop: 4,
  },
  center: {
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  note: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 16,
  },
  noteText: {
    flex: 1,
  },
  slider: {
    alignSelf: 'stretch',
    marginTop: 8,
  },
  button: {
    alignSelf: 'stretch',
    minHeight: 46,
    borderRadius: 999,
    justifyContent: 'center',
  },
  buttonLabel: {
    textAlign: 'center',
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
});
