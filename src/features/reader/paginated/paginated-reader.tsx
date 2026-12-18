import { Image } from 'expo-image';
import { useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFontSize } from '@/hooks/use-font-size';
import { usePageTheme } from '@/hooks/use-page-color';
import { PageDesigns, usePageDesign } from '@/hooks/use-page-design';
import { useReadingMode } from '@/hooks/use-reading-mode';
import { useTheme } from '@/hooks/use-theme';
import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem, ReadingLocation } from '@/types/document';

import { GoToPage } from '../core/go-to-page';
import { READER_HEADER_HEIGHT, ReaderHeader } from '../core/reader-header';
import { ReaderMenu } from '../core/reader-menu';
import { ScrollPages } from '../core/scroll-pages';
import { PageFlipView } from '../page-flip/page-flip-view';
import {
  DismissArea,
  SelectionProvider,
  useSelectionContext,
  useSelectionStore,
} from '../selection/selection-context';
import { SelectionMenu } from '../selection/selection-menu';
import { TextSelectionLayer } from '../selection/text-selection-layer';
import { FontSizeButton, FontSizePanel } from './font-size-button';
import { LineMeasurer } from './line-measurer';
import { StyledRuns } from './styled-runs';
import { findPage, locatePages } from './location';
import { paginateLines } from './paginate';
import { createTypography, pagePadding, TypographyContext } from './typography';
import type { Book, Line, Page } from './types';

type Size = { width: number; height: number };
type Insets = { top: number; bottom: number };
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
  const theme = usePageSurface();
  const typography = useMemo(() => createTypography(fontSize), [fontSize]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [goToOpen, setGoToOpen] = useState(false);
  const closeGoTo = useCallback(() => setGoToOpen(false), []);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [locked, setLocked] = useState(false);
  const [selectionStore, selecting] = useSelectionStore();
  if (selecting && headerVisible) setHeaderVisible(false);
  const toggleHeader = useCallback(() => {
    if (selecting) selectionStore.clear();
    else if (!locked) setHeaderVisible((visible) => !visible);
  }, [locked, selecting, selectionStore]);
  const hideHeader = useCallback(() => setHeaderVisible(false), []);
  const onTurn = useCallback(() => {
    setHeaderVisible(false);
    selectionStore.clear();
  }, [selectionStore]);
  // Taken once, while the status bar is still showing. Hiding it changes the live
  // insets, and the page layout must not move with them.
  const liveInsets = useSafeAreaInsets();
  const [insets] = useState<Insets>(liveInsets);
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
      style={[styles.container, { backgroundColor: theme.background }]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) setSize({ width, height });
      }}>
      <ReaderHeader
        visible={headerVisible || !!error}
        title={document.title}
        topInset={insets.top}
        right={<FontSizeButton onPress={() => setPanelOpen((open) => !open)} />}
        locked={locked}
        onLock={
          error
            ? undefined
            : () => {
                setLocked(true);
                selectionStore.clear();
                setHeaderVisible(false);
                setPanelOpen(false);
              }
        }
        onUnlock={() => {
          setLocked(false);
          setHeaderVisible(true);
        }}
      />
      {error ? (
        <Text style={[styles.message, { color: theme.text }]}>{error}</Text>
      ) : book && size ? (
        // A new page size or font size means new line breaks, so pagination starts over.
        <SelectionProvider
          documentId={document.id}
          store={selectionStore}
          enabled={!locked}>
        <DismissArea>
        <TypographyContext value={typography}>
          <BookPages
            key={`${size.width}x${size.height}@${fontSize}`}
            document={document}
            book={book}
            size={size}
            insets={insets}
            location={location}
            onLocationChange={setLocation}
            onTap={toggleHeader}
            onTurn={onTurn}
            onScrollStart={hideHeader}
            onEmpty={setError}
            goToOpen={goToOpen}
            onGoToClose={closeGoTo}
          />
        </TypographyContext>
        <SelectionMenu topInset={insets.top} bottomInset={insets.bottom} />
        </DismissArea>
        </SelectionProvider>
      ) : (
        <ActivityIndicator color={theme.text} />
      )}
      <ReaderMenu document={document} visible={headerVisible && !panelOpen} pageColors pageDesigns
        bottomInset={insets.bottom}
        onGoToPage={book && !error ? () => setGoToOpen(true) : undefined}
      />
      {panelOpen && <FontSizePanel top={insets.top + READER_HEADER_HEIGHT} onClose={() => setPanelOpen(false)} />}
    </View>
  );
}

/** Colors of the page, and the design picture drawn over them. */
function usePageSurface() {
  const color = usePageTheme();
  const [design] = usePageDesign();
  const base = design ? PageDesigns[design] : color;
  const paper = useMemo(
    () => ({
      image: design ? PageDesigns[design].image : undefined,
    }),
    [design],
  );
  return { background: base.background, text: base.text, paper };
}

type LocatedPage = Page & { start: ReadingLocation };
type Progress = { chapter: number; item: number; pages: LocatedPage[] };

type BookPagesProps = {
  document: DocumentItem;
  book: Book;
  size: Size;
  insets: Insets;
  location: ReadingLocation | null;
  onLocationChange: (location: ReadingLocation) => void;
  onTap: () => void;
  onTurn: () => void;
  onScrollStart: () => void;
  onEmpty: (message: string) => void;
  goToOpen: boolean;
  onGoToClose: () => void;
};

