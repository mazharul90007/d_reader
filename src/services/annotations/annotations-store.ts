import { HighlightColors, type HighlightColor } from '@/constants/colors';

import { readAnnotations, writeAnnotations } from './annotations-storage';

/**
 * A passage with a highlight, a note, or both. A passage with only a note has no `color`
 * and is drawn underlined. `scope` names the text it belongs to (one
 * item of a book, or one PDF page), and `start` / `end` count the non-whitespace characters
 * before it there. That keeps it in place when the font size changes.
 */
export type Annotation = {
  id: string;
  scope: string;
  start: number;
  end: number;
  color?: HighlightColor;
  note?: string;
};

type All = Record<string, Annotation[]>;

let all: All | null = null;
const listeners = new Set<() => void>();
const none: Annotation[] = [];

function isAnnotation(value: unknown): value is Annotation {
  const item = value as Annotation | null;
  return (
    !!item &&
    typeof item.id === 'string' &&
    typeof item.scope === 'string' &&
    Number.isSafeInteger(item.start) &&
    Number.isSafeInteger(item.end) &&
    item.start < item.end &&
    (item.color === undefined || Object.hasOwn(HighlightColors, item.color)) &&
    // One without a color needs a note, or there is nothing to show.
    (item.color !== undefined || !!item.note) &&
    (item.note === undefined || typeof item.note === 'string')
  );
}

function parse(value: unknown): All {
  const result: All = {};
  if (!value || typeof value !== 'object') return result;
  for (const [id, items] of Object.entries(value)) {
    if (Array.isArray(items)) result[id] = items.filter(isAnnotation);
  }
  return result;
}

function load(): All {
  if (all === null) {
    all = {};
    try {
      all = parse(JSON.parse(readAnnotations() ?? '{}'));
    } catch (error) {
      console.warn(error);
    }
  }
  return all;
}

function save(next: All) {
  // Written before it is shown, so a highlight on screen is a highlight that was saved.
  writeAnnotations(JSON.stringify(next));
  all = next;
  listeners.forEach((listener) => listener());
}

export function subscribeToAnnotations(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAnnotations(documentId: string): Annotation[] {
  return load()[documentId] ?? none;
}

/**
 * Highlights a range, or changes the highlight over it. Highlights it overlaps become part
 * of it, and their notes are kept unless a new `note` is given. A note on text that has no
 * highlight adds only the underline. An empty note takes the note away, and a passage left
 * with neither highlight nor note is removed.
 */
export function annotate(
  documentId: string,
  range: { scope: string; start: number; end: number },
  change: { color?: HighlightColor; note?: string },
) {
  const items = getAnnotations(documentId);
  const overlapping = items.filter(
    (item) => item.scope === range.scope && item.start < range.end && item.end > range.start,
  );
  const note =
    change.note ??
    overlapping
      .flatMap((item) => (item.note ? [item.note] : []))
      .join('\n\n');
  // Without a color given, a passage keeps the one it has, or none: a note alone is only
  // underlined.
  const color = change.color ?? overlapping.find((item) => item.color)?.color;
  const rest = items.filter((item) => !overlapping.includes(item));
  if (!color && !note.trim()) {
    save({ ...load(), [documentId]: rest });
    return;
  }
  const merged: Annotation = {
    id: overlapping[0]?.id ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    scope: range.scope,
    start: Math.min(range.start, ...overlapping.map((item) => item.start)),
    end: Math.max(range.end, ...overlapping.map((item) => item.end)),
    ...(color ? { color } : {}),
    ...(note.trim() ? { note: note.trim() } : {}),
  };
  save({ ...load(), [documentId]: [...rest, merged] });
}

/**
 * Takes the highlight color away. A passage that has a note keeps it, underlined; one
 * without a note is removed.
 */
export function removeHighlights(documentId: string, ids: string[]) {
  const items = getAnnotations(documentId).flatMap((item): Annotation[] => {
    if (!ids.includes(item.id)) return [item];
    if (!item.note) return [];
    const { color: _color, ...noteOnly } = item;
    return [noteOnly];
  });
  save({ ...load(), [documentId]: items });
}

export function removeAnnotations(documentId: string, ids: string[]) {
  const items = getAnnotations(documentId).filter((item) => !ids.includes(item.id));
  save({ ...load(), [documentId]: items });
}

export function removeDocumentAnnotations(documentId: string) {
  if (!load()[documentId]) return;
  const { [documentId]: _removed, ...rest } = load();
  save(rest);
}

/** Everything saved, for writing a backup. */
export function snapshotAnnotations(): All {
  return load();
}

/** Adds the highlights of a backup. Ones that already exist here are left as they are. */
export function mergeAnnotations(value: unknown) {
  const next = { ...load() };
  for (const [documentId, incoming] of Object.entries(parse(value))) {
    const items = next[documentId] ?? [];
    next[documentId] = [
      ...items,
      ...incoming.filter(
        (item) =>
          !items.some(
            (other) =>
              other.id === item.id ||
              (other.scope === item.scope && other.start < item.end && other.end > item.start),
          ),
      ),
    ];
  }
  save(next);
}
