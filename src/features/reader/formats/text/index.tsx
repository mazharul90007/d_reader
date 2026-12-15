import { ReaderPlaceholder } from '../../core/reader-placeholder';
import type { ReaderAdapter } from '../../core/types';

function TextReader() {
  return <ReaderPlaceholder label="Text" />;
}

export const textAdapter: ReaderAdapter = { Reader: TextReader };
