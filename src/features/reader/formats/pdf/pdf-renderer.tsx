'use dom';

import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
// @ts-expect-error The worker build ships without type declarations.
import * as pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { useEffect, useRef, useState } from 'react';

import type { PdfPageText, PdfTint } from './pdf-session';

// With the worker module registered here, pdf.js runs it on this thread instead of
// trying to fetch a separate worker script, which a bundled webview cannot serve.
(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = pdfjsWorker;

type Props = {
  dom?: import('expo/dom').DOMProps;
  /** Identifies the open book. Null when no PDF is being read. */
  session: number | null;
  /** Resolves with part `index` of the file as base64, or null past the end. */
  getChunk: (session: number, index: number) => Promise<string | null>;
  /** Pages (zero-based) that should currently have an image, most urgent first. */
  wanted: number[];
  /** Width to rasterize pages at, in physical pixels. */
  width: number;
  /** How to recolor pages, or null to keep their own colors. */
  tint: PdfTint | null;
  /** A page to draw once more at higher resolution, or null. */
  detail: number | null;
  onDetail: (session: number, index: number, image: string) => Promise<void>;
  onLoaded: (session: number, pageCount: number) => Promise<void>;
  onError: (session: number, message: string) => Promise<void>;
  /** `image` is a data uri, or null if this page could not be drawn. */
  onPage: (
    session: number,
    index: number,
    image: string | null,
    text: PdfPageText | null,
  ) => Promise<void>;
};

async function readFile(getChunk: Props['getChunk'], session: number) {
  const parts: string[] = [];
  for (let index = 0; ; index++) {
    const part = await getChunk(session, index);
    if (part === null) break;
    parts.push(atob(part));
  }
  const bytes = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) bytes[offset++] = part.charCodeAt(i);
  }
  return bytes;
}

/** How much sharper a zoomed page is drawn, and the limit that keeps it within canvas memory. */
const DETAIL_FACTOR = 2.5;
const MAX_DETAIL_WIDTH = 3000;

function describe(error: unknown) {
  const name = (error as { name?: string } | null)?.name;
  if (name === 'PasswordException') return 'This PDF is password-protected and cannot be opened.';
  if (name === 'InvalidPDFException') return 'This file is not a valid PDF.';
  return 'Could not open this PDF.';
}

function applyTint(context: CanvasRenderingContext2D, tint: PdfTint) {
  const { width, height } = context.canvas;
  const blend = (operation: GlobalCompositeOperation, color: string) => {
    context.globalCompositeOperation = operation;
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
  };
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  if (tint.invert) {
    blend('difference', tint.white);
    // White ink becomes the text color, and black paper becomes the background color.
    blend('multiply', tint.text);
    blend('lighten', tint.background);
  } else {
    blend('multiply', tint.background);
  }
  context.restore();
}

/** Finds the words on a page and where they are, so they can be selected over the image. */
async function extractText(pdf: pdfjs.PDFDocumentProxy, index: number): Promise<PdfPageText | null> {
  try {
    const page = await pdf.getPage(index + 1);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const context = document.createElement('canvas').getContext('2d');
    if (context) context.font = '16px sans-serif';
    const measure = (text: string) => context?.measureText(text).width ?? text.length;
    const round = (value: number) => Math.round(value * 10000) / 10000;

    const words: PdfPageText['words'] = [];
    let line = 0;
    let baseline: number | null = null;
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const matrix = pdfjs.Util.transform(viewport.transform, item.transform);
      const size = Math.hypot(matrix[2], matrix[3]);
      if (baseline !== null && Math.abs(matrix[5] - baseline) > size * 0.5) line++;
      baseline = matrix[5];

      // pdf.js gives the width of the whole run. Words get their share of it.
      const total = measure(item.str) || 1;
      for (const match of item.str.matchAll(/\S+/g)) {
        const from = (measure(item.str.slice(0, match.index)) / total) * item.width;
        const to = (measure(item.str.slice(0, match.index + match[0].length)) / total) * item.width;
        words.push([
          match[0],
          round((matrix[4] + from) / viewport.width),
          round((matrix[5] - size * 0.85) / viewport.height),
          round((to - from) / viewport.width),
          round((size * 1.1) / viewport.height),
          line,
        ]);
      }
    }
    return { aspect: viewport.height / viewport.width, words };
  } catch (error) {
    // The page can still be read, only not selected from.
    console.warn(error);
    return null;
  }
}

