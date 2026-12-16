import { useSyncExternalStore } from 'react';

import { getSetting, setSetting, subscribeToSettings } from '@/services/settings/settings-store';

export const FONT_SIZES = [14, 16, 18, 20, 22, 24, 28];
const DEFAULT_FONT_SIZE = 18;

function getFontSize() {
  const saved = getSetting('fontSize');
  return typeof saved === 'number' && FONT_SIZES.includes(saved) ? saved : DEFAULT_FONT_SIZE;
}

function setFontSize(value: number) {
  setSetting('fontSize', value);
}

/** The reading font size, shared by all screens and remembered between launches. */
export function useFontSize() {
  const value = useSyncExternalStore(subscribeToSettings, getFontSize, () => DEFAULT_FONT_SIZE);
  return [value, setFontSize] as const;
}
