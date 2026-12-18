import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PdfPageText } from '../formats/pdf/pdf-session';
import { SelectionOverlay, type Rect } from './selection-overlay';
import type { Token } from './tokens';

/**
 * Selection for a PDF page. The page itself is an image; `text` says where its words are.
 * Fills the same area as the image.
 */
export function PdfTextLayer({ index, text }: { index: number; text: PdfPageText }) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  const tokens = useMemo(() => {
    const result: Token[] = [];
    for (const [word, , , , , line] of text.words) {
      const start = result.at(-1)?.end ?? 0;
      result.push({ start, end: start + word.length, text: word, line });
    }
    return result;
  }, [text]);

  const rects = useMemo(() => {
    if (!size || !size.width || !size.height) return null;
    // Where `contentFit="contain"` puts the page image within this area.
    const width = Math.min(size.width, size.height / text.aspect);
    const height = width * text.aspect;
    const left = (size.width - width) / 2;
    const top = (size.height - height) / 2;
    return text.words.map(
      ([, x, y, w, h]): Rect => ({
        left: left + x * width,
        top: top + y * height,
        width: w * width,
        height: h * height,
      }),
    );
  }, [size, text]);

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.layer]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}>
      <SelectionOverlay scope={`p${index}`} tokens={tokens} rects={rects} />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    pointerEvents: 'box-none',
  },
});
