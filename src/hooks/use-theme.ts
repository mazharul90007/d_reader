import { useMemo, useSyncExternalStore } from 'react';

import {
  AppThemes,
  DEFAULT_READING_THEME,
  DEFAULT_THEME,
  getThemeColors,
  type ThemeName,
} from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getSetting, setSetting, subscribeToSettings } from '@/services/settings/settings-store';

function getThemeName(): ThemeName {
  const saved = getSetting('theme');
  return typeof saved === 'string' && Object.hasOwn(AppThemes, saved)
    ? (saved as ThemeName)
    : DEFAULT_THEME;
}

function setThemeName(name: ThemeName) {
  const previous = getThemeName();
  setSetting('theme', name);

  // A black and white theme brings its gray page with it, and gives the old page color
  // back when it is left. The page color can still be changed from the reading menu.
  if (AppThemes[name].monochrome && !AppThemes[previous].monochrome) {
    setSetting('pageColorBeforePaper', getSetting('pageColor') ?? DEFAULT_READING_THEME);
    setSetting('pageColor', 'paper');
  } else if (!AppThemes[name].monochrome && getSetting('pageColor') === 'paper') {
    setSetting('pageColor', getSetting('pageColorBeforePaper') ?? DEFAULT_READING_THEME);
  }
}

/** The theme picked in Settings, remembered between launches. */
export function useThemeName() {
  const name = useSyncExternalStore(subscribeToSettings, getThemeName, () => DEFAULT_THEME);
  return [name, setThemeName] as const;
}

/** Colors of the picked theme, in the system's light or dark variant. */
export function useTheme() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [name] = useThemeName();
  return useMemo(() => getThemeColors(name, scheme), [name, scheme]);
}
