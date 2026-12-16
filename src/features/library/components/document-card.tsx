import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BookCover } from '@/components/ui/book-cover';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DocumentItem } from '@/types/document';

export function DocumentCard({ document }: { document: DocumentItem }) {
  const theme = useTheme();

  return (
    <Link href={{ pathname: '/reader/[id]', params: { id: document.id } }} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, { backgroundColor: theme.surface }])}>
        <BookCover document={document} width={56} />
        <View style={styles.info}>
          <ThemedText numberOfLines={2}>{document.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {Math.round(document.progress * 100)}% read
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.two,
    borderRadius: Spacing.three,
  },
  info: {
    flex: 1,
    gap: Spacing.one,
  },
});
