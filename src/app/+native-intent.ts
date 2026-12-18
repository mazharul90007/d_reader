import { setIncomingFile } from '@/services/incoming-file/incoming-file';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  if (!/^(content|file):\/\//i.test(path)) return path;
  setIncomingFile(path);
  // The timestamp makes every request a new navigation, also for the same file twice.
  return `/open?t=${Date.now()}`;
}
