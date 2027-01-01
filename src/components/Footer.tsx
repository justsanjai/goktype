'use client';

import React from 'react';

export const Footer: React.FC<{ shortcuts?: boolean }> = ({ shortcuts = false }) => {
  return (
    <footer className="w-full max-w-6xl px-5 sm:px-8 py-6 mt-auto flex flex-col-reverse sm:flex-row items-center justify-between gap-4 font-mono text-[11px] text-[var(--sub-color)] select-none">
      <div className="flex items-center gap-2">
        <span>goktype</span>
        <span className="opacity-40">·</span>
        <span>
          crafted by{' '}
          <a
            href="https://github.com/justsanjai"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--text-color)]/70 hover:text-[var(--main-color)] transition-colors"
          >
            justsanjai
          </a>
        </span>
        <span className="opacity-40">·</span>
        <a
          href="https://github.com/justsanjai/goktype"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[var(--main-color)] transition-colors"
        >
          source
        </a>
      </div>

      {shortcuts && <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5">
          <span className="kbd">tab</span> restart
        </span>
        <span className="flex items-center gap-1.5">
          <span className="kbd">esc</span> reset
        </span>
        <span className="hidden md:flex items-center gap-1.5">
          <span className="kbd">ctrl</span>
          <span className="kbd">⌫</span> delete word
        </span>
      </div>}
    </footer>
  );
};
