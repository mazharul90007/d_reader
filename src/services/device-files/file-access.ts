import { requireOptionalNativeModule } from 'expo';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

type FoundFile = { uri: string; name: string; size: number };

type FileAccessModule = {
  hasAccess(): boolean;
  openAccessSettings(): boolean;
  findFiles(extensions: string[]): Promise<FoundFile[]>;
  copyToCache(uri: string): Promise<FoundFile>;
  renderPdfCover(uri: string, target: string, width: number): Promise<boolean>;
  renameFile(uri: string, newName: string): Promise<FoundFile>;
};

// Local module in modules/file-access. Null on iOS, and in Expo Go, which does not contain it.
const native =
  Platform.OS === 'android' ? requireOptionalNativeModule<FileAccessModule>('FileAccess') : null;

/** `unavailable` means this build cannot ask for the permission at all, as in Expo Go. */
export type FileAccess = 'granted' | 'denied' | 'unavailable';

/** Listing the files on the device is an Android feature. iOS has no such permission. */
export const deviceFilesSupported = Platform.OS === 'android';

export function getFileAccess(): FileAccess {
  if (!native) return 'unavailable';
  return native.hasAccess() ? 'granted' : 'denied';
}

/**
 * Asks for the permission. On Android 11+ this opens a settings screen and resolves right
 * away, so callers check `getFileAccess` again when the app becomes active.
 */
export async function requestFileAccess() {
  if (!native || native.openAccessSettings()) return;
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
  );
  if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) await Linking.openSettings();
}

export function findAllFiles(extensions: string[]): Promise<FoundFile[]> {
  return native ? native.findFiles(extensions) : Promise.resolve([]);
}

/** Copies a file handed over by another app into the cache, and reports its real name. */
export function copyToCache(uri: string): Promise<FoundFile> {
  if (!native) return Promise.reject(new Error('Opening files from other apps is not available.'));
  return native.copyToCache(uri);
}

/** Draws the first page of a PDF to a JPEG at `target`. False if it could not be drawn. */
export async function renderPdfCover(uri: string, target: string, width: number) {
  return native ? native.renderPdfCover(uri, target, width) : false;
}

/** Renames the file on the device. Rejects if the name is taken or not usable. */
export function renameFile(uri: string, newName: string): Promise<FoundFile> {
  if (!native) return Promise.reject(new Error('Renaming files is not available.'));
  return native.renameFile(uri, newName);
}
