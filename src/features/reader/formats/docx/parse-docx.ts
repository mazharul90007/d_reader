import { strFromU8, unzipSync, type Unzipped } from 'fflate';
import { Parser } from 'htmlparser2';

import { mimeFromPath, toBase64 } from '../../paginated/image-data';
import type { Book, BookItem, Run } from '../../paginated/types';

const IMAGE_TYPES = /^(jpe?g|png|gif|webp|svg)$/;

/** Reads a .docx file into styled text and images. Headers, footnotes and comments are left out. */
export function parseDocx(bytes: Uint8Array): Book {
  let files: Unzipped;
  try {
    files = unzipSync(bytes, {
      filter: (file) =>
        file.name === 'word/document.xml' ||
        file.name === 'word/styles.xml' ||
        file.name === 'word/_rels/document.xml.rels' ||
        file.name.startsWith('word/media/'),
    });
  } catch {
    throw new Error('This file is not a valid Word document.');
  }

  const documentXml = files['word/document.xml'];
  if (!documentXml) throw new Error('This file is not a valid Word document.');

  const styles = parseStyles(files['word/styles.xml'] ? strFromU8(files['word/styles.xml']) : '');
  const relations = parseRelations(
    files['word/_rels/document.xml.rels'] ? strFromU8(files['word/_rels/document.xml.rels']) : '',
  );

  const imageLoader = (relationId: string | undefined) => {
    const target = relationId ? relations.get(relationId) : undefined;
    if (!target) return null;
    const path = target.startsWith('/') ? target.slice(1) : resolve('word/', target);
    const data = files[path];
    const extension = path.split('.').pop()?.toLowerCase() ?? '';
    if (!data || !IMAGE_TYPES.test(extension)) return null;
    let uri: string | null = null;
    return () => (uri ??= `data:${mimeFromPath(path)};base64,${toBase64(data)}`);
  };

  const items = parseBody(strFromU8(documentXml), styles, imageLoader);
  if (!items.length) throw new Error('This document has no readable content.');
  return { chapters: [items] };
}

function resolve(base: string, target: string) {
  const parts = base.split('/').slice(0, -1);
  for (const part of target.split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return parts.join('/');
}

/** Maps a style id to a heading level. */
function parseStyles(xml: string) {
  const headings = new Map<string, 1 | 2>();
  let id: string | null = null;
  const parser = new Parser(
    {
      onopentag(tag, attributes) {
        if (tag === 'w:style') id = attributes['w:styleid'] ?? null;
        else if (tag === 'w:name' && id) {
          const name = (attributes['w:val'] ?? '').toLowerCase();
          const match = /^heading (\d)$/.exec(name);
          if (match) headings.set(id, Number(match[1]) <= 2 ? 1 : 2);
          else if (name === 'title') headings.set(id, 1);
          else if (name === 'subtitle') headings.set(id, 2);
        }
      },
      onclosetag(tag) {
        if (tag === 'w:style') id = null;
      },
    },
    { xmlMode: true, lowerCaseAttributeNames: true },
  );
  parser.end(xml);
  return headings;
}

function parseRelations(xml: string) {
  const relations = new Map<string, string>();
  const parser = new Parser(
    {
      onopentag(tag, attributes) {
        if (tag.toLowerCase() === 'relationship' && attributes.id && attributes.target) {
          relations.set(attributes.id, attributes.target);
        }
      },
    },
    { xmlMode: true, lowerCaseAttributeNames: true },
  );
  parser.end(xml);
  return relations;
}

function parseBody(
  xml: string,
  styles: Map<string, 1 | 2>,
  loadImage: (relationId: string | undefined) => (() => string) | null,
) {
  const items: BookItem[] = [];
  let runs: Run[] = [];
  let pendingBreaks = 0;
  let pendingSpace = false;

  // Per paragraph
  let heading: Run['heading'];
  let listItem = false;
  let paragraphStarted = false;
  // Per run
  let inRun = false;
  let bold = false;
  let italic = false;
  // Text inside these is not shown.
  let skip = 0;
  let inText = false;
  let inRunProps = false;
  let inParagraphProps = false;
  let tableDepth = 0;

  const append = (text: string) => {
    if (!text) return;
    const style = {
      ...(bold && { bold: true }),
      ...(italic && { italic: true }),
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

  const addImage = (relationId: string | undefined) => {
    const load = loadImage(relationId);
    if (!load) return;
    flush();
    items.push({ kind: 'image', load });
  };

  const flag = (value: string | undefined) => value !== '0' && value !== 'false' && value !== 'off';

  const parser = new Parser(
    {
      onopentag(tag, attributes) {
        if (tag === 'mc:fallback' || tag === 'w:del' || tag === 'w:instrtext') skip++;
        if (skip) return;
        switch (tag) {
          case 'w:p':
            paragraphStarted = true;
            heading = undefined;
            listItem = false;
            if (!tableDepth) pendingBreaks = 2;
            break;
          case 'w:ppr':
            inParagraphProps = true;
            break;
          case 'w:pstyle':
            if (inParagraphProps) heading = styles.get(attributes['w:val'] ?? '');
            break;
          case 'w:outlinelvl':
            if (inParagraphProps && !heading) {
              heading = Number(attributes['w:val']) <= 1 ? 1 : 2;
            }
            break;
          case 'w:numpr':
            if (inParagraphProps) listItem = true;
            break;
          case 'w:r':
            inRun = true;
            bold = false;
            italic = false;
            break;
          case 'w:rpr':
            inRunProps = true;
            break;
          case 'w:b':
            if (inRunProps) bold = flag(attributes['w:val']);
            break;
          case 'w:i':
            if (inRunProps) italic = flag(attributes['w:val']);
            break;
          case 'w:t':
            if (inRun) {
              if (listItem && paragraphStarted) {
                append('• ');
                pendingSpace = false;
              }
              paragraphStarted = false;
              inText = true;
            }
            break;
          case 'w:tab':
            if (inRun && !inRunProps && !inParagraphProps) pendingSpace = true;
            break;
          case 'w:br':
          case 'w:cr':
            if (inRun && attributes['w:type'] !== 'page') pendingBreaks = Math.max(pendingBreaks, 1);
            break;
          case 'w:tbl':
            tableDepth++;
            pendingBreaks = 2;
            break;
          case 'a:blip':
            addImage(attributes['r:embed']);
            break;
          case 'v:imagedata':
            addImage(attributes['r:id']);
            break;
        }
      },
      ontext(text) {
        if (skip || !inText) return;
        append(text);
      },
      onclosetag(tag) {
        if (tag === 'mc:fallback' || tag === 'w:del' || tag === 'w:instrtext') {
          skip = Math.max(0, skip - 1);
          return;
        }
        if (skip) return;
        switch (tag) {
          case 'w:t':
            inText = false;
            break;
          case 'w:ppr':
            inParagraphProps = false;
            break;
          case 'w:rpr':
            inRunProps = false;
            break;
          case 'w:r':
            inRun = false;
            bold = false;
            italic = false;
            break;
          case 'w:p':
            heading = undefined;
            break;
          case 'w:tc':
            pendingSpace = true;
            break;
          case 'w:tr':
            pendingBreaks = 1;
            break;
          case 'w:tbl':
            tableDepth = Math.max(0, tableDepth - 1);
            pendingBreaks = 2;
            break;
        }
      },
    },
    { xmlMode: true, lowerCaseTags: true, lowerCaseAttributeNames: true, decodeEntities: true },
  );
  parser.end(xml);
  flush();
  return items;
}
