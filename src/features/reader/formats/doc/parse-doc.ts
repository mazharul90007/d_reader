import type { Book } from '../../paginated/types';
import { parseDocx } from '../docx/parse-docx';

const CFB_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const END_OF_CHAIN = 0xfffffffe;
const MAX_SECTOR = 0xfffffffa;
const INVALID = 'This file is not a valid Word document.';

// cp1252 characters that differ from Latin-1.
const CP1252: Record<number, string> = {
  0x80: '€', 0x82: '‚', 0x83: 'ƒ', 0x84: '„', 0x85: '…', 0x86: '†', 0x87: '‡', 0x88: 'ˆ',
  0x89: '‰', 0x8a: 'Š', 0x8b: '‹', 0x8c: 'Œ', 0x8e: 'Ž', 0x91: '‘', 0x92: '’', 0x93: '“',
  0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—', 0x98: '˜', 0x99: '™', 0x9a: 'š', 0x9b: '›',
  0x9c: 'œ', 0x9e: 'ž', 0x9f: 'Ÿ',
};

/**
 * Reads a legacy binary Word file (.doc, Word 97 to 2003) as plain text. Formatting and
 * images are not kept. A .docx saved under a .doc name is read as .docx.
 */
export function parseDoc(bytes: Uint8Array): Book {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return parseDocx(bytes);
  if (!CFB_MAGIC.every((byte, i) => bytes[i] === byte)) throw new Error(INVALID);

  const streams = readCompoundFile(bytes);
  const main = streams.get('WordDocument');
  if (!main || main.length < 0x200) throw new Error(INVALID);

  const view = new DataView(main.buffer, main.byteOffset, main.byteLength);
  if (view.getUint16(0, true) !== 0xa5ec) throw new Error(INVALID);
  const flags = view.getUint16(0x0a, true);
  if (flags & 0x0100) throw new Error('This document is password protected and cannot be opened.');

  const table = streams.get(flags & 0x0200 ? '1Table' : '0Table');
  if (!table) throw new Error(INVALID);

  const csw = view.getUint16(32, true);
  const lwStart = 34 + csw * 2 + 2;
  const cslw = view.getUint16(lwStart - 2, true);
  const ccpText = view.getUint32(lwStart + 12, true);
  const fcLcbStart = lwStart + cslw * 4 + 2;
  // fcClx is the 34th pair of the FIB's offset table.
  const fcClx = view.getUint32(fcLcbStart + 33 * 8, true);
  const lcbClx = view.getUint32(fcLcbStart + 33 * 8 + 4, true);
  if (!lcbClx || fcClx + lcbClx > table.length) throw new Error(INVALID);

  const clx = new DataView(table.buffer, table.byteOffset + fcClx, lcbClx);
  let position = 0;
  // Skip the property modifiers that precede the piece table.
  while (position < lcbClx && clx.getUint8(position) === 0x01) position += 3 + clx.getUint16(position + 1, true);
  if (clx.getUint8(position) !== 0x02) throw new Error(INVALID);
  const plcLength = clx.getUint32(position + 1, true);
  const plc = position + 5;
  const pieces = Math.floor((plcLength - 4) / 12);

  let raw = '';
  for (let i = 0; i < pieces; i++) {
    const start = clx.getUint32(plc + i * 4, true);
    const end = Math.min(clx.getUint32(plc + (i + 1) * 4, true), ccpText);
    if (end <= start) continue;
    const descriptor = plc + (pieces + 1) * 4 + i * 8;
    const fc = clx.getUint32(descriptor + 2, true);
    const length = end - start;
    if (fc & 0x40000000) {
      const offset = (fc & 0x3fffffff) >>> 1;
      for (let j = 0; j < length; j++) {
        const code = main[offset + j];
        raw += CP1252[code] ?? String.fromCharCode(code);
      }
    } else {
      const offset = fc;
      raw += strFromUtf16(main.subarray(offset, offset + length * 2));
    }
  }

  const text = clean(raw);
  if (!text) throw new Error('This document has no readable content.');
  return { chapters: [[{ kind: 'text', runs: [{ text }] }]] };
}

function strFromUtf16(bytes: Uint8Array) {
  const parts: string[] = [];
  for (let i = 0; i + 1 < bytes.length; i += 2) parts.push(String.fromCharCode(bytes[i] | (bytes[i + 1] << 8)));
  return parts.join('');
}

