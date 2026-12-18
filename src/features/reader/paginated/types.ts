/** A piece of text with uniform styling. */
export type Run = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  /** Heading level. 1 is large, 2 is medium. */
  heading?: 1 | 2;
};

/** One rendered line of text. */
export type Line = Run[];

export type BookItem =
  | { kind: 'text'; runs: Run[] }
  /** `load` returns a uri. It is called only when the page is rendered. */
  | { kind: 'image'; load: () => string };

/** What a format adapter produces. Every chapter starts on a new page. */
export type Book = {
  chapters: BookItem[][];
};

export type Page =
  /** `gapBefore`: a paragraph break fell on the page break, so it is not among the lines. */
  | { kind: 'text'; lines: Line[]; gapBefore?: boolean }
  | { kind: 'image'; load: () => string };
