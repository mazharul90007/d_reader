import { detectFormat } from '@/features/reader/core/detect-format';
import type { DocumentItem } from '@/types/document';

import { type DocumentsRepository, UnsupportedFormatError } from './types';
import { randomId } from './utils';

// expo-file-system has no web support. On web the library lives in memory for the session.
const documents = new Map<string, { item: DocumentItem; file: Blob }>();

export const documentsRepository: DocumentsRepository = {
  async getAll() {
    return [...documents.values()].map(({ item }) => item).reverse();
  },

  async getById(id) {
    return documents.get(id)?.item ?? null;
  },

  async add({ uri, name, file }) {
    const format = detectFormat(name);
    if (!format || !file) throw new UnsupportedFormatError(name);

    const item: DocumentItem = {
      id: randomId(),
      title: name.replace(/\.[^.]+$/, ''),
      format,
      uri,
      progress: 0,
    };
    documents.set(item.id, { item, file });
    return item;
  },

  async saveReadingState(id, state) {
    const entry = documents.get(id);
    if (entry) entry.item = { ...entry.item, ...state, readAt: Date.now() };
  },

  async rename(id, title) {
    const entry = documents.get(id);
    if (entry) entry.item = { ...entry.item, title };
  },

  async remove(id) {
    documents.delete(id);
  },

  async readText(document) {
    const entry = documents.get(document.id);
    if (!entry) throw new Error('Document is no longer available.');
    return entry.file.text();
  },

  async readBase64(document) {
    const entry = documents.get(document.id);
    if (!entry) throw new Error('Document is no longer available.');
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(entry.file);
    });
    return dataUrl.slice(dataUrl.indexOf(',') + 1);
  },

  async readBytes(document) {
    const entry = documents.get(document.id);
    if (!entry) throw new Error('Document is no longer available.');
    return new Uint8Array(await entry.file.arrayBuffer());
  },
};
