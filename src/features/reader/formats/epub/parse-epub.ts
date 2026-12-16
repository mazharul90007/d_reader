import { strFromU8, unzipSync, type Unzipped } from 'fflate';
import { Parser } from 'htmlparser2';

import type { Book, BookItem, Run } from '../../paginated/types';

type ManifestEntry = { path: string; type: string };

/** Reads an EPUB 2 or 3 file into chapters of styled text and images. */
export function parseEpub(bytes: Uint8Array): Book {
  let files: Unzipped;
  try {
    files = unzipSync(bytes, {
      // Fonts, audio and video are never displayed, so don't spend memory on them.
      filter: (file) => !/\.(ttf|otf|woff2?|mp3|m4a|mp4|ogg|webm)$/i.test(file.name),
    });
  } catch {
    throw new Error('This file is not a valid EPUB.');
  }

  const read = (path: string) => {
    const file = files[path];
    return file ? strFromU8(file) : null;
  };

  const container = read('META-INF/container.xml');
  const opfPath = container && findElements(container, 'rootfile')[0]?.['full-path'];
  const opf = opfPath ? read(opfPath) : null;
  if (!opfPath || !opf) throw new Error('This file is not a valid EPUB.');

  const manifest = new Map<string, ManifestEntry>();
  const typeByPath = new Map<string, string>();
  for (const item of findElements(opf, 'item')) {
    if (!item.id || !item.href) continue;
    const entry = { path: resolvePath(opfPath, item.href), type: item['media-type'] ?? '' };
    manifest.set(item.id, entry);
    typeByPath.set(entry.path, entry.type);
  }

  const encrypted = new Set(
    findElements(read('META-INF/encryption.xml') ?? '', 'cipherreference').map((reference) =>
      safeDecode(reference.uri ?? ''),
    ),
  );

  const imageLoader = (path: string) => {
    let uri: string | null = null;
    return () => (uri ??= `data:${typeByPath.get(path) || mimeFromPath(path)};base64,${toBase64(files[path])}`);
  };

  const chapters: BookItem[][] = [];
  for (const reference of findElements(opf, 'itemref')) {
    const entry = manifest.get(reference.idref ?? '');
    if (!entry) continue;
    if (encrypted.has(entry.path)) {
      throw new Error('This book is copy-protected (DRM) and cannot be opened.');
    }
    const html = read(entry.path);
    if (html === null) continue;
    const items = parseChapter(html, (src) => {
      const path = resolvePath(entry.path, src);
      return files[path] ? imageLoader(path) : null;
    });
    if (items.length) chapters.push(items);
  }

  if (!chapters.length) throw new Error('This EPUB has no readable content.');
  return { chapters };
}

export type EpubCover = { data: Uint8Array; extension: string };

/**
 * Finds the cover image of an EPUB, or null if it has none. Only the package files and
 * the cover itself are decompressed, so this is much cheaper than parsing the book.
 */
export function extractEpubCover(bytes: Uint8Array): EpubCover | null {
  const readFile = (path: string): Uint8Array | null => {
    try {
      return unzipSync(bytes, { filter: (file) => file.name === path })[path] ?? null;
    } catch {
      return null;
    }
  };
  const readText = (path: string) => {
    const file = readFile(path);
    return file ? strFromU8(file) : null;
  };

  const container = readText('META-INF/container.xml');
  const opfPath = container && findElements(container, 'rootfile')[0]?.['full-path'];
  const opf = opfPath ? readText(opfPath) : null;
  if (!opfPath || !opf) return null;

  const items = findElements(opf, 'item').filter((item) => item.href);
  const isImage = (item: Record<string, string>) => item['media-type']?.startsWith('image/');
  const coverId = findElements(opf, 'meta').find((meta) => meta.name === 'cover')?.content;

  // From the most explicit declaration to the least.
  const declared =
    items.find((item) => isImage(item) && item.properties?.split(/\s+/).includes('cover-image')) ??
    items.find((item) => isImage(item) && item.id === coverId) ??
    items.find((item) => isImage(item) && /cover/i.test(`${item.id} ${item.href}`));

  let path = declared ? resolvePath(opfPath, declared.href) : null;
  if (!path) {
    // EPUB 2 books may only point at a cover page, which in turn contains the image.
    const page = findElements(opf, 'reference').find((ref) => ref.type?.toLowerCase() === 'cover');
    const pagePath = page?.href ? resolvePath(opfPath, page.href) : null;
    const html = pagePath ? readText(pagePath) : null;
    if (pagePath && html) {
      const image = [...findElements(html, 'img'), ...findElements(html, 'image')][0];
      const src = image?.src ?? image?.['xlink:href'] ?? image?.href;
      if (src) path = resolvePath(pagePath, src);
    }
  }

  const data = path ? readFile(path) : null;
  const extension = path?.split('.').pop()?.toLowerCase();
  if (!data?.length || !extension || !/^(jpe?g|png|gif|webp|svg)$/.test(extension)) return null;
  return { data, extension };
}

/** Attributes of every element called `name`, ignoring any namespace prefix. */
function findElements(xml: string, name: string) {
  const found: Record<string, string>[] = [];
  const parser = new Parser(
    {
      onopentag(tag, attributes) {
        if (localName(tag) === name) found.push(attributes);
      },
    },
    { xmlMode: true, lowerCaseTags: true, lowerCaseAttributeNames: true },
  );
  parser.end(xml);
  return found;
}

