import type { DocumentFormat } from '@/types/document';

import { docxAdapter } from '../formats/docx';
import { epubAdapter } from '../formats/epub';
import { pdfAdapter } from '../formats/pdf';
import { textAdapter } from '../formats/text';
import type { ReaderAdapter } from './types';

/** To support a new format: add it to DocumentFormat, create an adapter, register it here. */
export const readerRegistry: Record<DocumentFormat, ReaderAdapter> = {
  pdf: pdfAdapter,
  epub: epubAdapter,
  docx: docxAdapter,
  text: textAdapter,
};
