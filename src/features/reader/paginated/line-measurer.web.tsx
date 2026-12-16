import { useContext, useEffect } from 'react';

import type { LineMeasurerProps } from './line-measurer';
import { runsToText, sliceRuns } from './runs';
import { TypographyContext } from './typography';
import type { Line, Run } from './types';

/** react-native-web has no onTextLayout, so lines are broken with canvas text metrics. */
export function LineMeasurer({ runs, width, onDone }: LineMeasurerProps) {
  const typography = useContext(TypographyContext);
  useEffect(() => {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return;

    const measure = (part: Run[]) =>
      part.reduce((total, run) => {
        const style = typography.runStyle(run);
        context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize}px ${typography.text.fontFamily}`;
        return total + context.measureText(run.text).width;
      }, 0);

    const text = runsToText(runs);
    const lines: Line[] = [];
    let paragraphStart = 0;
    for (const paragraph of text.split('\n')) {
      let lineStart = paragraphStart;
      let lineWidth = 0;
      let cursor = paragraphStart;
      const breakAt = (position: number) => {
        lines.push(sliceRuns(runs, lineStart, position));
        lineStart = position;
        lineWidth = 0;
      };

      for (const token of paragraph.match(/\S+\s*|\s+/g) ?? []) {
        const word = token.trimEnd();
        const wordWidth = measure(sliceRuns(runs, cursor, cursor + word.length));
        if (lineWidth + wordWidth > width && cursor > lineStart) breakAt(cursor);
        if (wordWidth > width) {
          // A single word wider than the page: break it by characters.
          let position = cursor;
          for (const char of word) {
            const charWidth = measure(sliceRuns(runs, position, position + char.length));
            if (lineWidth + charWidth > width && position > lineStart) breakAt(position);
            lineWidth += charWidth;
            position += char.length;
          }
          lineWidth += measure(sliceRuns(runs, position, cursor + token.length));
        } else {
          lineWidth += measure(sliceRuns(runs, cursor, cursor + token.length));
        }
        cursor += token.length;
      }
      lines.push(sliceRuns(runs, lineStart, cursor));
      paragraphStart = cursor + 1;
    }
    onDone(lines);
  }, [runs, width, onDone, typography]);

  return null;
}