/** Turns Word's control characters into text: paragraphs, line breaks, and field results only. */
function clean(raw: string) {
  let out = '';
  // Inside a field, only the part after the separator (0x14) is shown.
  const fields: boolean[] = [];
  for (const char of raw) {
    const code = char.charCodeAt(0);
    if (code === 0x13) {
      fields.push(false);
      continue;
    }
    if (code === 0x14) {
      if (fields.length) fields[fields.length - 1] = true;
      continue;
    }
    if (code === 0x15) {
      fields.pop();
      continue;
    }
    if (fields.length && !fields[fields.length - 1]) continue;

    if (char === '\r') out += '\n\n';
    else if (char === '\x07') out += ' ';
    else if (char === '\x0b') out += '\n';
    else if (char === '\x1e') out += '-';
    else if (code < 0x20 && char !== '\t' && char !== '\n') continue;
    else out += char;
  }
  return out.replace(/ ?\n\n( ?\n\n)+/g, '\n\n').replace(/ +\n/g, '\n').trim();
}

/** Reads the named streams of an OLE2 compound file. */
function readCompoundFile(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sectorSize = 1 << view.getUint16(30, true);
  const miniSize = 1 << view.getUint16(32, true);
  const miniCutoff = view.getUint32(56, true);
  const sectorOffset = (sector: number) => (sector + 1) * sectorSize;

  const readSectorUints = (sector: number) => {
    const offset = sectorOffset(sector);
    if (offset + sectorSize > bytes.length) throw new Error(INVALID);
    const values: number[] = [];
    for (let i = 0; i < sectorSize; i += 4) values.push(view.getUint32(offset + i, true));
    return values;
  };

  // The sectors that hold the allocation table are listed in the header, then in extra sectors.
  const fatSectors: number[] = [];
  for (let i = 0; i < 109; i++) {
    const sector = view.getUint32(76 + i * 4, true);
    if (sector < MAX_SECTOR) fatSectors.push(sector);
  }
  let difat = view.getUint32(68, true);
  for (let i = view.getUint32(72, true); i > 0 && difat < MAX_SECTOR; i--) {
    const values = readSectorUints(difat);
    for (const sector of values.slice(0, -1)) if (sector < MAX_SECTOR) fatSectors.push(sector);
    difat = values[values.length - 1];
  }
  const fat = fatSectors.flatMap(readSectorUints);

  const chain = (start: number, table: number[]) => {
    const sectors: number[] = [];
    for (let s = start; s < MAX_SECTOR && sectors.length <= table.length; s = table[s] ?? END_OF_CHAIN) {
      sectors.push(s);
    }
    return sectors;
  };

  const readStream = (start: number, size: number) => {
    const out = new Uint8Array(size);
    chain(start, fat).forEach((sector, i) => {
      const offset = sectorOffset(sector);
      if (i * sectorSize < size) out.set(bytes.subarray(offset, offset + sectorSize).subarray(0, size - i * sectorSize), i * sectorSize);
    });
    return out;
  };

  const directory = readStream(view.getUint32(48, true), chain(view.getUint32(48, true), fat).length * sectorSize);
  const dir = new DataView(directory.buffer);
  const entries: { name: string; start: number; size: number; type: number }[] = [];
  for (let offset = 0; offset + 128 <= directory.length; offset += 128) {
    const nameLength = dir.getUint16(offset + 64, true);
    const type = directory[offset + 66];
    if (!type) continue;
    entries.push({
      name: strFromUtf16(directory.subarray(offset, offset + Math.max(0, nameLength - 2))),
      type,
      start: dir.getUint32(offset + 116, true),
      size: dir.getUint32(offset + 120, true),
    });
  }

  const root = entries.find((entry) => entry.type === 5);
  let miniStream: Uint8Array | null = null;
  let miniFat: number[] | null = null;
  const loadMini = () => {
    if (!root) throw new Error(INVALID);
    miniStream ??= readStream(root.start, root.size);
    miniFat ??= chain(view.getUint32(60, true), fat).flatMap(readSectorUints);
  };

  const streams = new Map<string, Uint8Array>();
  for (const entry of entries) {
    if (entry.type !== 2 || streams.has(entry.name)) continue;
    if (entry.size < miniCutoff) {
      loadMini();
      const out = new Uint8Array(entry.size);
      chain(entry.start, miniFat!).forEach((sector, i) => {
        const offset = sector * miniSize;
        const part = miniStream!.subarray(offset, offset + miniSize);
        if (i * miniSize < entry.size) out.set(part.subarray(0, entry.size - i * miniSize), i * miniSize);
      });
      streams.set(entry.name, out);
    } else {
      streams.set(entry.name, readStream(entry.start, entry.size));
    }
  }
  return streams;
}
