import type { DocumentItem, ReadingState } from '@/types/document';

export type ImportSource = {
  uri: string;
  name: string;
  /** Id to store the document under. A new one is generated when absent. */
  id?: string;
  /** Web only: the browser File behind the picked document. */
  file?: Blob;
};

/**
 * Data access for the user's documents. UI code depends on this interface only,
 * so the backing store can change without touching screens.
 */
export interface DocumentsRepository {
  getAll(): Promise<DocumentItem[]>;
  getById(id: string): Promise<DocumentItem | null>;
  add(source: ImportSource): Promise<DocumentItem>;
  readText(document: DocumentItem): Promise<string>;
  readBytes(document: DocumentItem): Promise<Uint8Array>;
  readBase64(document: DocumentItem): Promise<string>;
  saveReadingState(id: string, state: ReadingState): Promise<void>;
  /** Changes the title shown in the library. The file itself is not touched. */
  rename(id: string, title: string): Promise<void>;
  /** Removes a document from the library, with its stored copy and reading position. */
  remove(id: string): Promise<void>;
}

export class UnsupportedFormatError extends Error {
  constructor(name: string) {
    super(`"${name}" is not supported. Choose a PDF, EPUB, DOCX, DOC, TXT or MD file.`);
  }
}
