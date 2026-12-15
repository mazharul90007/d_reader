import { FlatList, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui/screen';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

import { DocumentCard } from '../components/document-card';
import { useLibrary } from '../hooks/use-library';

export function LibraryScreen() {
  const { documents } = useLibrary();

  return (
    <Screen title="Library">
      <FlatList
        data={documents}
        keyExtractor={(document) => document.id}
        renderItem={({ item }) => <DocumentCard document={item} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary">No documents yet.</ThemedText>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
  },
});
