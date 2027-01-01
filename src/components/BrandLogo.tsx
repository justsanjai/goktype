import React from 'react';

/**
 * The Hexis mark: an "h" whose stem is a typing cursor.
 * `app/icon.svg` holds the same drawing. The other icon files are exported from it.
 */
export const BrandMark: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect width="64" height="64" rx="15" fill="var(--text-color)" />
    <g fill="none" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 36c0-6 4.5-10 11-10s11 4 11 10v14" stroke="var(--bg-color)" />
      <path d="M21 14v36" stroke="#4f86ff" />
    </g>
  </svg>
);

export const BrandLogo: React.FC = () => (
  <span className="flex select-none items-center gap-2.5">
    <BrandMark className="h-8 w-8 shrink-0" />
    <span className="text-xl font-semibold leading-none tracking-[-0.02em]">Hexis</span>
  </span>
);