const localName = (tag: string) => tag.slice(tag.indexOf(':') + 1);

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function resolvePath(from: string, href: string) {
  const parts = from.split('/').slice(0, -1);
  for (const part of safeDecode(href.split(/[?#]/)[0]).split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return parts.join('/');
}

const SKIP = new Set(['head', 'script', 'style', 'title', 'rt', 'rp']);
const BOLD = new Set(['b', 'strong', 'th', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const ITALIC = new Set(['i', 'em', 'cite', 'dfn']);
const PARAGRAPH = new Set([
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'ul', 'ol', 'table',
  'figure', 'section', 'article', 'aside', 'hr',
]);
const LINE = new Set(['div', 'li', 'tr', 'dt', 'dd', 'figcaption', 'header', 'footer', 'nav']);

function parseChapter(html: string, resolveImage: (src: string) => (() => string) | null) {
  const items: BookItem[] = [];
  let runs: Run[] = [];
  // Line breaks owed before the next visible text. Deferred, so nested blocks don't stack up.
  let pendingBreaks = 0;
  let pendingSpace = false;
  let skip = 0;
  let pre = 0;
  let bold = 0;
  let italic = 0;
  let heading: Run['heading'];

  const append = (text: string) => {
    const style = {
      ...(bold > 0 && { bold: true }),
      ...(italic > 0 && { italic: true }),
      ...(heading && { heading }),
    };
    let prefix = '';
    if (runs.length) prefix = pendingBreaks ? '\n'.repeat(pendingBreaks) : pendingSpace ? ' ' : '';
    pendingBreaks = 0;
    pendingSpace = false;

    const last = runs[runs.length - 1];
    if (last && prefix) last.text += prefix;
    if (last && last.bold === style.bold && last.italic === style.italic && last.heading === style.heading) {
      last.text += text;
    } else {
      runs.push({ text, ...style });
    }
  };

  const flush = () => {
    if (runs.length) items.push({ kind: 'text', runs });
    runs = [];
    pendingBreaks = 0;
    pendingSpace = false;
  };

  const parser = new Parser(
    {
      onopentag(rawTag, attributes) {
        const tag = localName(rawTag);
        if (SKIP.has(tag)) skip++;
        if (skip) return;
        if (BOLD.has(tag)) bold++;
        if (ITALIC.has(tag)) italic++;
        if (tag === 'pre') pre++;
        if (tag === 'h1' || tag === 'h2') heading = 1;
        else if (/^h[3-6]$/.test(tag)) heading = 2;
        if (PARAGRAPH.has(tag)) pendingBreaks = 2;
        else if (LINE.has(tag)) pendingBreaks = Math.max(pendingBreaks, 1);
        if (tag === 'br') pendingBreaks++;
        if (tag === 'td') pendingSpace = true;
        if (tag === 'img' || tag === 'image') {
          const src = attributes.src ?? attributes['xlink:href'] ?? attributes.href;
          const load = src ? resolveImage(src) : null;
          if (load) {
            flush();
            items.push({ kind: 'image', load });
          }
        }
      },
      ontext(raw) {
        if (skip) return;
        const text = raw.replace(/­/g, '');
        if (pre) {
          if (text) append(text);
          return;
        }
        // Collapse whitespace as a browser would. Non-breaking spaces are kept.
        const collapsed = text.replace(/[ \t\r\n\f]+/g, ' ');
        const content = collapsed.replace(/^ | $/g, '');
        if (collapsed.startsWith(' ')) pendingSpace = true;
        if (!content) return;
        append(content);
        pendingSpace = collapsed.endsWith(' ');
      },
      onclosetag(rawTag) {
        const tag = localName(rawTag);
        if (SKIP.has(tag)) {
          skip = Math.max(0, skip - 1);
          return;
        }
        if (skip) return;
        if (BOLD.has(tag)) bold = Math.max(0, bold - 1);
        if (ITALIC.has(tag)) italic = Math.max(0, italic - 1);
        if (tag === 'pre') pre = Math.max(0, pre - 1);
        if (/^h[1-6]$/.test(tag)) heading = undefined;
        if (PARAGRAPH.has(tag)) pendingBreaks = 2;
        else if (LINE.has(tag)) pendingBreaks = Math.max(pendingBreaks, 1);
      },
    },
    { decodeEntities: true, lowerCaseTags: true, recognizeSelfClosing: true },
  );
  parser.end(html);
  flush();
  return items;
}

function mimeFromPath(path: string) {
  const extension = path.split('.').pop()?.toLowerCase();
  if (extension === 'png' || extension === 'gif' || extension === 'webp') return `image/${extension}`;
  if (extension === 'svg') return 'image/svg+xml';
  return 'image/jpeg';
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function toBase64(bytes: Uint8Array) {
  const parts: string[] = [];
  let part = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    part +=
      BASE64[n >> 18] +
      BASE64[(n >> 12) & 63] +
      (i + 1 < bytes.length ? BASE64[(n >> 6) & 63] : '=') +
      (i + 2 < bytes.length ? BASE64[n & 63] : '=');
    if (part.length >= 8192) {
      parts.push(part);
      part = '';
    }
  }
  parts.push(part);
  return parts.join('');
}
