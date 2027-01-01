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
        ? 'text-[var(--text-color)] bg-[var(--line)]'
        : 'text-[var(--sub-color)] hover:text-[var(--text-color)] hover:bg-[var(--line)]'
    }`}
  >
    {children}
    {/* tooltip */}
    <span className="pointer-events-none absolute top-full mt-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[var(--text-color)] px-2.5 py-1 text-[13px] font-semibold text-[var(--bg-color)] opacity-0 translate-y-1 scale-95 transition-all duration-200 group-hover/nav:opacity-100 group-hover/nav:translate-y-0 group-hover/nav:scale-100 z-50">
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
    <header className="chrome wrap relative z-20 flex select-none flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
      <Link href="/" className="rounded-xl" aria-label="Goktype home">
        <BrandLogo short={!!children} />
      </Link>

      <nav aria-label="Main" className="order-last -ml-3 flex w-full items-center sm:order-none sm:ml-0 sm:mr-auto sm:w-auto">
        {PAGES.map((p) => (
          <Link key={p.href} href={p.href} aria-current={pathname === p.href ? 'page' : undefined} className="nav-link">
            {p.label}
          </Link>
        ))}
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
