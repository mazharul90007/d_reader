import { useContext, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { chunkText } from './chunk-text';
import { runsToText, sliceRuns } from './runs';
import { StyledRuns } from './styled-runs';
import { TypographyContext } from './typography';
import type { Line, Run } from './types';

export type LineMeasurerProps = {
  runs: Run[];
  width: number;
  onDone: (lines: Line[]) => void;
};

/**
 * Breaks styled text into the lines the platform text engine would render at `width`,
 * by laying it out invisibly, one chunk at a time.
 */
export function LineMeasurer({ runs, width, onDone }: LineMeasurerProps) {
  const typography = useContext(TypographyContext);
  const text = useMemo(() => runsToText(runs), [runs]);
  const chunks = useMemo(() => chunkText(text), [text]);
  const [index, setIndex] = useState(0);
  const lines = useRef<Line[]>([]);
  const measured = useRef(-1);

  if (index >= chunks.length) return null;
  const [start, end] = chunks[index];

  return (
    <Text
      key={index}
      allowFontScaling={false}
      accessible={false}
      style={[styles.measure, typography.text, { width }]}
      onTextLayout={(event) => {
        if (measured.current >= index) return;
        measured.current = index;

        // The platform reports each line as a string. Find it in the source to recover its styles.
        let cursor = start;
        const before = lines.current.length;
        for (const { text: raw } of event.nativeEvent.lines) {
          const line = raw.replace(/[\r\n​]+$/, '');
          if (!line) {
            lines.current.push([]);
            if (text[cursor] === '\n') cursor++;
            continue;
          }
          const found = text.indexOf(line, cursor);
          const from = found === -1 ? cursor : found;
          const to = Math.min(end, from + line.length);
          lines.current.push(sliceRuns(runs, from, to));
          cursor = text[to] === '\n' ? to + 1 : to;
        }
        if (lines.current.length === before) lines.current.push([]);

        if (index + 1 === chunks.length) onDone(lines.current);
        setIndex(index + 1);
      }}>
      {/* A zero-width space keeps an empty chunk measurable. */}
      {end > start ? <StyledRuns runs={sliceRuns(runs, start, end)} /> : '​'}
    </Text>
  );
}

const styles = StyleSheet.create({
  measure: {
    position: 'absolute',
    opacity: 0,
    pointerEvents: 'none',
  },
});
