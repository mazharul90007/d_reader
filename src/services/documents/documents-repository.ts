import type { DocumentItem } from '@/types/document';

/**
 * Data access for the user's documents. UI code depends on this interface only,
 * so the backing store can change (SQLite, file system, ...) without touching screens.
 */
export interface DocumentsRepository {
  getAll(): Promise<DocumentItem[]>;
  getById(id: string): Promise<DocumentItem | null>;
}

// Placeholder data until file import and persistence are implemented.
const samples: DocumentItem[] = [
  { id: 'sample-pdf', title: 'Sample PDF', format: 'pdf', uri: '', progress: 0.42 },
  { id: 'sample-epub', title: 'Sample EPUB', format: 'epub', uri: '', progress: 0.15 },
  { id: 'sample-docx', title: 'Sample Word', format: 'docx', uri: '', progress: 0 },
  { id: 'sample-text', title: 'Sample Text', format: 'text', uri: '', progress: 1 },
];

export const documentsRepository: DocumentsRepository = {
  async getAll() {
    return samples;
  },
  async getById(id) {
    return samples.find((document) => document.id === id) ?? null;
  },
};
