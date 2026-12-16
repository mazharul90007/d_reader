const CHUNK_SIZE = 8000;

/**
 * Splits text into [start, end) ranges small enough to lay out one at a time.
 * Prefers to cut at a line break or space, which is then left out of both ranges.
 */
export function chunkText(text: string): [number, number][] {
  const chunks: [number, number][] = [];
  let start = 0;
  while (text.length - start > CHUNK_SIZE) {
    const limit = start + CHUNK_SIZE;
    let end = text.lastIndexOf('\n', limit);
    if (end <= start) end = text.lastIndexOf(' ', limit);
    if (end <= start) {
      // No break available. Cut hard, but never inside a surrogate pair.
      end = /[\uD800-\uDBFF]/.test(text[limit - 1]) ? limit - 1 : limit;
      chunks.push([start, end]);
      start = end;
    } else {
      chunks.push([start, end]);
      start = end + 1;
    }
  }
  chunks.push([start, text.length]);
  return chunks;
}
