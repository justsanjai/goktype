import React from 'react';

export const Footer: React.FC = () => (
  <footer className="chrome mt-auto w-full pt-16">
    <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-[var(--line)] py-6 text-sm text-[var(--sub-color)]">
      <p>Goktype is a free typing course for developers. Your progress stays in this browser.</p>
      <p className="flex gap-5">
        <a href="https://github.com/justsanjai/goktype" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--text-color)]">
          Source code
        </a>
        <a href="https://github.com/justsanjai" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--text-color)]">
          Made by Sanjai Gandhi
        </a>
      </p>
    </div>
  </footer>
);
