import type { ReactNode } from 'react';

import type { Paper } from '../core/paper-layers';

/**
 * Contract for the page-turn animation. The flip engine knows nothing about file
 * formats: a format reader supplies the page count and how to render one page.
 */
export type PageFlipProps = {
  width: number;
  height: number;
  paperColor: string;
  /** Picture and grain drawn on every page, over the paper color. */
  paper?: Paper;
  pageCount: number;
  initialPage?: number;
  renderPage: (index: number) => ReactNode;
  onPageChange?: (index: number) => void;
  /** Allows pinching to zoom. While zoomed, dragging pans the page and does not turn it. */
  zoomable?: boolean;
  onZoomChange?: (zoomed: boolean) => void;
  /** Turns off turning, zooming and taps, while text on the page is selected. */
  frozen?: boolean;
  /** A tap on the page. Taps never turn the page. */
  onTap?: () => void;
};
