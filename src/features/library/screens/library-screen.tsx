import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { RenameDialog } from '@/components/ui/rename-dialog';
import { Screen } from '@/components/ui/screen';
import { StatusColors } from '@/constants/colors';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { DocumentCard } from '../components/document-card';
import { RemoveSheet } from '../components/remove-sheet';
import type { DocumentItem } from '@/types/document';
import { shareFile } from '@/services/device-files/device-files';
import { useLibrary } from '@/hooks/use-library';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function bookEnding(book: DocumentItem) {
  const match = /\.[A-Za-z0-9]+$/.exec(book.uri);
  return match ? match[0].toLowerCase() : '';
}

async function shareBook(book: DocumentItem) {
  try {
    await shareFile({ uri: book.uri, name: `${book.title}${bookEnding(book)}`, title: book.title });
  } catch (error) {
    console.warn(error);
    Alert.alert('Could not share the book', 'Its file may be missing.');
  }
}

export function LibraryScreen() {
  const { documents, error, importing, importDocument, removeDocument, renameDocument } =
    useLibrary();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [removing, setRemoving] = useState<DocumentItem | null>(null);
  const [renaming, setRenaming] = useState<DocumentItem | null>(null);

  return (
    <Screen
      title="Library"
      action={
        <Pressable
          accessibilityRole="button"
          disabled={importing}
          onPress={importDocument}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.primary, opacity: pressed || importing ? 0.6 : 1 },
          ]}>
          <ThemedText type="smallBold" themeColor="onPrimary">
            {importing ? 'Importing…' : '+ Import'}
          </ThemedText>
        </Pressable>
      }>
      {error && (
        <ThemedText type="small" accessibilityRole="alert" style={styles.error}>
          {error}
        </ThemedText>
      )}
      <FlatList
        data={documents}
        keyExtractor={(document) => document.id}
        renderItem={({ item }) => (
          <DocumentCard
            document={item}
            onRename={() => setRenaming(item)}
            onShare={() => void shareBook(item)}
            onRemove={() => setRemoving(item)}
          />
        )}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + BottomTabInset + Spacing.four }]}
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary">No documents yet. Tap Import to add a file.</ThemedText>
        }
      />
      {renaming && (
        <RenameDialog
          key={renaming.id}
          title={renaming.title}
          extension={bookEnding(renaming)}
          note="This changes the name in your library. The original file stays as it is."
          onCancel={() => setRenaming(null)}
          onSave={(title) => renameDocument(renaming.id, title)}
        />
      )}
      <RemoveSheet
        document={removing}
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) void removeDocument(removing.id);
          setRemoving(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
  },
  error: {
    color: StatusColors.error,
    paddingHorizontal: 16,
    paddingBottom: Spacing.two,
  },
  list: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.two,
    paddingHorizontal: 16,
  },
});
