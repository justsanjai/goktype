'use client';

import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

/**
 * GokType mark: a soft keycap with a "g" glyph and a live caret.
 * The caret blinks like a cursor waiting for input — the brand's core idea.
 */
export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="gk-cap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--main-color)' }} />
        <stop offset="1" style={{ stopColor: 'color-mix(in oklab, var(--main-color) 72%, black)' }} />
      </linearGradient>
    </defs>
    {/* keycap skirt */}
    <rect x="2" y="4" width="36" height="34" rx="10" style={{ fill: 'color-mix(in oklab, var(--main-color) 55%, black)' }} />
    {/* keycap top */}
    <rect x="2" y="2" width="36" height="32" rx="10" fill="url(#gk-cap)" />
    <rect x="3" y="3" width="34" height="30" rx="9" fill="none" stroke="white" strokeOpacity="0.28" />
    {/* g glyph */}
    <path
      d="M22.5 13.5h-5a4.5 4.5 0 0 0 0 9h5v-9Zm0 9v1.5a4 4 0 0 1-4 4h-3"
      fill="none"
      style={{ stroke: 'var(--bg-color)' }}
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* caret */}
    <rect className="logo-caret" x="26.5" y="11" width="3" height="14" rx="1.5" style={{ fill: 'var(--bg-color)' }} />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const iconSizes = { sm: 'w-7 h-7', md: 'w-9 h-9', lg: 'w-12 h-12' };
  const textSizes = { sm: 'text-lg', md: 'text-[1.35rem]', lg: 'text-3xl' };

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <BrandMark
        className={`${iconSizes[size]} shrink-0 drop-shadow-[0_6px_18px_var(--glow)] transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-rotate-6 group-hover:scale-105 group-active:scale-95`}
      />
      <div className="flex flex-col leading-none">
        <span
          className={`font-display ${textSizes[size]} font-bold tracking-[-0.04em] text-[var(--text-color)]`}
        >
          gok
          <span className="text-[var(--main-color)]">type</span>
        </span>
        {showTagline && (
          <span className="mt-1 hidden sm:block whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--sub-color)]">
            type with intent
          </span>
        )}
      </div>
    </div>
  );
};
