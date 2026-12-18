import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

import type { ReaderAdapter, ReaderProps } from '../../core/types';
import { PaginatedReader } from '../../paginated/paginated-reader';
import type { Book } from '../../paginated/types';

async function loadBook(document: DocumentItem): Promise<Book> {
  const text = (await documentsRepository.readText(document)).replace(/\r\n?/g, '\n');
  return { chapters: [[{ kind: 'text', runs: [{ text }] }]] };
}

function TextReader({ document }: ReaderProps) {
  return <PaginatedReader document={document} loadBook={loadBook} />;
}

export const textAdapter: ReaderAdapter = { Reader: TextReader, fullScreen: true };
