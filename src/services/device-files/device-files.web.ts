import type { DeviceFile } from './types';

export async function listDeviceFiles(): Promise<DeviceFile[]> {
  return [];
}

export async function addToLibrary(_file: DeviceFile) {}

export async function prepareToRead(file: DeviceFile): Promise<string> {
  return file.id;
}

export function prepareIncoming(_uri: string): Promise<string> {
  return Promise.reject(new Error('Opening files from other apps is not available on the web.'));
}

export async function shareFile(_source: { uri: string; name: string; title: string }) {}

export async function renameDeviceFile(_file: DeviceFile, _title: string) {}
