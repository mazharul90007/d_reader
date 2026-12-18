import { useSyncExternalStore } from 'react';

import { DEFAULT_READING_THEME, ReadingThemes, type ReadingTheme } from '@/constants/colors';
import { getSetting, setSetting, subscribeToSettings } from '@/services/settings/settings-store';

function getPageColor(): ReadingTheme {
  const saved = getSetting('pageColor');
  return typeof saved === 'string' && Object.hasOwn(ReadingThemes, saved)
    ? (saved as ReadingTheme)
    : DEFAULT_READING_THEME;
}

function setPageColor(name: ReadingTheme) {
  setSetting('pageColor', name);
}

/** The color of the page books are read on. Remembered between launches. */
export function usePageColor() {
  const name = useSyncExternalStore(subscribeToSettings, getPageColor, () => DEFAULT_READING_THEME);
  return [name, setPageColor] as const;
}

/** Background and text colors of the picked page color. */
export function usePageTheme() {
  const [name] = usePageColor();
  return ReadingThemes[name];
}
