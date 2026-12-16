import { useMemo, useSyncExternalStore } from 'react';

import { AppThemes, DEFAULT_THEME, getThemeColors, type ThemeName } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getSetting, setSetting, subscribeToSettings } from '@/services/settings/settings-store';

function getThemeName(): ThemeName {
  const saved = getSetting('theme');
  return typeof saved === 'string' && Object.hasOwn(AppThemes, saved)
    ? (saved as ThemeName)
    : DEFAULT_THEME;
}

function setThemeName(name: ThemeName) {
  setSetting('theme', name);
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
