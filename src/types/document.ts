export type DocumentFormat = 'pdf' | 'epub' | 'docx' | 'text';

export type DocumentItem = {
  id: string;
  title: string;
  format: DocumentFormat;
  /** Location of the file on the device. */
  uri: string;
  /** Reading progress, from 0 to 1. */
  progress: number;
};
