import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

import type { ReaderAdapter, ReaderProps } from '../../core/types';
import { PaginatedReader } from '../../paginated/paginated-reader';
import { parseMarkdown } from './parse-markdown';

async function loadBook(document: DocumentItem) {
  return parseMarkdown(await documentsRepository.readText(document));
}

function MarkdownReader({ document }: ReaderProps) {
  return <PaginatedReader document={document} loadBook={loadBook} />;
}

export const markdownAdapter: ReaderAdapter = { Reader: MarkdownReader, fullScreen: true };
