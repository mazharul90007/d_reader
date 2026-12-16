import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PixelRatio, StyleSheet, Text, View } from 'react-native';

import { ReadingThemes } from '@/constants/colors';
import { documentsRepository } from '@/services/documents/documents-repository';

import type { ReaderProps } from '../../core/types';
import { PageFlipView } from '../../page-flip/page-flip-view';
import { openPdfSession } from './pdf-session';

const theme = ReadingThemes.light;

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
  const [zoomed, setZoomed] = useState(false);
  const [detail, setDetail] = useState<{ index: number; image: string } | null>(null);
  if (!zoomed && detail) setDetail(null);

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
      onLoaded: (count) => {
        setPageCount(count);
        setPage((saved) => Math.min(saved, count - 1));
      },
      onError: setError,
      onDetail: (index, image) => setDetail({ index, image }),
      onPage: (index, image) =>
        setImages((previous) => {
          const next: Record<number, string | null> = { [index]: image };
          for (const kept of wantedRef.current) {
            if (kept !== index && kept in previous) next[kept] = previous[kept];
          }
          return next;
        }),
    });
    session.current = opened;
    opened.setWanted(wantedRef.current);
    return () => {
      opened.close();
      session.current = null;
    };
  }, [document, renderWidth]);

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
      documentsRepository
        .saveReadingState(document.id, {
          location: { chapter: index, item: 0, offset: 0 },
          progress: pageCount > 1 ? index / (pageCount - 1) : 1,
        })
        .catch((e: unknown) => console.warn(e));
    },
    [document.id, pageCount],
  );

  const renderPage = useCallback(
    (index: number) => {
      const image = detail?.index === index ? detail.image : images[index];
      return (
        <View style={styles.page}>
          {image ? (
            <Image source={{ uri: image }} contentFit="contain" style={styles.image} />
          ) : image === null ? (
            <Text style={styles.message}>This page could not be displayed.</Text>
          ) : (
            <ActivityIndicator color={theme.text} />
          )}
          <Text allowFontScaling={false} style={styles.pageNumber}>
            {index + 1} / {pageCount}
          </Text>
        </View>
      );
    },
    [images, detail, pageCount],
  );

  return (
    <View
      style={styles.container}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) setSize({ width, height });
      }}>
      {error ? (
        <Text style={styles.message}>{error}</Text>
      ) : size && pageCount > 0 ? (
        <PageFlipView
          key={`${size.width}x${size.height}`}
          width={size.width}
          height={size.height}
          paperColor={theme.background}
          pageCount={pageCount}
          initialPage={page}
          onPageChange={onPageChange}
          zoomable
          onZoomChange={setZoomed}
          renderPage={renderPage}
        />
      ) : (
        <ActivityIndicator color={theme.text} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: theme.background,
  },
  page: {
    flex: 1,
    justifyContent: 'center',
  },
  image: {
    flex: 1,
    marginBottom: 32,
  },
  message: {
    color: theme.text,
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
    color: theme.text,
    opacity: 0.6,
  },
});
