// Browsers cannot list the files on the device.
export type FileAccess = 'granted' | 'denied' | 'unavailable';

export const deviceFilesSupported = false;

export function getFileAccess(): FileAccess {
  return 'unavailable';
}

export async function requestFileAccess() {}

export function copyToCache(_uri: string): Promise<{ uri: string; name: string; size: number }> {
  return Promise.reject(new Error('Opening files from other apps is not available.'));
}

export async function renderPdfCover(_uri: string, _target: string, _width: number) {
  return false;
}

export function renameFile(_uri: string, _newName: string): Promise<{ uri: string; name: string; size: number }> {
  return Promise.reject(new Error('Renaming files is not available.'));
}
