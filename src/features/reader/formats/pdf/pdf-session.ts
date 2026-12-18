import { useSyncExternalStore } from 'react';

import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

/** How to recolor rendered pages. */
export type PdfTint = {
  background: string;
  text: string;
  /** Turns dark ink on light paper into light ink on dark paper. */
  invert: boolean;
  /** The color of untouched paper, used to invert. */
  white: string;
};

/**
 * The words on a page. Each is [text, left, top, width, height, line], with the box as
 * fractions of the page. `aspect` is the page's height divided by its width.
 */
export type PdfPageText = {
  aspect: number;
  words: [string, number, number, number, number, number][];
};

/** What the open reader needs from the renderer, and where the results go. */
export type PdfSession = {
  id: number;
  document: DocumentItem;
  wanted: number[];
  width: number;
  /** Null shows pages in their own colors. */
  tint: PdfTint | null;
  /** A page to draw once more at higher resolution, because it is zoomed in. */
  detail: number | null;
  onDetail: (index: number, image: string) => void;
  onLoaded: (pageCount: number) => void;
  onError: (message: string) => void;
  onPage: (index: number, image: string | null, text: PdfPageText | null) => void;
};

let session: PdfSession | null = null;
let nextId = 1;
let file: { id: number; data: Promise<string> } | null = null;
const listeners = new Set<() => void>();

function publish(next: PdfSession | null) {
  session = next;
  listeners.forEach((listener) => listener());
}

export function openPdfSession(options: Omit<PdfSession, 'id' | 'wanted' | 'detail'>) {
  const id = nextId++;
  publish({ ...options, id, wanted: [], detail: null });
  return {
    setDetail(detail: number | null) {
      if (session?.id === id && session.detail !== detail) publish({ ...session, detail });
    },
    setTint(tint: PdfTint | null) {
      if (session?.id === id && session.tint !== tint) publish({ ...session, tint });
    },
    setWanted(wanted: number[]) {
      if (session?.id === id) publish({ ...session, wanted });
    },
    close() {
      if (file?.id === id) file = null;
      if (session?.id === id) publish(null);
    },
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSession = () => session;

export function usePdfSession() {
  return useSyncExternalStore(subscribe, getSession, getSession);
}

// The functions below are called by the renderer. Each carries the id of the session it
// is working for, so late answers for a book that has since been closed are dropped.

/** Characters of base64 sent per call. A multiple of 4, so each part decodes on its own. */
const CHUNK_SIZE = 512 * 1024;

export async function getChunk(id: number, index: number) {
  if (session?.id !== id) return null;
  if (file?.id !== id) file = { id, data: documentsRepository.readBase64(session.document) };
  const data = await file.data;
  const start = index * CHUNK_SIZE;
  return start < data.length ? data.slice(start, start + CHUNK_SIZE) : null;
}

export async function reportLoaded(id: number, pageCount: number) {
  if (session?.id !== id) return;
  // The file is in the renderer now. No reason to keep a second copy here.
  file = null;
  session.onLoaded(pageCount);
}

export async function reportError(id: number, message: string) {
  if (session?.id === id) session.onError(message);
}

export async function reportPage(
  id: number,
  index: number,
  image: string | null,
  text: PdfPageText | null,
) {
  if (session?.id === id) session.onPage(index, image, text);
}

export async function reportDetail(id: number, index: number, image: string) {
  if (session?.id === id && session.detail === index) session.onDetail(index, image);
}
