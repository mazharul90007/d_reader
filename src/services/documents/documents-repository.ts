import { removeDocumentAnnotations } from '@/services/annotations/annotations-store';
import { randomId } from '@/services/documents/utils';
import { detectFormat } from '@/features/reader/core/detect-format';
import type { DocumentItem, ReadingState } from '@/types/document';
import { Directory, File, Paths } from 'expo-file-system';

import { type DocumentsRepository, type ImportSource, UnsupportedFormatError } from './types';

// Only the file name is persisted: the absolute path of the app container can change
// between app updates on iOS, so the uri is resolved on every read.
type SavedReadingState = ReadingState & { readAt?: number };

export type StoredDocument = Omit<DocumentItem, 'uri'> & { fileName: string };

const filesDir = () => new Directory(Paths.document, 'documents');
// The one file that is open for reading without having been added to the library.
const previewDir = () => new Directory(Paths.cache, 'preview');
const previewFile = () => new File(previewDir(), 'preview.json');

function describe(source: ImportSource): StoredDocument {
  const format = detectFormat(source.name);
  if (!format) throw new UnsupportedFormatError(source.name);

  const id = source.id ?? randomId();
  const extension = source.name.split('.').pop()!.toLowerCase();
  return {
    id,
    format,
    title: source.name.replace(/\.[^.]+$/, ''),
    fileName: `${id}.${extension}`,
    progress: 0,
  };
}

async function getPreview(id: string): Promise<DocumentItem | null> {
  const file = previewFile();
  if (!file.exists) return null;
  const { fileName, ...rest } = JSON.parse(await file.text()) as StoredDocument;
  if (rest.id !== id) return null;
  return { ...rest, preview: true, uri: new File(previewDir(), fileName).uri };
}

/**
 * Makes a file readable by the reader without adding it to the library. Only the latest
 * preview is kept. Its reading position is saved under `source.id`, so it carries over if
 * the file is added to the library later.
 */
export async function openPreview(source: ImportSource & { id: string }) {
  const stored = describe(source);
  const dir = previewDir();
  if (dir.exists) dir.delete();
  dir.create({ intermediates: true });
  await new File(source.uri).copy(new File(dir, stored.fileName));
  await previewFile().write(JSON.stringify(stored));
}
const indexFile = () => new File(Paths.document, 'library.json');

// Kept apart from the library index: this file is rewritten on every page turn, and
// a write that gets interrupted must not be able to take the list of books with it.
const readingFile = () => new File(Paths.document, 'reading.json');

async function readReadingStates(): Promise<Record<string, SavedReadingState>> {
  const file = readingFile();
  if (!file.exists) return {};
  try {
    return (JSON.parse(await file.text()) as Record<string, SavedReadingState> | null) ?? {};
  } catch {
    return {};
  }
}

async function readIndex(): Promise<StoredDocument[]> {
  const file = indexFile();
  if (!file.exists) return [];
  return JSON.parse(await file.text()) as StoredDocument[];
}

function toItem({ fileName, ...rest }: StoredDocument): DocumentItem {
  return { ...rest, uri: new File(filesDir(), fileName).uri };
}

// Serializes writes, so two read-modify-write updates cannot overwrite each other.
let queue: Promise<unknown> = Promise.resolve();

/** The book list and reading positions as they are stored, for writing a backup. */
export async function readLibrarySnapshot() {
  await queue;
  return { documents: await readIndex(), reading: await readReadingStates() };
}

export function documentFile(fileName: string) {
  return new File(filesDir(), fileName);
}

/**
 * Merges the books and reading positions of a backup into the library. Nothing is removed:
 * a book that is already here is kept, and takes the backup's position only if that is newer.
 * `staged` holds the unpacked files, by file name. Resolves to the number of books added.
 */
