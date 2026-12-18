export type DocumentFormat = 'pdf' | 'epub' | 'docx' | 'doc' | 'markdown' | 'text';

/**
 * A place in a document that survives re-pagination, unlike a page number.
 * `offset` counts the non-whitespace characters before it within the item.
 */
export type ReadingLocation = {
  chapter: number;
  item: number;
  offset: number;
};

export type ReadingState = {
  /** Reading progress, from 0 to 1. */
  progress: number;
  location: ReadingLocation;
};

export type DocumentItem = {
  id: string;
  title: string;
  format: DocumentFormat;
  /** Location of the file on the device. */
  uri: string;
  /** Reading progress, from 0 to 1. */
  progress: number;
  /** Where the reader left off. Absent until a page has been turned. */
  location?: ReadingLocation;
  /** Open for reading without having been added to the library. */
  preview?: boolean;
  /** When the reading position was last saved, in ms since the epoch. */
  readAt?: number;
};
