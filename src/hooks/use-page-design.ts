import type { ImageSourcePropType } from 'react-native';
import { useSyncExternalStore } from 'react';

import { getSetting, setSetting, subscribeToSettings } from '@/services/settings/settings-store';

/** Pictures that are used as the whole page, in place of a page color. */
export const PageDesigns = {
  vintage: {
    label: 'Vintage',
    image: require('@/../assets/images/vintage-paper.jpg') as ImageSourcePropType,
    /** Shown while the picture loads. */
    background: '#F4E3C3',
    text: '#3A2814',
  },
  parchment: {
    label: 'Parchment',
    image: require('@/../assets/images/paper.jpg') as ImageSourcePropType,
    background: '#EBCB92',
    text: '#3A2814',
  },
  card: {
    label: 'Card paper',
    image: require('@/../assets/images/paper2.jpg') as ImageSourcePropType,
    background: '#D8D8C6',
    text: '#26261F',
  },
} as const;

export type PageDesign = keyof typeof PageDesigns;

function getPageDesign(): PageDesign | null {
  const saved = getSetting('pageDesign');
  return typeof saved === 'string' && Object.hasOwn(PageDesigns, saved)
    ? (saved as PageDesign)
    : null;
}

function setPageDesign(name: PageDesign | null) {
  setSetting('pageDesign', name);
}

/** The picture the pages are drawn on, or null for a plain page color. Remembered. */
export function usePageDesign() {
  const name = useSyncExternalStore(subscribeToSettings, getPageDesign, () => null);
  return [name, setPageDesign] as const;
}
