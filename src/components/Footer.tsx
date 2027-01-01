import React from 'react';
import Link from 'next/link';
import { BrandLogo } from './BrandLogo';

const LINKS = [
  { href: '/', label: 'Learn' },
  { href: '/plan', label: '7-day plan' },
  { href: '/test', label: 'Test' },
  { href: '/progress', label: 'Progress' },
];

export const Footer: React.FC = () => (
  <footer className="field mt-auto w-full">
    <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-5 py-8">
      <div>
        <BrandLogo />
        <p className="mt-2 text-[15px]">A free typing course for developers. Your progress stays in this browser.</p>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="underline-offset-4 hover:underline">
            {l.label}
          </Link>
        ))}
        <a href="https://github.com/justsanjai/goktype" target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
          Source code
        </a>
        <a href="https://github.com/justsanjai" target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
          Made by Sanjai Gandhi
        </a>
      </nav>
    </div>
  </footer>
);
