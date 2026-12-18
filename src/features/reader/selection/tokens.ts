import { runsToText } from '../paginated/runs';
import type { Line } from '../paginated/types';

/** One selectable word. `start` and `end` count non-whitespace characters within the scope. */
export type Token = {
  start: number;
  end: number;
  text: string;
  line: number;
};

/** The words of a page of book text. `offset` is where the page starts within its item. */
export function tokenizeLines(lines: Line[], offset: number): Token[][] {
  let count = offset;
  return lines.map((line, index) => {
    const tokens: Token[] = [];
    for (const match of runsToText(line).matchAll(/\S+/g)) {
      tokens.push({ start: count, end: count + match[0].length, text: match[0], line: index });
      count += match[0].length;
    }
    return tokens;
  });
}
