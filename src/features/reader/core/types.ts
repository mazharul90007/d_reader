import type { ComponentType } from 'react';

import type { DocumentItem } from '@/types/document';

export type ReaderProps = {
  document: DocumentItem;
};

/** Contract every file format implements. */
export type ReaderAdapter = {
  Reader: ComponentType<ReaderProps>;
};
