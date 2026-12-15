import { ReaderPlaceholder } from '../../core/reader-placeholder';
import type { ReaderAdapter } from '../../core/types';

function DocxReader() {
  return <ReaderPlaceholder label="Word" />;
}

export const docxAdapter: ReaderAdapter = { Reader: DocxReader };
