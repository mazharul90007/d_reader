import type { ReadingLocation } from '@/types/document';

import { runsToText } from './runs';
import type { Page } from './types';

/** Attaches to each page of one book item the location where that page starts. */
export function locatePages(pages: Page[], chapter: number, item: number) {
  let offset = 0;
  return pages.map((page) => {
    const located = { ...page, start: { chapter, item, offset } };
    if (page.kind === 'text') {
      // Whitespace is not counted: it differs with where the lines happen to break.
      for (const line of page.lines) offset += runsToText(line).replace(/\s/g, '').length;
    }
    return located;
  });
}

function compareLocations(a: ReadingLocation, b: ReadingLocation) {
  return a.chapter - b.chapter || a.item - b.item || a.offset - b.offset;
}

/** Index of the page that contains `location`. */
export function findPage(pages: { start: ReadingLocation }[], location: ReadingLocation | null) {
  if (!location) return 0;
  let found = 0;
  pages.forEach((page, index) => {
    if (compareLocations(page.start, location) <= 0) found = index;
  });
  return found;
}
