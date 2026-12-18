import type { ExportTarget, ImportResult } from './types';

// On web the library only lives in memory, so there is nothing to back up.
export const backupSupported = false;
export const canSaveToFolder = false;

export async function exportBackup(_target: ExportTarget): Promise<boolean> {
  return false;
}

export async function importBackup(): Promise<ImportResult | null> {
  return null;
}
