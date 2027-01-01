import React from 'react';

/**
 * The goktype mark: a "g" on a yellow keycap.
 * `app/icon.svg` holds the same drawing. The other icon files are exported from it.
 */
export const BrandMark: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <rect width="40" height="40" rx="10" fill="#17160f" />
    <rect x="3.5" y="2" width="33" height="31.5" rx="8" fill="#ffd21e" />
    <g fill="none" stroke="#17160f" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="19.2" cy="13.8" r="5.4" />
      <path d="M25 8.4V21a6 6 0 0 1-6 6h-3.4" />
    </g>
  </svg>
);

/** `short` leaves out the name on phones, where the header has more buttons. */
export const BrandLogo: React.FC<{ short?: boolean }> = ({ short = false }) => (
  <span className="flex select-none items-center gap-2.5">
    <BrandMark className="h-9 w-9 shrink-0" />
    <span className={`text-[1.45rem] font-extrabold leading-none tracking-[-0.02em] ${short ? 'hidden sm:inline' : ''}`}>goktype</span>
  </span>
);
