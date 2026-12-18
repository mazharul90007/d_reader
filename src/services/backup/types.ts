export type ExportTarget = 'share' | 'folder';

export type ImportResult = {
  /** Books that were not in the library before. */
  added: number;
  /** Books the backup contains. */
  total: number;
};

/** An error whose message is meant to be shown to the user. */
export class BackupError extends Error {}
