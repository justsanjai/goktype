'use client';

import React from 'react';
import {
  Keyboard,
  Trophy,
  BarChart3,
  User,
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UserSettings } from '@/types';
import { BrandLogo } from './BrandLogo';

const GithubIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

interface HeaderProps {
  settings: UserSettings;
  onUpdateSettings: (updater: (prev: UserSettings) => UserSettings) => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
  onOpenLeaderboard: () => void;
  onOpenProfile: () => void;
  onResetTest: () => void;
  activeView?: 'test' | 'profile';
}

const NavButton: React.FC<{
  label: string;
  hint?: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, hint, active = false, onClick, children }) => (
  <button
    onClick={onClick}
    aria-label={label}
    aria-current={active ? 'page' : undefined}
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

export const Header: React.FC<HeaderProps> = ({
  settings,
  onUpdateSettings,
  onOpenSettings,
  onOpenStats,
  onOpenLeaderboard,
  onOpenProfile,
  onResetTest,
  activeView = 'test',
}) => {
  const soundOn = settings.soundPack !== 'off';
  const toggleSound = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      soundPack: prev.soundPack === 'off' ? 'typewriter' : 'off',
    }));
  };

  return (
    <header className="chrome relative z-20 w-full max-w-6xl flex items-center justify-between pt-6 pb-2 px-5 sm:px-8 select-none">
      <button
        onClick={onResetTest}
        className="group text-left rounded-xl"
        aria-label="GokType home"
      >
        <BrandLogo size="md" showTagline />
      </button>

      <nav
        aria-label="Main"
        className="flex items-center gap-0.5 p-1 rounded-2xl border border-[var(--line)] bg-[var(--surface)] backdrop-blur-xl"
      >
        <NavButton label="Type" hint="tab" active={activeView === 'test'} onClick={onResetTest}>
          <Keyboard className="w-[18px] h-[18px]" />
        </NavButton>
        <NavButton label="Personal bests" onClick={onOpenLeaderboard}>
          <Trophy className="w-[18px] h-[18px]" />
        </NavButton>
        <NavButton label="Statistics" onClick={onOpenStats}>
          <BarChart3 className="w-[18px] h-[18px]" />
        </NavButton>
        <NavButton label="Profile" active={activeView === 'profile'} onClick={onOpenProfile}>
          <User className="w-[18px] h-[18px]" />
        </NavButton>

        <span className="w-px h-5 bg-[var(--line)] mx-1" />

        <NavButton label={soundOn ? `Sound: ${settings.soundPack}` : 'Sound off'} active={soundOn} onClick={toggleSound}>
          {soundOn ? <Volume2 className="w-[18px] h-[18px]" /> : <VolumeX className="w-[18px] h-[18px]" />}
        </NavButton>
        <NavButton label="Settings" onClick={onOpenSettings}>
          <SettingsIcon className="w-[18px] h-[18px] transition-transform duration-500 group-hover/nav:rotate-90" />
        </NavButton>
        <a
          href="https://github.com/sanjai8173/goktype"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          className="hidden sm:grid place-items-center w-10 h-10 rounded-xl text-[var(--sub-color)] hover:text-[var(--text-color)] hover:bg-[var(--surface)] transition-all duration-200 active:scale-90"
        >
          <GithubIcon className="w-[18px] h-[18px]" />
        </a>
      </nav>
    </header>
  );
};
