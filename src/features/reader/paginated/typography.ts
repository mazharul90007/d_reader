import { createContext } from 'react';
import { Platform } from 'react-native';

import { Fonts, Spacing } from '@/constants/theme';

import type { Run } from './types';

// Headings scale with the body text and stay within its line height, so every line
// sits on the same grid.
const headingScales = { 1: 22 / 18, 2: 20 / 18 };

export function createTypography(fontSize: number) {
  return {
    text: {
      // Canvas text measurement on web cannot resolve CSS variables, so use a literal stack.
      fontFamily: Platform.OS === 'web' ? 'Georgia, "Times New Roman", serif' : Fonts.serif,
      fontSize,
      lineHeight: Math.round(fontSize * 1.6),
    },
    runStyle: (run: Run) => ({
      fontSize: run.heading ? Math.round(fontSize * headingScales[run.heading]) : fontSize,
      fontWeight: run.bold ? ('700' as const) : ('400' as const),
      fontStyle: run.italic ? ('italic' as const) : ('normal' as const),
    }),
  };
}

export type Typography = ReturnType<typeof createTypography>;

/** How text is set on the page. Measuring and display both read it, so they always match. */
export const TypographyContext = createContext<Typography>(createTypography(18));

export const pagePadding = {
  horizontal: Spacing.four,
  top: Spacing.four,
  /** Leaves room for the page number. */
  bottom: 48,
};
