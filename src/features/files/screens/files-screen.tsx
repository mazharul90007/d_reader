import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BookCover } from '@/components/ui/book-cover';
import { AppHeader } from '@/components/ui/header-bar';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useDeviceFiles } from '@/hooks/use-device-files';
import { useTheme } from '@/hooks/use-theme';

import { AccessCard } from '../components/access-card';
import { AddButton } from '../components/add-button';
import { IconAction } from '@/components/ui/icon-action';
import { RenameDialog } from '@/components/ui/rename-dialog';
import type { DeviceFile } from '@/services/device-files/types';

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileEnding(name: string) {
  return name.includes('.') ? name.slice(name.lastIndexOf('.')) : '';
}

export function FilesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { files, loading, access, busyId, allowAccess, open, add, reload, share, rename } =
    useDeviceFiles();
  const [renaming, setRenaming] = useState<DeviceFile | null>(null);

  // Pulling the list down looks for files again.
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [reload]);

  const [query, setQuery] = useState('');

  // Every typed word has to appear in the file name, in any order.
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = files.filter((file) => {
    const name = file.name.toLowerCase();
    return words.every((word) => name.includes(word));
  });

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
    <AppHeader title="All files" />
    {access === 'granted' && files.length > 0 && (
      <View
        style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          size={20}
          tintColor={theme.textSecondary}
        />
        <TextInput
          accessibilityLabel="Search files"
          value={query}
          onChangeText={setQuery}
          placeholder="Search files"
          placeholderTextColor={theme.textSecondary}
          selectionColor={theme.primary}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          style={[styles.input, { color: theme.text }]}
        />
        {query.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setQuery('')}
            style={styles.clear}>
            <SymbolView
              name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
              size={20}
              tintColor={theme.textSecondary}
            />
          </Pressable>
        )}
      </View>
    )}
    {access === 'granted' && files.length > 0 && (
      <ThemedText type="small" themeColor="textSecondary" style={styles.count}>
        {words.length > 0 ? `Total: ${shown.length} of ${files.length} files` : `Total: ${files.length} files`}
      </ThemedText>
    )}
    <FlatList
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={access === 'granted' ? shown : []}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          colors={[theme.primary]}
          tintColor={theme.primary}
          progressBackgroundColor={theme.surface}
        />
      }
      keyExtractor={(file) => file.id}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + Spacing.four }]}
      ListEmptyComponent={
        access !== 'granted' ? (
          <AccessCard onPress={allowAccess} />
        ) : loading ? (
          <ActivityIndicator style={styles.empty} color={theme.primary} />
        ) : (
          <ThemedText themeColor="textSecondary" style={styles.empty}>
            {files.length > 0
              ? `No files match "${query.trim()}".`
              : 'No PDF, EPUB, Word or text files found on your phone.'}
          </ThemedText>
        )
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => open(item)}
          style={({ pressed }) => [
            styles.row,
            { backgroundColor: theme.surface },
            pressed && styles.pressed,
          ]}>
          <BookCover document={item} width={84} />
          <View style={styles.info}>
            <View style={styles.text}>
              <ThemedText numberOfLines={2}>{item.title}</ThemedText>
              <ThemedText
                type="small"
                themeColor="textSecondary"
                numberOfLines={1}
                style={styles.meta}>
                {item.name.split('.').pop()?.toUpperCase()} · {formatSize(item.size)}
              </ThemedText>
            </View>
            <View style={styles.footer}>
              <IconAction
                label={`Rename ${item.title}`}
                icon={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                onPress={() => setRenaming(item)}
              />
              <IconAction
                label={`Share ${item.title}`}
                icon={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
                onPress={() => share(item)}
              />
              <AddButton file={item} busy={busyId === item.id} onAdd={() => add(item)} />
            </View>
          </View>
        </Pressable>
      )}
    />
    {renaming && (
      <RenameDialog
        key={renaming.id}
        title={renaming.title}
        extension={fileEnding(renaming.name)}
        note="This renames the original file on your phone."
        onCancel={() => setRenaming(null)}
        onSave={(title) => rename(renaming, title)}
      />
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  search: {
    alignSelf: 'stretch',
    marginHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: Spacing.three,
    paddingLeft: 14,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
    paddingVertical: 0,
  },
  count: {
    fontSize: 12,
    lineHeight: 16,
    marginHorizontal: Spacing.three + 14,
    marginTop: 2,
  },
  clear: {
    width: 44,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    paddingTop: Spacing.one,
  },
  empty: {
    textAlign: 'center',
    padding: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: Spacing.two,
    borderRadius: Spacing.three,
  },
  info: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    gap: Spacing.one,
  },
  text: {
    gap: 2,
    paddingTop: Spacing.one,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  meta: {
    fontSize: 12,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.6,
  },
});
