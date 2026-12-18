/**
 * Every color in the app lives in this file. To change a color, change it here.
 *
 * - `AppThemes`: colors that change with the theme the user picks in Settings.
 *   Read them in components with `useTheme()`.
 * - Everything below `AppThemes`: colors that stay the same in every theme.
 *   Import them directly.
 *
 * (The splash screen and launcher icon colors are native build settings and live in app.json.)
 */

type SchemeColors = {
  text: string;
  textSecondary: string;
  background: string;
  backgroundElement: string;
  backgroundSelected: string;
  surface: string;
  border: string;
  primary: string;
  onPrimary: string;
};

type AppTheme = {
  label: string;
  /** Black and white like an e-reader: covers and pictures in books are shown in gray. */
  monochrome: boolean;
  light: SchemeColors;
  dark: SchemeColors;
  /** Active tab pill. */
  brandGradient: readonly [string, string];
  /** Big cards on the home screen. */
  heroGradient: readonly [string, string, string];
  /** Text and icons on the white buttons inside hero cards. */
  onHeroButton: string;
  heroShadow: string;
  buttonShadow: string;
  barShadow: string;
};

export const AppThemes = {
  indigo: {
    label: 'Indigo',
    monochrome: false,
    light: {
      text: '#000000',
      textSecondary: '#60646C',
      background: '#F7F7FB',
      backgroundElement: '#F0F0F3',
      backgroundSelected: '#E0E1E6',
      surface: '#FFFFFF',
      border: '#E6E6EF',
      primary: '#4F46E5',
      onPrimary: '#FFFFFF',
    },
    dark: {
      text: '#FFFFFF',
      textSecondary: '#B0B4BA',
      background: '#0B0B10',
      backgroundElement: '#212225',
      backgroundSelected: '#2E3135',
      surface: '#1B1B24',
      border: '#2C2C3A',
      primary: '#818CF8',
      onPrimary: '#0B0B14',
    },
    brandGradient: ['#6366F1', '#8B5CF6'],
    heroGradient: ['#4F46E5', '#7C3AED', '#A855F7'],
    onHeroButton: '#312E81',
    heroShadow: 'rgba(79, 70, 229, 0.35)',
    buttonShadow: 'rgba(49, 46, 129, 0.12)',
    barShadow: 'rgba(49, 46, 129, 0.18)',
  },
  emerald: {
    label: 'Emerald',
    monochrome: false,
    light: {
      text: '#000000',
      textSecondary: '#5C6863',
      background: '#F4F9F6',
      backgroundElement: '#EAF1ED',
      backgroundSelected: '#DAE5DF',
      surface: '#FFFFFF',
      border: '#DFEAE4',
      primary: '#047857',
      onPrimary: '#FFFFFF',
    },
    dark: {
      text: '#FFFFFF',
      textSecondary: '#ADBAB3',
      background: '#08100D',
      backgroundElement: '#1D2521',
      backgroundSelected: '#29342E',
      surface: '#141E19',
      border: '#25342C',
      primary: '#34D399',
      onPrimary: '#052E1F',
    },
    brandGradient: ['#059669', '#0D9488'],
    heroGradient: ['#047857', '#0D9488', '#14B8A6'],
    onHeroButton: '#064E3B',
    heroShadow: 'rgba(4, 120, 87, 0.35)',
    buttonShadow: 'rgba(6, 78, 59, 0.12)',
    barShadow: 'rgba(6, 78, 59, 0.18)',
  },
  rose: {
    label: 'Rose',
    monochrome: false,
    light: {
      text: '#000000',
      textSecondary: '#6E6064',
      background: '#FCF6F8',
      backgroundElement: '#F5ECEF',
      backgroundSelected: '#EBDDE2',
      surface: '#FFFFFF',
      border: '#F0E2E7',
      primary: '#E11D48',
      onPrimary: '#FFFFFF',
    },
    dark: {
      text: '#FFFFFF',
      textSecondary: '#BEAFB3',
      background: '#110A0C',
      backgroundElement: '#272022',
      backgroundSelected: '#382D30',
      surface: '#21171A',
      border: '#3A292E',
      primary: '#FB7185',
      onPrimary: '#3B0712',
    },
    brandGradient: ['#F43F5E', '#DB2777'],
    heroGradient: ['#E11D48', '#DB2777', '#F472B6'],
    onHeroButton: '#881337',
    heroShadow: 'rgba(225, 29, 72, 0.35)',
    buttonShadow: 'rgba(136, 19, 55, 0.12)',
    barShadow: 'rgba(136, 19, 55, 0.18)',
  },
  paper: {
    label: 'Paper',
    monochrome: true,
    light: {
      text: '#111111',
      textSecondary: '#5E5E5E',
      background: '#EDEDEA',
      backgroundElement: '#E2E2DF',
      backgroundSelected: '#D0D0CD',
      surface: '#F8F8F6',
      border: '#D9D9D6',
      primary: '#1F1F1F',
      onPrimary: '#FFFFFF',
    },
    dark: {
      text: '#E6E6E6',
      textSecondary: '#A3A3A3',
      background: '#0E0E0E',
      backgroundElement: '#242424',
      backgroundSelected: '#333333',
      surface: '#1A1A1A',
      border: '#2E2E2E',
      primary: '#D6D6D6',
      onPrimary: '#111111',
    },
    brandGradient: ['#4A4A4A', '#2B2B2B'],
    heroGradient: ['#262626', '#383838', '#505050'],
    onHeroButton: '#111111',
    heroShadow: 'rgba(0, 0, 0, 0.22)',
    buttonShadow: 'rgba(0, 0, 0, 0.10)',
    barShadow: 'rgba(0, 0, 0, 0.14)',
  },
} as const satisfies Record<string, AppTheme>;

