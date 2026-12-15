import { ReaderPlaceholder } from '../../core/reader-placeholder';
import type { ReaderAdapter } from '../../core/types';

function EpubReader() {
  return <ReaderPlaceholder label="EPUB" />;
}

export const epubAdapter: ReaderAdapter = { Reader: EpubReader };
