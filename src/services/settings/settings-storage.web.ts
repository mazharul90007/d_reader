const KEY = 'dreader.settings';

export function readSettings(): string | null {
  return typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
}

export function writeSettings(json: string) {
  localStorage.setItem(KEY, json);
}
