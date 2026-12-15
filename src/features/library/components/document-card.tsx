import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DocumentItem } from '@/types/document';

export function DocumentCard({ document }: { document: DocumentItem }) {
  const theme = useTheme();

  return (
    <Link href={{ pathname: '/reader/[id]', params: { id: document.id } }} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, { backgroundColor: theme.backgroundElement }])}>
        <View style={[styles.cover, { backgroundColor: theme.primary }]}>
          <ThemedText type="smallBold" themeColor="onPrimary">
            {document.format.toUpperCase()}
          </ThemedText>
        </View>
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
  cover: {
    width: 56,
    height: 76,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: Spacing.one,
  },
});
