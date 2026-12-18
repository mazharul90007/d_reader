import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PixelRatio, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReadingThemes } from '@/constants/colors';
import { usePageColor } from '@/hooks/use-page-color';
import { useTheme } from '@/hooks/use-theme';
import { useReadingMode } from '@/hooks/use-reading-mode';
import { documentsRepository } from '@/services/documents/documents-repository';

import { GoToPage } from '../../core/go-to-page';
import { ReaderHeader } from '../../core/reader-header';
import { ReaderMenu } from '../../core/reader-menu';
import { ScrollPages } from '../../core/scroll-pages';
import type { ReaderProps } from '../../core/types';
import { PageFlipView } from '../../page-flip/page-flip-view';
import { PdfTextLayer } from '../../selection/pdf-text-layer';
import { DismissArea, SelectionProvider, useSelectionStore } from '../../selection/selection-context';
import { SelectionMenu } from '../../selection/selection-menu';
import { openPdfSession, type PdfPageText, type PdfTint } from './pdf-session';

/** Sharp enough for body text on a phone, without holding huge images in memory. */
const MAX_RENDER_WIDTH = 1600;
/** Pages kept rendered around the current one, most urgent first. */
const WINDOW = [0, 1, -1, 2, 3, -2];

type Size = { width: number; height: number };

