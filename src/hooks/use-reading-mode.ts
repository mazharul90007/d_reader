import { useSyncExternalStore } from 'react';

import { getSetting, setSetting, subscribeToSettings } from '@/services/settings/settings-store';

export type ReadingMode = 'turn' | 'scroll';

function getReadingMode(): ReadingMode {
  return getSetting('readingMode') === 'scroll' ? 'scroll' : 'turn';
}

function setReadingMode(mode: ReadingMode) {
  setSetting('readingMode', mode);
}

/** How books are read: turning pages or scrolling. Remembered between launches. */
export function useReadingMode() {
  const mode = useSyncExternalStore(subscribeToSettings, getReadingMode, () => 'turn' as const);
  return [mode, setReadingMode] as const;
}