export type ThemeName = keyof typeof AppThemes;
export const DEFAULT_THEME: ThemeName = 'indigo';

/** Names of the colors that have a light and a dark value. */
export type ThemeColor = keyof SchemeColors;

export function getThemeColors(name: ThemeName, scheme: 'light' | 'dark') {
  const { light, dark, ...shared } = AppThemes[name];
  return { ...shared, ...(scheme === 'dark' ? dark : light) };
}

/** Content drawn on top of a gradient or a book cover. */
export const OnColor = {
  text: '#FFFFFF',
  textMuted: 'rgba(255, 255, 255, 0.8)',
  textSubtle: 'rgba(255, 255, 255, 0.75)',
  button: '#FFFFFF',
  progressFill: '#FFFFFF',
  progressTrack: 'rgba(255, 255, 255, 0.22)',
  iconBackground: 'rgba(255, 255, 255, 0.16)',
  decoration: 'rgba(255, 255, 255, 0.10)',
};

export const StatusColors = {
  error: '#D93025',
  reading: '#F59E0B',
  finished: '#10B981',
};

export const Overlays = {
  none: 'transparent',
  backdrop: 'rgba(0, 0, 0, 0.12)',
  panelShadow: 'rgba(15, 12, 41, 0.2)',
};

/**
 * Page colors inside the reader, picked from the reading menu. Independent of the app
 * theme and of light/dark mode. PDF pages are recolored to match.
 */
export const ReadingThemes = {
  light: { label: 'White', background: '#FFFFFF', text: '#1C1C1E' },
  sepia: { label: 'Sepia', background: '#F8F1E3', text: '#4F321C' },
  paper: { label: 'Paper', background: '#EDEDEA', text: '#1A1A1A' },
  dark: { label: 'Black', background: '#121212', text: '#C9C9C9' },
} as const;

export type ReadingTheme = keyof typeof ReadingThemes;
export const DEFAULT_READING_THEME: ReadingTheme = 'sepia';

/** Shading of the page-turn animation. */
export const PageTurnColors = {
  castShadow: ['rgba(0, 0, 0, 0.28)', 'rgba(0, 0, 0, 0)'],
  curl: ['rgba(0, 0, 0, 0.20)', 'rgba(255, 255, 255, 0.25)', 'rgba(0, 0, 0, 0.04)'],
  edgeShadow: 'rgba(0, 0, 0, 0.25)',
} as const;

/** Generated covers for books that have no cover image. */
export const BookCoverColors = {
  palettes: [
    ['#6366F1', '#312E81'],
    ['#F472B6', '#9D174D'],
    ['#34D399', '#065F46'],
    ['#FBBF24', '#B45309'],
    ['#38BDF8', '#075985'],
    ['#A78BFA', '#5B21B6'],
    ['#FB7185', '#9F1239'],
  ],
  monochromePalettes: [
    ['#5C5C5C', '#1F1F1F'],
    ['#737373', '#303030'],
    ['#4A4A4A', '#141414'],
    ['#666666', '#282828'],
  ],
  shadow: 'rgba(15, 12, 41, 0.28)',
  spine: 'rgba(0, 0, 0, 0.18)',
  spineHighlight: 'rgba(255, 255, 255, 0.25)',
} as const;

/** Text selection and highlighter colors in the reader. Translucent, so the page shows through. */
export const SelectionColors = {
  fill: 'rgba(59, 130, 246, 0.28)',
  handle: '#2563EB',
  noteLine: 'rgba(120, 113, 108, 0.75)',
  /** Practically invisible. Android only sends touches to views that have a background. */
  touchTarget: 'rgba(0, 0, 0, 0.004)',
};

export const HighlightColors = {
  yellow: 'rgba(250, 204, 21, 0.42)',
  green: 'rgba(74, 222, 128, 0.38)',
  blue: 'rgba(56, 189, 248, 0.36)',
  pink: 'rgba(244, 114, 182, 0.38)',
} as const;

export type HighlightColor = keyof typeof HighlightColors;
