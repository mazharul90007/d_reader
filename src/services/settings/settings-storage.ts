import { File, Paths } from 'expo-file-system';

const file = () => new File(Paths.document, 'settings.json');

/** The saved settings as JSON text, or null. Synchronous, so the first render already has them. */
export function readSettings(): string | null {
  const settings = file();
  return settings.exists ? settings.textSync() : null;
}

export function writeSettings(json: string) {
  file().writeSync(json);
}