export function PdfReader({ document }: ReaderProps) {
  const [size, setSize] = useState<Size | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [page, setPage] = useState(document.location?.chapter ?? 0);
  const [images, setImages] = useState<Record<number, string | null>>({});
  const [texts, setTexts] = useState<Record<number, PdfPageText | null>>({});
  const [zoomed, setZoomed] = useState(false);
  const [detail, setDetail] = useState<{ index: number; image: string } | null>(null);
  if (!zoomed && detail) setDetail(null);
  const [mode] = useReadingMode();
  const [pageColor] = usePageColor();
  const theme = ReadingThemes[pageColor];
  const { monochrome } = useTheme();
  const tint = useMemo<PdfTint | null>(
    () =>
      pageColor === 'light'
        ? null
        : {
            background: theme.background,
            text: theme.text,
            invert: pageColor === 'dark',
            white: ReadingThemes.light.background,
          },
    [pageColor, theme],
  );
  const tintRef = useRef(tint);
  if (mode === 'scroll' && zoomed) setZoomed(false);
  // Height divided by width of a page. Scrolling needs it before it can lay pages out.
  const [aspect, setAspect] = useState<number | null>(null);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [goToOpen, setGoToOpen] = useState(false);
  // Changing this remounts the page view, which then opens at the new page.
  const [jump, setJump] = useState(0);
  const hideHeader = useCallback(() => setHeaderVisible(false), []);
  const [locked, setLocked] = useState(false);
  const [selectionStore, selecting] = useSelectionStore();
  if (selecting && headerVisible) setHeaderVisible(false);
  const toggleHeader = useCallback(() => {
    if (selecting) selectionStore.clear();
    else if (!locked) setHeaderVisible((visible) => !visible);
  }, [locked, selecting, selectionStore]);
  // Taken once, while the status bar is still showing, so the page does not move with it.
  const liveInsets = useSafeAreaInsets();
  const [insets] = useState(liveInsets);

  const wanted = useMemo(
    () => WINDOW.map((offset) => page + offset).filter((index) => index >= 0 && index < pageCount),
    [page, pageCount],
  );
  const wantedRef = useRef(wanted);
  const session = useRef<ReturnType<typeof openPdfSession> | null>(null);

  const renderWidth = size ? Math.min(Math.round(size.width * PixelRatio.get()), MAX_RENDER_WIDTH) : 0;
  useEffect(() => {
    if (!renderWidth) return;
    const opened = openPdfSession({
      document,
      width: renderWidth,
      tint: tintRef.current,
      onLoaded: (count) => {
        setPageCount(count);
        setPage((saved) => Math.min(saved, count - 1));
      },
      onError: setError,
      onDetail: (index, image) => setDetail({ index, image }),
      onPage: (index, image, text) => {
        setTexts((previous) => ({ ...previous, [index]: text }));
        setImages((previous) => {
          const next: Record<number, string | null> = { [index]: image };
          for (const kept of wantedRef.current) {
            if (kept !== index && kept in previous) next[kept] = previous[kept];
          }
          return next;
        });
      },
    });
    session.current = opened;
    opened.setWanted(wantedRef.current);
    return () => {
      opened.close();
      session.current = null;
    };
  }, [document, renderWidth]);

  useEffect(() => {
    tintRef.current = tint;
    session.current?.setTint(tint);
  }, [tint]);

  useEffect(() => {
    wantedRef.current = wanted;
    session.current?.setWanted(wanted);
  }, [wanted]);

  useEffect(() => {
    session.current?.setDetail(zoomed ? page : null);
  }, [zoomed, page]);

  const onPageChange = useCallback(
    (index: number) => {
      setPage(index);
      setHeaderVisible(false);
      selectionStore.clear();
      documentsRepository
        .saveReadingState(document.id, {
          location: { chapter: index, item: 0, offset: 0 },
          progress: pageCount > 1 ? index / (pageCount - 1) : 1,
        })
        .catch((e: unknown) => console.warn(e));
    },
    [document.id, pageCount, selectionStore],
  );

  const renderPage = useCallback(
    (index: number) => {
      const image = detail?.index === index ? detail.image : images[index];
      return (
        <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          {image ? (
            <View style={styles.image}>
              <Image
                source={{ uri: image }}
                contentFit="contain"
                style={[StyleSheet.absoluteFill, monochrome && styles.gray]}
              />
              {texts[index] && <PdfTextLayer index={index} text={texts[index]} />}
            </View>
          ) : image === null ? (
            <Text style={[styles.message, { color: theme.text }]}>This page could not be displayed.</Text>
          ) : (
            <ActivityIndicator color={theme.text} />
          )}
          <Text allowFontScaling={false} style={[styles.pageNumber, { color: theme.text }]}>
            {index + 1} / {pageCount}
          </Text>
        </View>
      );
    },
    [images, texts, detail, pageCount, insets, theme, monochrome],
  );

  const pageWidth = size?.width ?? 0;
  const scrollHeightOf = useCallback(
    () => Math.round(pageWidth * (aspect ?? 1.414)) + 8,
    [pageWidth, aspect],
  );
  const renderScrollPage = useCallback(
    (index: number) => {
      const image = images[index];
      return (
        <View style={styles.page}>
          {image ? (
            <View style={styles.scrollImage}>
              <Image
                source={{ uri: image }}
                contentFit="contain"
                style={[StyleSheet.absoluteFill, monochrome && styles.gray]}
              />
              {texts[index] && <PdfTextLayer index={index} text={texts[index]} />}
            </View>
          ) : image === null ? (
            <Text style={[styles.message, { color: theme.text }]}>This page could not be displayed.</Text>
          ) : (
            <ActivityIndicator color={theme.text} />
          )}
        </View>
      );
    },
    [images, texts, theme, monochrome],
  );
  const measured = images[page];

  return (
    <SelectionProvider
      documentId={document.id}
      store={selectionStore}
      enabled={!locked}>
    <DismissArea>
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
        locked={locked}
        onLock={
          error
            ? undefined
            : () => {
                setLocked(true);
                selectionStore.clear();
                setHeaderVisible(false);
              }
        }
        onUnlock={() => {
          setLocked(false);
          setHeaderVisible(true);
        }}
      />
      <ReaderMenu document={document} visible={headerVisible} pageColors
        bottomInset={insets.bottom}
        onGoToPage={pageCount > 0 && !error ? () => setGoToOpen(true) : undefined}
      />
      {goToOpen && (
        <GoToPage
          current={page}
          count={pageCount}
          onClose={() => setGoToOpen(false)}
          onGo={(index) => {
            onPageChange(index);
            setJump((value) => value + 1);
          }}
        />
      )}
      {error ? (
        <Text style={[styles.message, { color: theme.text }]}>{error}</Text>
      ) : size && pageCount > 0 && mode === 'scroll' ? (
        aspect !== null || measured === null ? (
          <ScrollPages
            key={jump}
            initialPage={page}
            onPageChange={onPageChange}
            pageCount={pageCount}
            heightOf={scrollHeightOf}
            renderPage={renderScrollPage}
            onTap={toggleHeader}
            onScrollStart={hideHeader}
            scrollEnabled={!selecting}
            insets={insets}
            paperColor={theme.background}
            textColor={theme.text}
            label={(index) => `${index + 1} / ${pageCount}`}
          />
        ) : (
          <>
            <ActivityIndicator color={theme.text} />
            {measured && (
              <Image
                source={{ uri: measured }}
                style={styles.probe}
                onLoad={({ source }) => setAspect(source.height / source.width)}
              />
            )}
          </>
        )
      ) : size && pageCount > 0 ? (
        <PageFlipView
          key={`${size.width}x${size.height}:${jump}`}
          width={size.width}
          height={size.height}
          paperColor={theme.background}
          pageCount={pageCount}
          initialPage={page}
          onPageChange={onPageChange}
          zoomable={!locked}
          onZoomChange={setZoomed}
          onTap={toggleHeader}
          frozen={selecting}
          renderPage={renderPage}
        />
      ) : (
        <ActivityIndicator color={theme.text} />
      )}
      <SelectionMenu topInset={insets.top} bottomInset={insets.bottom} />
    </View>
    </DismissArea>
    </SelectionProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  page: {
    flex: 1,
    justifyContent: 'center',
  },
  image: {
    flex: 1,
    marginBottom: 32,
  },
  scrollImage: {
    flex: 1,
    marginBottom: 8,
  },
  gray: {
    filter: [{ grayscale: 1 }],
  },
  probe: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  message: {
    textAlign: 'center',
    padding: 24,
  },
  pageNumber: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 12,
    textAlign: 'center',
    fontSize: 12,
    opacity: 0.6,
  },
});
