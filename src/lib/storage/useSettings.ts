'use client';

import { useSyncExternalStore } from 'react';
import { UserSettings } from '@/types';
import { applyThemeToDom, getThemeById, onDeviceTheme } from '@/lib/constants/themes';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './localStorage';

/** One shared copy of the settings, so every page and menu stays in step. */
let current: UserSettings | null = null;
const listeners = new Set<() => void>();

const snapshot = () => (current ??= loadSettings());
const serverSnapshot = () => DEFAULT_SETTINGS;
let following = false;
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  if (!following) {
    following = true;
    onDeviceTheme(() => {
      // A new object, so that everything that depends on the theme draws again.
      if (snapshot().theme === 'auto') updateSettings((p) => ({ ...p }));
    });
  }
  return () => listeners.delete(fn);
};

export function updateSettings(updater: (prev: UserSettings) => UserSettings): void {
  current = updater(snapshot());
  saveSettings(current);
  applyThemeToDom(getThemeById(current.theme));
  listeners.forEach((fn) => fn());
}

export const useSettings = (): UserSettings => useSyncExternalStore(subscribe, snapshot, serverSnapshot);
