import { useContext } from 'react';
import { Text } from 'react-native';

import { TypographyContext } from './typography';
import type { Run } from './types';

/** Renders runs as nested Text. Used for both measuring and display, so the two always match. */
export function StyledRuns({ runs }: { runs: Run[] }) {
  const { runStyle } = useContext(TypographyContext);
  return runs.map((run, i) => (
    <Text key={i} style={runStyle(run)}>
      {run.text}
    </Text>
  ));
}
