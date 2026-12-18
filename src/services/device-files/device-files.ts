import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { detectFormat } from '@/features/reader/core/detect-format';
import { documentsRepository, openPreview } from '@/services/documents/documents-repository';
import { UnsupportedFormatError } from '@/services/documents/types';

import { copyToCache, findAllFiles, getFileAccess, renameFile } from './file-access';
import type { DeviceFile } from './types';

function hash(text: string) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x5bd1e995);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

function toDeviceFile(uri: string, name: string, size: number): DeviceFile | null {
  const format = detectFormat(name);
  if (!format || name.startsWith('.')) return null;
  return {
    id: `f${hash(`${uri}|${size}`)}`,
    name,
    title: name.replace(/\.[^.]+$/, ''),
    format,
    uri,
    size,
    libraryId: null,
  };
}

/** Every supported file the app can see, sorted by title. */
export async function listDeviceFiles(): Promise<DeviceFile[]> {
  if (getFileAccess() !== 'granted') return [];

  const files = (await findAllFiles(['pdf', 'epub', 'docx', 'doc', 'txt', 'md', 'markdown'])).flatMap(
    ({ uri, name, size }) => toDeviceFile(uri, name, size) ?? [],
  );

  const library = (await documentsRepository.getAll()).map((book) => ({
    ...book,
    size: new File(book.uri).size,
  }));
  return files
    .map((file) => ({
      ...file,
      libraryId:
        library.find(
          (book) =>
            book.id === file.id ||
            (book.title === file.title && book.format === file.format && book.size === file.size),
        )?.id ?? null,
    }))
    .sort((x, y) => x.title.localeCompare(y.title));
}

export async function addToLibrary(file: DeviceFile) {
  await documentsRepository.add({ id: file.id, uri: file.uri, name: file.name });
}

/** Prepares the file for the reader and resolves to the id to open it with. */
export async function prepareToRead(file: DeviceFile): Promise<string> {
  if (file.libraryId) return file.libraryId;
  await openPreview({ id: file.id, uri: file.uri, name: file.name });
  return file.id;
}

/**
 * Prepares a file that another app asked DReader to open, and resolves to the id to open
 * it with. A book that is already in the library opens from there.
 */
export async function prepareIncoming(uri: string): Promise<string> {
  const copy = await copyToCache(uri);
  if (!detectFormat(copy.name)) {
    throw new UnsupportedFormatError(copy.name);
  }

  const title = copy.name.replace(/\.[^.]+$/, '');
  const format = detectFormat(copy.name);
  const existing = (await documentsRepository.getAll()).find(
    (book) => book.title === title && book.format === format && new File(book.uri).size === copy.size,
  );
  if (existing) return existing.id;

  // From name and size: the uri is different every time the same file is handed over,
  // and the id is what the reading position is saved under.
  const id = `f${hash(`${copy.name}|${copy.size}`)}`;
  await openPreview({ id, uri: copy.uri, name: copy.name });
  return id;
}

const MIME_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  epub: 'application/epub+zip',
  txt: 'text/plain',
  md: 'text/markdown',
  markdown: 'text/markdown',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
};

/** Opens the system share sheet for a copy of the file, named `name`. */
export async function shareFile(source: { uri: string; name: string; title: string }) {
  const dir = new Directory(Paths.cache, 'share');
  if (dir.exists) dir.delete();
  dir.create({ intermediates: true });
  const copy = new File(dir, source.name);
  await new File(source.uri).copy(copy);
  const extension = source.name.split('.').pop()?.toLowerCase() ?? '';
  await Sharing.shareAsync(copy.uri, {
    mimeType: MIME_TYPES[extension] ?? 'application/octet-stream',
    dialogTitle: source.title,
  });
}

/**
 * Renames the file on the device. The extension stays. A book in the library takes the new
 * title too, so it still matches the file.
 */
export async function renameDeviceFile(file: DeviceFile, title: string) {
  const extension = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')) : '';
  await renameFile(file.uri, `${title.trim()}${extension}`);
  if (file.libraryId) await documentsRepository.rename(file.libraryId, title.trim());
}