function BookPages({
  document,
  book,
  size,
  insets,
  location,
  onLocationChange,
  onTap,
  onTurn,
  onScrollStart,
  onEmpty,
  goToOpen,
  onGoToClose,
}: BookPagesProps) {
  const { store: selectionStore } = useSelectionContext();
  const selecting = useSyncExternalStore(
    selectionStore.subscribe,
    () => selectionStore.get().selection !== null,
    () => false,
  );
  const { text: textStyle } = useContext(TypographyContext);
  const [mode] = useReadingMode();
  const theme = usePageSurface();
  const { monochrome } = useTheme();
  const linesPerPage = Math.max(
    1,
    Math.floor((size.height - insets.top - insets.bottom - pagePadding.top - pagePadding.bottom) / textStyle.lineHeight),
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

  const empty = done && !pages.length;
  useEffect(() => {
    if (empty) onEmpty('This file has no readable content.');
  }, [empty, onEmpty]);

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
      onTurn();
    },
    [pages, onLocationChange, onTurn],
  );
  // Changing the key remounts the page view, which then opens at the new location.
  const [jump, setJump] = useState(0);
  const goTo = (index: number) => {
    onPageChange(index);
    setJump((value) => value + 1);
  };

  const renderPage = useCallback(
    (index: number) => {
      const page = pages[index];
      return (
        <View
          style={[
            styles.page,
            { paddingTop: insets.top + pagePadding.top, paddingBottom: insets.bottom },
          ]}>
          {page.kind === 'image' ? (
            <Image source={{ uri: page.load() }} contentFit="contain" style={[styles.image, monochrome && styles.gray]} />
          ) : (
            <PageLines page={page} color={theme.text} />
          )}
          <Text allowFontScaling={false} style={[styles.pageNumber, { color: theme.text }]}>
            {done ? `${index + 1} / ${pages.length}` : index + 1}
          </Text>
          {page.kind === 'text' && (
            <PageSelection page={page} top={insets.top + pagePadding.top} />
          )}
        </View>
      );
    },
    [pages, done, insets, theme, monochrome],
  );

  const scrollHeightOf = useCallback(
    (index: number) => {
      const page = pages[index];
      if (page.kind === 'image') return size.height * 0.75;
      const { chapter: at, item: within, offset } = page.start;
      const newChapter = index > 0 && at > 0 && within === 0 && offset === 0;
      const gap = newChapter ? 2 : page.gapBefore ? 1 : 0;
      return (page.lines.length + gap) * textStyle.lineHeight;
    },
    [pages, size.height, textStyle],
  );
  const renderScrollPage = useCallback(
    (index: number) => {
      const page = pages[index];
      return page.kind === 'image' ? (
        <Image source={{ uri: page.load() }} contentFit="contain" style={[styles.scrollImage, monochrome && styles.gray]} />
      ) : (
        // Bottom-aligned, so any gap before the page's first line is left above it.
        <View style={styles.scrollPage}>
          <PageLines page={page} color={theme.text} />
          <PageSelection
            page={page}
            top={scrollHeightOf(index) - page.lines.length * textStyle.lineHeight}
          />
        </View>
      );
    },
    [pages, theme, monochrome, scrollHeightOf, textStyle],
  );

  return (
    <>
      {pages.length > 0 && ready && mode === 'scroll' ? (
        <ScrollPages
          key={jump}
          initialPage={findPage(pages, location)}
          onPageChange={onPageChange}
          pageCount={pages.length}
          heightOf={scrollHeightOf}
          renderPage={renderScrollPage}
          onTap={onTap}
          onScrollStart={onScrollStart}
          scrollEnabled={!selecting}
          insets={insets}
          paperColor={theme.background}
          paper={theme.paper}
          textColor={theme.text}
          label={(index) => (done ? `${index + 1} / ${pages.length}` : `${index + 1}`)}
        />
      ) : pages.length > 0 && ready ? (
        <PageFlipView
          key={jump}
          initialPage={findPage(pages, location)}
          onPageChange={onPageChange}
          width={size.width}
          height={size.height}
          paperColor={theme.background}
          paper={theme.paper}
          pageCount={pages.length}
          renderPage={renderPage}
          onTap={onTap}
          frozen={selecting}
        />
      ) : (
        <ActivityIndicator color={theme.text} />
      )}
      {goToOpen && pages.length > 0 && ready && (
        <GoToPage
          current={findPage(pages, location)}
          count={pages.length}
          counting={!done}
          onClose={onGoToClose}
          onGo={goTo}
        />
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

function PageLines({ page, color }: { page: LocatedPage & { kind: 'text' }; color: string }) {
  const { text: textStyle } = useContext(TypographyContext);
  return page.lines.map((line, i) => (
    <Text
      key={i}
      allowFontScaling={false}
      numberOfLines={1}
      ellipsizeMode="clip"
      style={[textStyle, { color, height: textStyle.lineHeight }]}>
      <StyledRuns runs={line} />
    </Text>
  ));
}

function PageSelection({
  page,
  top,
}: {
  page: LocatedPage & { kind: 'text' };
  /** Where the first line starts within the page view. */
  top: number;
}) {
  return (
    <TextSelectionLayer
      lines={page.lines}
      scope={`${page.start.chapter}.${page.start.item}`}
      offset={page.start.offset}
      left={pagePadding.horizontal}
      top={top}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  message: {
    textAlign: 'center',
    padding: pagePadding.horizontal,
  },
  page: {
    flex: 1,
    paddingHorizontal: pagePadding.horizontal,
  },
  scrollPage: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: pagePadding.horizontal,
  },
  scrollImage: {
    flex: 1,
  },
  image: {
    flex: 1,
    marginBottom: pagePadding.bottom,
  },
  gray: {
    filter: [{ grayscale: 1 }],
  },
  pageNumber: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 16,
    textAlign: 'center',
    fontSize: 12,
    opacity: 0.6,
  },
});
