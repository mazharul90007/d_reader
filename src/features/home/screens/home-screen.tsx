import { Link } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BookCover } from '@/components/ui/book-cover';
import { BrandLogo } from '@/components/ui/brand-logo';
import { StatusColors } from '@/constants/colors';
import { MaxContentWidth, TabBar } from '@/constants/theme';
import { useLibrary } from '@/hooks/use-library';
import { useTheme } from '@/hooks/use-theme';
import type { DocumentItem } from '@/types/document';

import { FilesShelf } from '@/features/files/components/files-shelf';
import { useFileAccessPrompt } from '@/hooks/use-file-access-prompt';

import { ReadingGoalCard } from '../components/reading-goal-card';
import { ContinueCard } from '../components/continue-card';
import { EmptyHero } from '../components/empty-hero';

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 22) return 'Good evening';
  return 'Good night';
}

const enter = (order: number) =>
  FadeInDown.delay(order * 90)
    .duration(450)
    .reduceMotion(ReduceMotion.System);

/** The book most recently read, or the newest import if none has been opened yet. */
function featuredDocument(documents: DocumentItem[]) {
  let featured: DocumentItem | undefined;
  for (const document of documents) {
    if (!document.location || document.progress >= 1) continue;
    if (!featured || (document.readAt ?? 0) > (featured.readAt ?? 0)) featured = document;
  }
  return featured ?? documents[0];
}

export function HomeScreen() {
  const { documents, error, importing, importDocument, refresh } = useLibrary();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  useFileAccessPrompt();
  const [scrolled, setScrolled] = useState(false);

  const featured = featuredDocument(documents);
  const finished = documents.filter((document) => document.progress >= 1).length;
  const reading = documents.filter((d) => d.location && d.progress < 1).length;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + 4,
            backgroundColor: theme.background,
            borderBottomColor: scrolled ? theme.border : 'transparent',
          },
        ]}
      >
        <BrandLogo />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Import a file"
          disabled={importing}
          onPress={importDocument}
          style={({ pressed }) => [
            styles.add,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              boxShadow: `0px 6px 16px ${theme.buttonShadow}`,
            },
            (pressed || importing) && styles.dimmed,
          ]}
        >
          <SymbolView
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            size={24}
            tintColor={theme.primary}
          />
        </Pressable>
      </View>
      <ScrollView
        style={styles.root}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.y > 4)}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, TabBar.margin) + TabBar.height + 32 },
        ]}
      >
        <Animated.View entering={enter(0)} style={styles.headerText}>
          <ThemedText type="small" themeColor="textSecondary">
            {greeting(new Date().getHours())} 👋
          </ThemedText>
          <ThemedText accessibilityRole="header" style={styles.heading}>
            What will you{'\n'}read{' '}
            <ThemedText themeColor="primary" style={styles.heading}>
              today?
            </ThemedText>
          </ThemedText>
        </Animated.View>

        {error && (
          <ThemedText type="small" accessibilityRole="alert" style={styles.error}>
            {error}
          </ThemedText>
        )}

        <Animated.View entering={enter(1)} style={styles.section}>
          {featured ? (
            <ContinueCard document={featured} />
          ) : (
            <EmptyHero onImport={importDocument} disabled={importing} />
          )}
        </Animated.View>

        <Animated.View entering={enter(2)} style={[styles.section, styles.stats]}>
          <Stat
            value={documents.length}
            label="Books"
            color={theme.monochrome ? theme.primary : theme.brandGradient[0]}
            icon={{ ios: 'books.vertical.fill', android: 'library_books', web: 'library_books' }}
          />
          <Stat
            value={reading}
            label="Reading"
            color={theme.monochrome ? theme.primary : StatusColors.reading}
            icon={{ ios: 'book.fill', android: 'auto_stories', web: 'auto_stories' }}
          />
          <Stat
            value={finished}
            label="Finished"
            color={theme.monochrome ? theme.primary : StatusColors.finished}
            icon={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }}
          />
        </Animated.View>

        {documents.length > 0 && (
          <Animated.View entering={enter(3)} style={styles.shelf}>
            <View style={[styles.section, styles.shelfHeader]}>
              <ThemedText style={styles.shelfTitle}>Your bookshelf</ThemedText>
              <Link href="/library">
                <ThemedText type="smallBold" themeColor="primary">
                  See all
                </ThemedText>
              </Link>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.shelfList}
            >
              {documents.slice(0, 10).map((document) => (
                <Link
                  key={document.id}
                  href={{ pathname: '/reader/[id]', params: { id: document.id } }}
                  asChild
                >
                  <Pressable style={styles.book}>
                    <BookCover document={document} width={124} />
                    <ThemedText type="smallBold" numberOfLines={1}>
                      {document.title}
                    </ThemedText>
                    <ThemedText style={styles.bookMeta} themeColor="textSecondary">
                      {Math.round(document.progress * 100)}% read
                    </ThemedText>
                  </Pressable>
                </Link>
              ))}
            </ScrollView>
          </Animated.View>
        )}

        <Animated.View entering={enter(4)}>
          <FilesShelf onLibraryChange={refresh} />
        </Animated.View>

        <Animated.View entering={enter(5)} style={styles.section}>
          <ReadingGoalCard book={featured} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

type StatProps = { value: number; label: string; color: string; icon: SymbolViewProps['name'] };

function Stat({ value, label, color, icon }: StatProps) {
  const theme = useTheme();

  return (
    <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[styles.statIcon, { backgroundColor: `${color}22` }]}>
        <SymbolView name={icon} size={19} tintColor={color} />
      </View>
      <ThemedText style={styles.statValue}>{value}</ThemedText>
      <ThemedText style={styles.statLabel} themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: 24,
    paddingTop: 4,
  },
  section: {
    marginHorizontal: 16,
  },
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 1,
  },
  headerText: {
    paddingHorizontal: 16,
    gap: 4,
  },
  heading: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
  },
  add: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  dimmed: {
    opacity: 0.6,
  },
  error: {
    color: StatusColors.error,
    paddingHorizontal: 16,
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
  },
  stat: {
    flex: 1,
    padding: 14,
    gap: 4,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    lineHeight: 16,
  },
  shelf: {
    gap: 6,
  },
  shelfHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shelfTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  shelfList: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
    gap: 16,
  },
  book: {
    width: 124,
    gap: 4,
  },
  bookMeta: {
    fontSize: 12,
    lineHeight: 16,
  },
});
