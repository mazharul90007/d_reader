import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ReadingThemes } from '@/constants/colors';
import { useFontSize } from '@/hooks/use-font-size';
import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem, ReadingLocation } from '@/types/document';

import { PageFlipView } from '../page-flip/page-flip-view';
import { FontSizeButton, FontSizePanel } from './font-size-button';
import { LineMeasurer } from './line-measurer';
import { findPage, locatePages } from './location';
import { paginateLines } from './paginate';
import { StyledRuns } from './styled-runs';
import { createTypography, pagePadding, TypographyContext } from './typography';
import type { Book, Line, Page } from './types';

const theme = ReadingThemes.sepia;

type Size = { width: number; height: number };
type Props = {
  document: DocumentItem;
  /** Must be a stable function, for example one defined at module level. */
  loadBook: (document: DocumentItem) => Promise<Book>;
};

/** Loads a book and shows it as pages with the page-turn animation. */
export function PaginatedReader({ document, loadBook }: Props) {
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [fontSize] = useFontSize();
  const typography = useMemo(() => createTypography(fontSize), [fontSize]);
  const [panelOpen, setPanelOpen] = useState(false);
  // Held here, above BookPages, so the place is kept when a resize restarts pagination.
  const [location, setLocation] = useState(document.location ?? null);

  useEffect(() => {
    let active = true;
    loadBook(document)
      .then((value) => {
        if (active) setBook(value);
      })
      .catch((e: unknown) => {
        console.warn(e);
        if (active) setError(e instanceof Error ? e.message : 'Could not open this file.');
      });
    return () => {
      active = false;
    };
  }, [document, loadBook]);

  return (
    <View
      style={styles.container}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) setSize({ width, height });
      }}>
      <Stack.Screen
        options={{
          headerRight: () => <FontSizeButton onPress={() => setPanelOpen((open) => !open)} />,
        }}
      />
      {error ? (
        <Text style={styles.message}>{error}</Text>
      ) : book && size ? (
        // A new page size or font size means new line breaks, so pagination starts over.
        <TypographyContext value={typography}>
          <BookPages
            key={`${size.width}x${size.height}@${fontSize}`}
            document={document}
            book={book}
            size={size}
            location={location}
            onLocationChange={setLocation}
          />
        </TypographyContext>
      ) : (
        <ActivityIndicator color={theme.text} />
      )}
      {panelOpen && <FontSizePanel onClose={() => setPanelOpen(false)} />}
    </View>
  );
}

type LocatedPage = Page & { start: ReadingLocation };
type Progress = { chapter: number; item: number; pages: LocatedPage[] };

type BookPagesProps = {
  document: DocumentItem;
  book: Book;
  size: Size;
  location: ReadingLocation | null;
  onLocationChange: (location: ReadingLocation) => void;
};

function BookPages({ document, book, size, location, onLocationChange }: BookPagesProps) {
  const { text: textStyle } = useContext(TypographyContext);
  const linesPerPage = Math.max(
    1,
    Math.floor((size.height - pagePadding.top - pagePadding.bottom) / textStyle.lineHeight),
  );

  // Items are processed in order. Pages are only ever appended, so reading can start
  // as soon as the first ones exist while the rest of the book is still being laid out.
  const [progress, setProgress] = useState<Progress>({ chapter: 0, item: 0, pages: [] });
  const chapter = book.chapters[progress.chapter];
  const item = chapter?.[progress.item];
  const done = !chapter;

  const advance = useCallback(
    (added: Page[]) =>
      setProgress((previous) => {
        const last = previous.item + 1 >= book.chapters[previous.chapter].length;
        return {
          chapter: previous.chapter + (last ? 1 : 0),
          item: last ? 0 : previous.item + 1,
          pages: added.length
            ? [...previous.pages, ...locatePages(added, previous.chapter, previous.item)]
            : previous.pages,
        };
      }),
    [book],
  );

  const onMeasured = useCallback(
    (lines: Line[]) => advance(paginateLines(lines, linesPerPage)),
    [advance, linesPerPage],
  );

  useEffect(() => {
    if (item?.kind !== 'image') return;
    // Yield between items so a run of images does not block the UI.
    const frame = requestAnimationFrame(() => advance([item]));
    return () => cancelAnimationFrame(frame);
  }, [item, advance]);

  const { pages } = progress;

  // Where to open. The pages can be shown once the item holding that place is laid out.
  const [target] = useState(location);
  const ready =
    done ||
    !target ||
    progress.chapter > target.chapter ||
    (progress.chapter === target.chapter && progress.item > target.item);

  // Null until the reader turns a page, so just opening a book saves nothing.
  const [turnedTo, setTurnedTo] = useState<number | null>(null);
  const lastProgress = useRef(document.progress);
  useEffect(() => {
    const page = turnedTo === null ? undefined : pages[turnedTo];
    if (turnedTo === null || !page) return;
    // The page count is only final once the whole book is laid out.
    if (done) lastProgress.current = pages.length > 1 ? turnedTo / (pages.length - 1) : 1;
    documentsRepository
      .saveReadingState(document.id, { location: page.start, progress: lastProgress.current })
      .catch((e: unknown) => console.warn(e));
  }, [turnedTo, done, pages, document.id]);

  const onPageChange = useCallback(
    (index: number) => {
      setTurnedTo(index);
      onLocationChange(pages[index].start);
    },
    [pages, onLocationChange],
  );
  const renderPage = useCallback(
    (index: number) => {
      const page = pages[index];
      return (
        <View style={styles.page}>
          {page.kind === 'image' ? (
            <Image source={{ uri: page.load() }} contentFit="contain" style={styles.image} />
          ) : (
            page.lines.map((line, i) => (
              <Text
                key={i}
                allowFontScaling={false}
                numberOfLines={1}
                ellipsizeMode="clip"
                style={[styles.line, textStyle, { height: textStyle.lineHeight }]}>
                <StyledRuns runs={line} />
              </Text>
            ))
          )}
          <Text allowFontScaling={false} style={styles.pageNumber}>
            {done ? `${index + 1} / ${pages.length}` : index + 1}
          </Text>
        </View>
      );
    },
    [pages, done, textStyle],
  );

  return (
    <>
      {pages.length > 0 && ready ? (
        <PageFlipView
          initialPage={findPage(pages, target)}
          onPageChange={onPageChange}
          width={size.width}
          height={size.height}
          paperColor={theme.background}
          pageCount={pages.length}
          renderPage={renderPage}
        />
      ) : done && !pages.length ? (
        <Text style={styles.message}>This file has no readable content.</Text>
      ) : (
        <ActivityIndicator color={theme.text} />
      )}
      {item?.kind === 'text' && (
        <LineMeasurer
          key={`${progress.chapter}:${progress.item}`}
          runs={item.runs}
          width={size.width - pagePadding.horizontal * 2}
          onDone={onMeasured}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: theme.background,
  },
  message: {
    color: theme.text,
    textAlign: 'center',
    padding: pagePadding.horizontal,
  },
  page: {
    flex: 1,
    paddingHorizontal: pagePadding.horizontal,
    paddingTop: pagePadding.top,
  },
  image: {
    flex: 1,
    marginBottom: pagePadding.bottom,
  },
  line: {
    color: theme.text,
  },
  pageNumber: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 16,
    textAlign: 'center',
    fontSize: 12,
    color: theme.text,
    opacity: 0.6,
  },
});
