import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

import type { ReaderAdapter, ReaderProps } from '../../core/types';
import { PaginatedReader } from '../../paginated/paginated-reader';
import { parseDocx } from './parse-docx';

async function loadBook(document: DocumentItem) {
  return parseDocx(await documentsRepository.readBytes(document));
}

function DocxReader({ document }: ReaderProps) {
  return <PaginatedReader document={document} loadBook={loadBook} />;
}

export const docxAdapter: ReaderAdapter = { Reader: DocxReader, fullScreen: true };
