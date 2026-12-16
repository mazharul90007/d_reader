import { FlatList, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui/screen';
import { StatusColors } from '@/constants/colors';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { DocumentCard } from '../components/document-card';
import { useLibrary } from '@/hooks/use-library';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function LibraryScreen() {
  const { documents, error, importing, importDocument } = useLibrary();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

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
        renderItem={({ item }) => <DocumentCard document={item} />}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + BottomTabInset + Spacing.four }]}
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary">No documents yet. Tap Import to add a file.</ThemedText>
        }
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
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
  },
  list: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
});