async function rasterize(
  pdf: pdfjs.PDFDocumentProxy,
  index: number,
  width: number,
  tint: PdfTint | null,
) {
  const page = await pdf.getPage(index + 1);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: width / base.width });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const canvasContext = canvas.getContext('2d');
  if (!canvasContext) throw new Error('Canvas is not available.');
  try {
    // The "print" intent does not wait for animation frames, which a hidden webview may never get.
    await page.render({ canvasContext, viewport, intent: 'print' }).promise;
    if (tint) applyTint(canvasContext, tint);
    return canvas.toDataURL('image/jpeg', 0.88);
  } finally {
    page.cleanup();
    // Releases the bitmap now. Webviews have a low ceiling on total canvas memory.
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Renders nothing. It exists to run pdf.js, which needs a browser environment,
 * and hands the pages back to native as images.
 */
export default function PdfRenderer(props: Props) {
  const { session, wanted, detail } = props;
  // A string, because the tint arrives as a new object with every update from native.
  const tintKey = JSON.stringify(props.tint);
  const latest = useRef(props);
  const [open, setOpen] = useState<{ session: number; pdf: pdfjs.PDFDocumentProxy } | null>(null);

  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    if (session === null) return;
    let cancelled = false;
    let task: pdfjs.PDFDocumentLoadingTask | null = null;
    (async () => {
      try {
        const data = await readFile(latest.current.getChunk, session);
        if (cancelled) return;
        task = pdfjs.getDocument({ data, isEvalSupported: false });
        const pdf = await task.promise;
        if (cancelled) return;
        setOpen({ session, pdf });
        await latest.current.onLoaded(session, pdf.numPages);
      } catch (error) {
        if (cancelled) return;
        console.warn(error);
        await latest.current.onError(session, describe(error));
      }
    })();
    return () => {
      cancelled = true;
      task?.destroy();
      setOpen(null);
    };
  }, [session]);

  const work = useRef<{
    session: number;
    tintKey: string;
    delivered: Set<number>;
    busy: boolean;
  } | null>(null);

  useEffect(() => {
    if (!open || open.session !== session) return;
    // A new tint means every page has to be drawn again.
    if (work.current?.session !== session || work.current.tintKey !== tintKey) {
      work.current = { session, tintKey, delivered: new Set(), busy: false };
    }
    const state = work.current;
    // Native drops images that are no longer wanted, so those must be drawn again next time.
    for (const index of state.delivered) {
      if (!wanted.includes(index)) state.delivered.delete(index);
    }
    if (state.busy) return;
    state.busy = true;
    (async () => {
      // Re-read on every iteration, so a page turn during rendering reorders the work.
      while (latest.current.session === open.session && work.current === state) {
        const index = latest.current.wanted.find((page) => !state.delivered.has(page));
        if (index === undefined) break;
        state.delivered.add(index);
        let image: string | null = null;
        const text = await extractText(open.pdf, index);
        try {
          image = await rasterize(open.pdf, index, latest.current.width, latest.current.tint);
        } catch (error) {
          if (latest.current.session !== open.session) break;
          console.warn(error);
        }
        // The color changed while this page was drawing. The new run will draw it.
        if (work.current !== state) break;
        await latest.current.onPage(open.session, index, image, text);
      }
      state.busy = false;
    })();
  }, [open, session, wanted, tintKey]);

  useEffect(() => {
    if (!open || open.session !== session || detail === null) return;
    let cancelled = false;
    const width = Math.min(Math.round(latest.current.width * DETAIL_FACTOR), MAX_DETAIL_WIDTH);
    rasterize(open.pdf, detail, width, latest.current.tint)
      .then((image) => {
        if (!cancelled) return latest.current.onDetail(open.session, detail, image);
      })
      // The normal image stays on screen, only less sharp.
      .catch((error: unknown) => console.warn(error));
    return () => {
      cancelled = true;
    };
  }, [open, session, detail, tintKey]);

  return null;
}
