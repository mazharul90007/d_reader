import type { DocumentFormat } from '@/types/document';

/** A readable file found in one of the folders the user shared with the app. */
export type DeviceFile = {
  /** Stable for the same file, and also the id it gets in the library. */
  id: string;
  name: string;
  title: string;
  format: DocumentFormat;
  uri: string;
  size: number;
  /** Id of the matching book in the library, or null if it has not been added. */
  libraryId: string | null;
};
