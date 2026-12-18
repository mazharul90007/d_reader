import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BookCover } from '@/components/ui/book-cover';
import { useDeviceFiles } from '@/hooks/use-device-files';
import { useTheme } from '@/hooks/use-theme';
import { deviceFilesSupported } from '@/services/device-files/file-access';

import { AccessCard } from './access-card';

const SHELF_SIZE = 6;

/** Home screen row with the first few supported files found on the device. */
export function FilesShelf({ onLibraryChange }: { onLibraryChange: () => Promise<void> }) {
  const theme = useTheme();
  const { files, loading, access, allowAccess, open } = useDeviceFiles(onLibraryChange);

  if (!deviceFilesSupported) return null;

  return (
    <View style={styles.shelf}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>All files</ThemedText>
        <Link href="/files">
          <ThemedText type="smallBold" themeColor="primary">
            See all
          </ThemedText>
        </Link>
      </View>

      {access !== 'granted' ? (
        <AccessCard onPress={allowAccess} style={styles.card} />
      ) : files.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.list}>
          {files.slice(0, SHELF_SIZE).map((file) => (
            <View key={file.id} style={styles.item}>
              <Pressable accessibilityRole="button" onPress={() => open(file)} style={styles.book}>
                <BookCover document={file} width={148} />
                <ThemedText type="smallBold" numberOfLines={1}>
                  {file.title}
                </ThemedText>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : loading ? (
        <ActivityIndicator style={styles.loading} color={theme.primary} />
      ) : (
        <ThemedText type="small" themeColor="textSecondary" style={styles.none}>
          No PDF, EPUB, Word or text files found on your phone.
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shelf: {
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
  },
  title: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 20,
    gap: 16,
  },
  item: {
    width: 148,
    gap: 8,
  },
  book: {
    gap: 4,
  },
  loading: {
    paddingVertical: 32,
  },
  card: {
    marginTop: 10,
    marginHorizontal: 16,
  },
  none: {
    marginHorizontal: 16,
    paddingVertical: 16,
  },
});
