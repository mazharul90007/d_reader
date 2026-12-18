import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import {
  documentFile,
  mergeLibrary,
  readLibrarySnapshot,
  type StoredDocument,
} from '@/services/documents/documents-repository';
import { mergeAnnotations, snapshotAnnotations } from '@/services/annotations/annotations-store';
import { getSetting, setSetting } from '@/services/settings/settings-store';
import type { ReadingState } from '@/types/document';

import { BackupError, type ExportTarget, type ImportResult } from './types';

// A backup is one file: MAGIC, the header length as a uint32 (little endian), the header
// as JSON, then the bytes of every book in the order the header lists them. Books are
// copied through in chunks, so a large library never has to fit in memory.
const MAGIC = 'DREADER1';
const CHUNK_SIZE = 1024 * 1024;
const MAX_HEADER_SIZE = 32 * 1024 * 1024;
const MIME_TYPE = 'application/octet-stream';

const SETTING_KEYS = ['theme', 'fontSize', 'readingMode', 'pageColor'];
const FORMATS = ['pdf', 'epub', 'docx', 'doc', 'markdown', 'text'];

type Header = {
  documents: (StoredDocument & { size: number })[];
  reading: Record<string, ReadingState>;
  settings: Record<string, unknown>;
  /** Absent from backups made before highlights existed. */
  annotations?: unknown;
};

export const backupSupported = true;
/** Android's share sheet often has no "save to device" entry, so a folder can be picked too. */
export const canSaveToFolder = Platform.OS === 'android';

const workDir = () => new Directory(Paths.cache, 'backup');

function resetWorkDir() {
  const dir = workDir();
  if (dir.exists) dir.delete();
  dir.create({ intermediates: true });
  return dir;
}

async function copyBytes(from: File, to: { writeBytes(bytes: Uint8Array): Promise<void> }) {
  const handle = from.open(FileMode.ReadOnly);
  try {
    for (;;) {
      const chunk = await handle.readBytes(CHUNK_SIZE);
      if (chunk.length === 0) return;
      await to.writeBytes(chunk);
    }
  } finally {
    handle.close();
  }
}

async function writeBackup(target: File) {
  const snapshot = await readLibrarySnapshot();
  const documents = snapshot.documents
    .filter((book) => documentFile(book.fileName).exists)
    .map((book) => ({ ...book, size: documentFile(book.fileName).size }));

  const settings: Record<string, unknown> = {};
  for (const key of SETTING_KEYS) settings[key] = getSetting(key);

  const header: Header = {
    documents,
    reading: snapshot.reading,
    settings,
    annotations: snapshotAnnotations(),
  };
  const json = new TextEncoder().encode(JSON.stringify(header));
  const prefix = new Uint8Array(MAGIC.length + 4);
  for (let i = 0; i < MAGIC.length; i++) prefix[i] = MAGIC.charCodeAt(i);
  new DataView(prefix.buffer).setUint32(MAGIC.length, json.length, true);

  target.create({ overwrite: true });
  const out = target.open(FileMode.Truncate);
  try {
    await out.writeBytes(prefix);
    await out.writeBytes(json);
    for (const book of documents) await copyBytes(documentFile(book.fileName), out);
  } finally {
    out.close();
  }
}

function isCancel(error: unknown) {
  return error instanceof Error && /cancell?ed/i.test(error.message);
}

/** Writes a backup and hands it to the user. Resolves to false if they backed out. */
export async function exportBackup(target: ExportTarget): Promise<boolean> {
  let folder: Directory | null = null;
  if (target === 'folder') {
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch (error) {
      if (isCancel(error)) return false;
      throw error;
    }
  }

  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  const name = `DReader-backup-${date}.dreader`;
  const file = new File(resetWorkDir(), name);
  await writeBackup(file);

  if (folder) {
    const saved = folder.createFile(name, MIME_TYPE);
    const out = saved.open(FileMode.Truncate);
    try {
      await copyBytes(file, out);
    } catch (error) {
      out.close();
      saved.delete();
      throw error;
    }
    out.close();
    workDir().delete();
  } else {
    // The file stays in the cache: the receiving app may still be reading it.
    await Sharing.shareAsync(file.uri, { mimeType: MIME_TYPE, dialogTitle: 'Export backup' });
  }
  return true;
}

