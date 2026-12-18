const KEY = 'dreader.annotations';

export function readAnnotations(): string | null {
  return typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
}

export function writeAnnotations(json: string) {
  localStorage.setItem(KEY, json);
}
