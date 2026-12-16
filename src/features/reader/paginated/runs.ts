import type { Run } from './types';

export function runsToText(runs: Run[]) {
  return runs.map((run) => run.text).join('');
}

/** The runs covering characters [start, end) of the concatenated text. */
export function sliceRuns(runs: Run[], start: number, end: number): Run[] {
  const result: Run[] = [];
  let offset = 0;
  for (const run of runs) {
    const from = Math.max(start, offset);
    const to = Math.min(end, offset + run.text.length);
    if (from < to) result.push({ ...run, text: run.text.slice(from - offset, to - offset) });
    offset += run.text.length;
    if (offset >= end) break;
  }
  return result;
}
