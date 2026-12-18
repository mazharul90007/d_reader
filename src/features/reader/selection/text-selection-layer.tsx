import { useCallback, useContext, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { sliceRuns } from '../paginated/runs';
import { StyledRuns } from '../paginated/styled-runs';
import { TypographyContext } from '../paginated/typography';
import type { Line } from '../paginated/types';
import { SelectionOverlay, type Rect } from './selection-overlay';
import { tokenizeLines } from './tokens';

/**
 * Selection for a page of book text. Fills the page; `left` and `top` say where the first
 * line starts in it. Where each word sits is measured only once it is needed: when the
 * page is touched, or has a highlight to draw.
 */
export function TextSelectionLayer({
  lines,
  scope,
  offset,
  left,
  top,
}: {
  lines: Line[];
  scope: string;
  offset: number;
  left: number;
  top: number;
}) {
  const { text: textStyle } = useContext(TypographyContext);
  const byLine = useMemo(() => tokenizeLines(lines, offset), [lines, offset]);
  const tokens = useMemo(() => byLine.flat(), [byLine]);

  const [measuring, setMeasuring] = useState(false);
  const measure = useCallback(() => setMeasuring(true), []);
  // Per line: the right edge and the width of each of its words.
  const [widths, setWidths] = useState<Record<number, number[]>>({});
  const collected = useRef<Record<number, number[]>>({});

  const textLines = useMemo(() => byLine.filter((words) => words.length).length, [byLine]);
  const lineHeight = textStyle.lineHeight;
  const rects = useMemo(() => {
    if (Object.keys(widths).length < textLines) return null;
    return byLine.flatMap((words, line) =>
      words.map((_, word): Rect => {
        const end = widths[line]?.[word * 2] ?? 0;
        const width = widths[line]?.[word * 2 + 1] ?? 0;
        return { left: left + end - width, top: top + line * lineHeight, width, height: lineHeight };
      }),
    );
  }, [widths, textLines, byLine, left, top, lineHeight]);

  return (
    <>
      {measuring &&
        !rects &&
        lines.map((line, index) => {
          if (!byLine[index].length) return null;
          const text = line.map((run) => run.text).join('');
          return (
            <View key={index} style={styles.measure}>
              {/* Two lines for every word: the text up to its end, then the word alone. */}
              <Text
                allowFontScaling={false}
                accessible={false}
                style={[textStyle, styles.text]}
                onTextLayout={(event) => {
                  collected.current[index] = event.nativeEvent.lines.map((l) => l.width);
                  if (Object.keys(collected.current).length === textLines) {
                    setWidths({ ...collected.current });
                  }
                }}>
                {[...text.matchAll(/\S+/g)].map((match, word) => (
                  <Text key={word}>
                    {word > 0 ? '\n' : ''}
                    <StyledRuns runs={sliceRuns(line, 0, match.index + match[0].length)} />
                    {'\n'}
                    <StyledRuns runs={sliceRuns(line, match.index, match.index + match[0].length)} />
                  </Text>
                ))}
              </Text>
            </View>
          );
        })}
      <SelectionOverlay scope={scope} tokens={tokens} rects={rects} onNeedRects={measure} />
    </>
  );
}

const styles = StyleSheet.create({
  measure: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 6000,
    opacity: 0,
    pointerEvents: 'none',
  },
  text: {
    alignSelf: 'flex-start',
  },
});
