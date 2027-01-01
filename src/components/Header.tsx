'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, CalendarDays, ChartNoAxesColumn, Keyboard, Moon, Search, Settings as SettingsIcon, Sun, Timer } from 'lucide-react';
import { getThemeById } from '@/lib/constants/themes';
import { updateSettings, useSettings } from '@/lib/storage/useSettings';
import { BrandLogo } from './BrandLogo';
import { openSearch, SearchDialog } from './SearchDialog';
import { SettingsModal } from './SettingsModal';

export const IconButton: React.FC<{
  label: string;
  pressed?: boolean;
  className?: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, pressed, className = '', onClick, children }) => (
  <button
    onClick={onClick}
    aria-label={label}
    title={label}
    aria-pressed={pressed}
    // Keep keyboard focus where it is, so a click never interrupts typing.
    onMouseDown={(e) => e.preventDefault()}
    className={`icon-btn ${className}`}
  >
    {children}
  </button>
);

export const ThemeButton: React.FC<{ className?: string }> = ({ className }) => {
  const light = getThemeById(useSettings().theme).scheme === 'light';
  return (
    <IconButton
      label={light ? 'Dark theme' : 'Light theme'}
      className={className}
      onClick={() => updateSettings((p) => ({ ...p, theme: light ? 'gok' : 'daylight' }))}
    >
      {light ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
    </IconButton>
  );
};

export const SettingsButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton label="Settings" onClick={() => setOpen(true)}>
        <SettingsIcon className="h-5 w-5" />
      </IconButton>
      <SettingsModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
};

export const PAGES = [
  { href: '/', label: 'Learn', icon: BookOpen },
  { href: '/plan', label: 'Plan', icon: CalendarDays },
  { href: '/practice', label: 'Practice', icon: Keyboard },
  { href: '/test', label: 'Test', icon: Timer },
  { href: '/progress', label: 'Progress', icon: ChartNoAxesColumn },
];

/** Site header, with the pages along the bottom of the screen on phones. */
export const Header: React.FC = () => {
  const pathname = usePathname();
  const current = (href: string) => (pathname === href || (href === '/practice' && pathname.startsWith('/code/')) ? 'page' : undefined);
  return (
    <>
      <header className="topbar chrome select-none">
        <div className="wrap flex h-16 items-center gap-2">
          <Link href="/" className="mr-4 rounded-xl" aria-label="Goktype home">
            <BrandLogo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">
            {PAGES.map((p) => (
              <Link key={p.href} href={p.href} aria-current={current(p.href)} className="nav-link">
                {p.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center">
            <button
              onClick={openSearch}
              aria-label="Search"
              className="mr-1 hidden h-10 items-center gap-2.5 rounded-full bg-[var(--surface-strong)] pl-3.5 pr-3 text-[15px] text-[var(--sub-color)] hover:text-[var(--text-color)] lg:flex"
            >
              <Search className="h-[18px] w-[18px]" />
              Search
              <span className="kbd ml-5 !text-xs">Ctrl K</span>
            </button>
            <IconButton label="Search" onClick={openSearch} className="lg:hidden">
              <Search className="h-5 w-5" />
            </IconButton>
            <ThemeButton />
            <SettingsButton />
          </div>
        </div>
      </header>
      <nav aria-label="Main" className="tabbar chrome md:!hidden">
        {PAGES.map((p) => (
          <Link key={p.href} href={p.href} aria-current={current(p.href)}>
            <span>
              <p.icon className="h-[22px] w-[22px]" strokeWidth={1.9} />
            </span>
            {p.label}
          </Link>
        ))}
      </nav>
      <SearchDialog />
    </>
  );
};
