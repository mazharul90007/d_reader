import type { Line, Page } from './types';

const isBlank = (line: Line) => line.every((run) => !run.text.trim());

/** Groups lines into pages. A page never starts with the blank line between two paragraphs. */
export function paginateLines(lines: Line[], linesPerPage: number): Page[] {
  const pages: Page[] = [];
  let current: Line[] = [];
  let gapBefore = false;
  for (const line of lines) {
    if (current.length === 0 && isBlank(line)) {
      gapBefore = true;
      continue;
    }
    current.push(line);
    if (current.length === linesPerPage) {
      pages.push({ kind: 'text', lines: current, gapBefore });
      current = [];
      gapBefore = false;
    }
  }
  if (current.length) pages.push({ kind: 'text', lines: current, gapBefore });
  return pages;
}
