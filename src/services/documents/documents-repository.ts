import { randomId } from '@/services/documents/utils';
import { detectFormat } from '@/features/reader/core/detect-format';
import type { DocumentItem, ReadingState } from '@/types/document';
import { Directory, File, Paths } from 'expo-file-system';

import { type DocumentsRepository, UnsupportedFormatError } from './types';

// Only the file name is persisted: the absolute path of the app container can change
// between app updates on iOS, so the uri is resolved on every read.
type StoredDocument = Omit<DocumentItem, 'uri'> & { fileName: string };

const filesDir = () => new Directory(Paths.document, 'documents');
const indexFile = () => new File(Paths.document, 'library.json');

// Kept apart from the library index: this file is rewritten on every page turn, and
// a write that gets interrupted must not be able to take the list of books with it.
const readingFile = () => new File(Paths.document, 'reading.json');

async function readReadingStates(): Promise<Record<string, ReadingState>> {
  const file = readingFile();
  if (!file.exists) return {};
  try {
    return (JSON.parse(await file.text()) as Record<string, ReadingState> | null) ?? {};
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

export const documentsRepository: DocumentsRepository = {
  async getAll() {
    await queue;
    const states = await readReadingStates();
    return (await readIndex()).map((stored) => ({ ...toItem(stored), ...states[stored.id] }));
  },

  async getById(id) {
    const stored = (await readIndex()).find((document) => document.id === id);
    if (!stored) return null;
    await queue;
    return { ...toItem(stored), ...(await readReadingStates())[id] };
  },

  async add(source) {
    const format = detectFormat(source.name);
    if (!format) throw new UnsupportedFormatError(source.name);

    const id = randomId();
    const extension = source.name.split('.').pop()!.toLowerCase();
    const stored: StoredDocument = {
      id,
      format,
      title: source.name.replace(/\.[^.]+$/, ''),
      fileName: `${id}.${extension}`,
      progress: 0,
    };

    filesDir().create({ idempotent: true, intermediates: true });
    const target = new File(filesDir(), stored.fileName);
    await new File(source.uri).copy(target);

    const update = queue.then(async () => {
      const documents = await readIndex();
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
