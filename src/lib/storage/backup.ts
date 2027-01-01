import { PROGRESS_KEY } from './keys.ts';

/** The site was called goktype at first. The saved names stay, so nobody loses their progress. */
const PREFIX = 'goktype_';
const NAMES = ['hexis', 'goktype'];

/** Every saved value of ours, as one JSON text. */
export function makeBackup(store: Storage): string {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i)!;
    if (!key.startsWith(PREFIX)) continue;
    try {
      data[key] = JSON.parse(store.getItem(key)!);
    } catch {
      // Not written by us in this form, so there is nothing to keep.
    }
  }
  return JSON.stringify({ app: 'hexis', version: 1, data }, null, 2);
}

/** Puts a backup back. Returns false, and changes nothing, if the text is not one. */
export function restoreBackup(text: string, store: Storage = localStorage): boolean {
  let data: Record<string, unknown>;
  try {
    const file = JSON.parse(text);
    if (!NAMES.includes(file?.app) || typeof file.data !== 'object' || !file.data) return false;
    data = file.data;
  } catch {
    return false;
  }
  const entries = Object.entries(data).filter(([key, value]) => key.startsWith(PREFIX) && typeof value === 'object' && value);
  const progress = data[PROGRESS_KEY] as { lessons?: unknown; keys?: unknown } | undefined;
  if (!entries.length || (progress && (typeof progress.lessons !== 'object' || typeof progress.keys !== 'object'))) return false;
  for (const [key, value] of entries) store.setItem(key, JSON.stringify(value));
  return true;
}

export function downloadBackup() {
  const url = URL.createObjectURL(new Blob([makeBackup(localStorage)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `hexis-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
