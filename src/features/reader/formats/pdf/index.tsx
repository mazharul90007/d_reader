import type { ReaderAdapter } from '../../core/types';
import { PdfReader } from './pdf-reader';

export const pdfAdapter: ReaderAdapter = { Reader: PdfReader, fullScreen: true };