export function mergeLibrary(
  incoming: StoredDocument[],
  reading: Record<string, SavedReadingState>,
  staged: Map<string, File>,
): Promise<number> {
  const update = queue.then(async () => {
    const documents = await readIndex();
    const states = await readReadingStates();
    const added: StoredDocument[] = [];
    const moved: File[] = [];

    filesDir().create({ idempotent: true, intermediates: true });
    try {
      for (const book of incoming) {
        const file = staged.get(book.fileName);
        if (!file) continue;

        // The same book imported separately on this device has a different id.
        const existing = documents.find(
          (other) =>
            other.id === book.id ||
            (other.title === book.title &&
              other.format === book.format &&
              documentFile(other.fileName).size === file.size),
        );
        const id = existing?.id ?? book.id;
        const state = reading[book.id];
        if (state && (state.readAt ?? 0) > (states[id]?.readAt ?? -1)) states[id] = state;
        if (existing && documentFile(existing.fileName).exists) continue;

        const target = documentFile(existing?.fileName ?? book.fileName);
        await file.copy(target, { overwrite: true });
        moved.push(target);
        if (!existing) added.push(book);
      }
      await indexFile().write(JSON.stringify([...added, ...documents]));
    } catch (error) {
      for (const file of moved) if (file.exists) file.delete();
      throw error;
    }
    await readingFile().write(JSON.stringify(states));
    return added.length;
  });
  queue = update.catch(() => {});
  return update;
}

/** Changes the title of a book in the library. */
function renameDocument(id: string, title: string): Promise<void> {
  const update = queue.then(async () => {
    const documents = await readIndex();
    if (!documents.some((document) => document.id === id)) return;
    await indexFile().write(
      JSON.stringify(documents.map((document) => (document.id === id ? { ...document, title } : document))),
    );
  });
  queue = update.catch(() => {});
  return update;
}

export const documentsRepository: DocumentsRepository = {
  async getAll() {
    await queue;
    const states = await readReadingStates();
    return (await readIndex()).map((stored) => ({ ...toItem(stored), ...states[stored.id] }));
  },

  async getById(id) {
    const stored = (await readIndex()).find((document) => document.id === id);
    await queue;
    const item = stored ? toItem(stored) : await getPreview(id);
    if (!item) return null;
    return { ...item, ...(await readReadingStates())[id] };
  },

  async add(source) {
    const stored = describe(source);

    filesDir().create({ idempotent: true, intermediates: true });
    const target = new File(filesDir(), stored.fileName);
    await new File(source.uri).copy(target);

    const update = queue.then(async () => {
      const documents = await readIndex();
      if (documents.some((document) => document.id === stored.id)) return;
      await indexFile().write(JSON.stringify([stored, ...documents]));
    });
    queue = update.catch(() => {});
    try {
      await update;
    } catch (error) {
      target.delete();
      throw error;
    }

    return toItem(stored);
  },

  saveReadingState(id, state) {
    const update = queue.then(async () => {
      const states = await readReadingStates();
      await readingFile().write(JSON.stringify({ ...states, [id]: { ...state, readAt: Date.now() } }));
    });
    queue = update.catch(() => {});
    return update;
  },

  rename: renameDocument,

  remove(id) {
    const update = queue.then(async () => {
      const documents = await readIndex();
      const stored = documents.find((document) => document.id === id);
      if (!stored) return;
      // The list first: if anything below fails, a leftover file is harmless, while a
      // listed book without its file is not.
      await indexFile().write(JSON.stringify(documents.filter((document) => document !== stored)));

      try {
        const file = documentFile(stored.fileName);
        if (file.exists) file.delete();
        const covers = new Directory(Paths.document, 'covers');
        if (covers.exists) {
          for (const entry of covers.list()) {
            if (entry instanceof File && entry.name.startsWith(`${id}.`)) entry.delete();
          }
        }
        const states = await readReadingStates();
        delete states[id];
        removeDocumentAnnotations(id);
        await readingFile().write(JSON.stringify(states));
      } catch (error) {
        console.warn(error);
      }
    });
    queue = update.catch(() => {});
    return update;
  },

  readText(document) {
    return new File(document.uri).text();
  },

  readBase64(document) {
    return new File(document.uri).base64();
  },

  readBytes(document) {
    return new File(document.uri).bytes();
  },
};
