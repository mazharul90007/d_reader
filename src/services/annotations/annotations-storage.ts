import { File, Paths } from 'expo-file-system';

const file = () => new File(Paths.document, 'annotations.json');

/** The saved highlights and notes as JSON text, or null. */
export function readAnnotations(): string | null {
  const annotations = file();
  return annotations.exists ? annotations.textSync() : null;
}

export function writeAnnotations(json: string) {
  file().writeSync(json);
}
