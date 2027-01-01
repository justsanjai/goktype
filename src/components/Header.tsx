'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Moon, Settings as SettingsIcon, Sun, Volume2, VolumeX } from 'lucide-react';
import { getThemeById } from '@/lib/constants/themes';
import { updateSettings, useSettings } from '@/lib/storage/useSettings';
import { BrandLogo } from './BrandLogo';
import { SettingsModal } from './SettingsModal';

export const NavButton: React.FC<{
  label: string;
  hint?: string;
  active?: boolean;
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, hint, active = false, pressed, onClick, children }) => (
  <button
    onClick={onClick}
    aria-label={label}
    aria-pressed={pressed}
    // Keep keyboard focus where it is, so a click never interrupts typing.
    onMouseDown={(e) => e.preventDefault()}
    className={`group/nav relative grid place-items-center w-10 h-10 rounded-xl transition-all duration-200 active:scale-90 ${
      active
        ? 'text-[var(--main-color)] bg-[var(--main-soft)]'
        : 'text-[var(--sub-color)] hover:text-[var(--text-color)] hover:bg-[var(--surface)]'
    }`}
  >
    {children}
    {/* tooltip */}
    <span className="pointer-events-none absolute top-full mt-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[var(--line)] bg-[var(--surface-strong)] px-2 py-1 text-[11px] font-medium text-[var(--text-color)] opacity-0 translate-y-1 scale-95 transition-all duration-200 group-hover/nav:opacity-100 group-hover/nav:translate-y-0 group-hover/nav:scale-100 shadow-lg z-50">
      {label}
      {hint && <span className="ml-1.5 text-[var(--sub-color)]">{hint}</span>}
    </span>
  </button>
);

export const SoundButton: React.FC = () => {
  const { soundPack } = useSettings();
  const on = soundPack !== 'off';
  return (
    <NavButton
      label={on ? 'Sound on' : 'Sound off'}
      pressed={on}
      active={on}
      onClick={() => updateSettings((p) => ({ ...p, soundPack: p.soundPack === 'off' ? 'typewriter' : 'off' }))}
    >
      {on ? <Volume2 className="w-[18px] h-[18px]" /> : <VolumeX className="w-[18px] h-[18px]" />}
    </NavButton>
  );
};

export const ThemeButton: React.FC = () => {
  const light = getThemeById(useSettings().theme).scheme === 'light';
  return (
    <NavButton
      label={light ? 'Dark theme' : 'Light theme'}
      onClick={() => updateSettings((p) => ({ ...p, theme: light ? 'gok' : 'daylight' }))}
    >
      {light ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
    </NavButton>
  );
};

export const SettingsButton: React.FC = () => {
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  return (
    <>
      <NavButton label="Settings" onClick={() => setOpen(true)}>
        <SettingsIcon className="w-[18px] h-[18px] transition-transform duration-500 group-hover/nav:rotate-90" />
      </NavButton>
      <SettingsModal isOpen={open} onClose={() => setOpen(false)} settings={settings} onUpdateSettings={updateSettings} />
    </>
  );
};

const PAGES = [
  { href: '/', label: 'Learn' },
  { href: '/plan', label: '7-day plan' },
  { href: '/test', label: 'Test' },
  { href: '/progress', label: 'Progress' },
];

/** Site header. `children` adds page-specific buttons before the shared ones. */
export const Header: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  return (
    <header className="chrome relative z-20 w-full max-w-6xl flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-5 pb-3 px-5 sm:px-8 select-none">
      <Link href="/" className="group rounded-xl" aria-label="GokType home">
        <BrandLogo size="md" />
      </Link>

      <nav aria-label="Main" className="order-last sm:order-none flex items-center gap-1 sm:mr-auto">
        {PAGES.map((p) => {
          const active = pathname === p.href;
          return (
            <Link
              key={p.href}
              href={p.href}
              aria-current={active ? 'page' : undefined}
              className={`rounded-xl px-3.5 py-2 text-[15px] font-medium transition-colors ${
                active
                  ? 'text-[var(--main-color)] bg-[var(--main-soft)]'
                  : 'text-[var(--sub-color)] hover:text-[var(--text-color)]'
              }`}
            >
              {p.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-0.5">
        {children}
        <SoundButton />
        <ThemeButton />
        <SettingsButton />
      </div>
    </header>
  );
};
