'use client';

import { useSyncExternalStore } from 'react';
import type { OwnCode } from '../course/ownCode';

const KEY = 'goktype_own_code_v1';

let current: OwnCode[] | null = null;
const listeners = new Set<() => void>();

function load(): OwnCode[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((c) => typeof c?.id === 'string' && typeof c.title === 'string' && typeof c.text === 'string') : [];
  } catch {
    return [];
  }
}

const snapshot = () => (current ??= load());

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    current = load();
    fn();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

/** False if the browser refused, which usually means its storage is full. */
function save(next: OwnCode[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  current = next;
  listeners.forEach((fn) => fn());
  return true;
}

/** Null until the browser has loaded it. */
export const useOwnCode = (): OwnCode[] | null => useSyncExternalStore(subscribe, snapshot, () => null);

export const newCodeId = (): string => Date.now().toString(36);

/** Adds a piece, or replaces the one with the same id. Newest first. */
export const saveOwnCode = (code: OwnCode): boolean => save([code, ...snapshot().filter((c) => c.id !== code.id)]);

export const deleteOwnCode = (id: string): boolean => save(snapshot().filter((c) => c.id !== id));
