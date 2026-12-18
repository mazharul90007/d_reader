import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

import type { ReaderAdapter, ReaderProps } from '../../core/types';
import { PaginatedReader } from '../../paginated/paginated-reader';
import { parseEpub } from './parse-epub';

async function loadBook(document: DocumentItem) {
  return parseEpub(await documentsRepository.readBytes(document));
}

function EpubReader({ document }: ReaderProps) {
  return <PaginatedReader document={document} loadBook={loadBook} />;
}

export const epubAdapter: ReaderAdapter = { Reader: EpubReader, fullScreen: true };
