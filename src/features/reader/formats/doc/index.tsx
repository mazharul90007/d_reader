import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

import type { ReaderAdapter, ReaderProps } from '../../core/types';
import { PaginatedReader } from '../../paginated/paginated-reader';
import { parseDoc } from './parse-doc';

async function loadBook(document: DocumentItem) {
  return parseDoc(await documentsRepository.readBytes(document));
}

function DocReader({ document }: ReaderProps) {
  return <PaginatedReader document={document} loadBook={loadBook} />;
}

export const docAdapter: ReaderAdapter = { Reader: DocReader, fullScreen: true };