function isBook(value: unknown): value is Header['documents'][number] {
  const book = value as Header['documents'][number] | null;
  return (
    !!book &&
    typeof book.id === 'string' &&
    /^[a-z0-9]+$/i.test(book.id) &&
    typeof book.fileName === 'string' &&
    // Also keeps a crafted backup from writing outside the documents folder.
    book.fileName.startsWith(`${book.id}.`) &&
    /^[a-z0-9]+\.[a-z0-9]+$/i.test(book.fileName) &&
    typeof book.title === 'string' &&
    FORMATS.includes(book.format) &&
    Number.isSafeInteger(book.size) &&
    book.size >= 0
  );
}

async function unpack(source: File, dir: Directory) {
  const handle = source.open(FileMode.ReadOnly);
  try {
    const prefix = await handle.readBytes(MAGIC.length + 4);
    if (prefix.length < MAGIC.length + 4 || String.fromCharCode(...prefix.slice(0, MAGIC.length)) !== MAGIC) {
      throw new BackupError('This file is not a DReader backup.');
    }
    const length = new DataView(prefix.buffer, prefix.byteOffset).getUint32(MAGIC.length, true);
    const total = handle.size ?? 0;
    if (length > MAX_HEADER_SIZE || length > total) throw new BackupError('This backup is damaged.');

    let header: Header;
    try {
      header = JSON.parse(new TextDecoder().decode(await handle.readBytes(length))) as Header;
    } catch {
      throw new BackupError('This backup is damaged.');
    }
    if (!Array.isArray(header.documents) || !header.documents.every(isBook)) {
      throw new BackupError('This backup is damaged.');
    }
    const expected = header.documents.reduce((sum, book) => sum + book.size, prefix.length + length);
    if (expected !== total) throw new BackupError('This backup is incomplete or damaged.');

    const staged = new Map<string, File>();
    for (const book of header.documents) {
      const file = new File(dir, book.fileName);
      file.create({ overwrite: true });
      const out = file.open(FileMode.Truncate);
      try {
        for (let left = book.size; left > 0; ) {
          const chunk = await handle.readBytes(Math.min(CHUNK_SIZE, left));
          if (chunk.length === 0) throw new BackupError('This backup is incomplete or damaged.');
          await out.writeBytes(chunk);
          left -= chunk.length;
        }
      } finally {
        out.close();
      }
      staged.set(book.fileName, file);
    }
    return { header, staged };
  } finally {
    handle.close();
  }
}

/** Lets the user pick a backup and merges it in. Resolves to null if they backed out. */
export async function importBackup(): Promise<ImportResult | null> {
  const result = await DocumentPicker.getDocumentAsync({
    base64: false,
    copyToCacheDirectory: Platform.OS !== 'android',
  });
  if (result.canceled) return null;

  const dir = resetWorkDir();
  try {
    // A local copy first: content:// sources are not reliably seekable or sized.
    const source = new File(dir, 'incoming.dreader');
    await new File(result.assets[0].uri).copy(source);
    const { header, staged } = await unpack(source, dir);

    const books = header.documents.map(({ size: _size, ...book }) => ({
      ...book,
      progress: typeof book.progress === 'number' ? book.progress : 0,
    }));
    const added = await mergeLibrary(books, header.reading ?? {}, staged);

    mergeAnnotations(header.annotations);

    // Each hook validates its own value, so an unknown one falls back to the default.
    for (const key of SETTING_KEYS) {
      const value = header.settings?.[key];
      if (value !== undefined) setSetting(key, value);
    }
    return { added, total: books.length };
  } finally {
    if (dir.exists) dir.delete();
  }
}
