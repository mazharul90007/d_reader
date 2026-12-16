import { readSettings, writeSettings } from './settings-storage';

let settings: Record<string, unknown> | null = null;
const listeners = new Set<() => void>();

function load() {
  if (settings === null) {
    settings = {};
    try {
      const saved: unknown = JSON.parse(readSettings() ?? '{}');
      if (saved && typeof saved === 'object') settings = saved as Record<string, unknown>;
    } catch (error) {
      console.warn(error);
    }
  }
  return settings;
}

export function getSetting(key: string): unknown {
  return load()[key];
}

export function setSetting(key: string, value: unknown) {
  settings = { ...load(), [key]: value };
  try {
    writeSettings(JSON.stringify(settings));
  } catch (error) {
    // The new value still applies for this session.
    console.warn(error);
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToSettings(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
