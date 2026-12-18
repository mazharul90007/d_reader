import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BookCover } from '@/components/ui/book-cover';
import { IconAction } from '@/components/ui/icon-action';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DocumentItem } from '@/types/document';

type Props = {
  document: DocumentItem;
  onRename: () => void;
  onShare: () => void;
  onRemove: () => void;
};

export function DocumentCard({ document, onRename, onShare, onRemove }: Props) {
  const theme = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <Link href={{ pathname: '/reader/[id]', params: { id: document.id } }} asChild>
        <Pressable style={styles.open}>
          <BookCover document={document} width={84} />
          <View style={styles.info}>
            <View style={styles.text}>
              <ThemedText numberOfLines={2}>{document.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.progress}>
                {Math.round(document.progress * 100)}% read
              </ThemedText>
            </View>
            <View style={styles.footer}>
              <IconAction
                label={`Rename ${document.title}`}
                icon={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                onPress={onRename}
              />
              <IconAction
                label={`Share ${document.title}`}
                icon={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
                onPress={onShare}
              />
              <IconAction
                label={`Remove ${document.title} from library`}
                icon={{ ios: 'bookmark.slash', android: 'bookmark_remove', web: 'bookmark_remove' }}
                onPress={onRemove}
              />
            </View>
          </View>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.three,
  },
  open: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.two,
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
  progress: {
    fontSize: 12,
    lineHeight: 16,
  },
});
