import type { ReactNode } from 'react';

/**
 * Contract for the page-turn animation. The flip engine knows nothing about file
 * formats: a format reader supplies the page count and how to render one page.
 */
export type PageFlipProps = {
  pageCount: number;
  initialPage?: number;
  renderPage: (index: number) => ReactNode;
  onPageChange?: (index: number) => void;
};
