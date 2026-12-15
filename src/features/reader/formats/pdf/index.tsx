import { ReaderPlaceholder } from '../../core/reader-placeholder';
import type { ReaderAdapter } from '../../core/types';

function PdfReader() {
  return <ReaderPlaceholder label="PDF" />;
}

export const pdfAdapter: ReaderAdapter = { Reader: PdfReader };
