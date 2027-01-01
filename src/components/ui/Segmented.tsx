'use client';

import React from 'react';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
}

interface SegmentedProps<T extends string | number> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

/** One choice out of a few, side by side. */
export function Segmented<T extends string | number>({ options, value, onChange, label, className = '' }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex max-w-full rounded-full bg-[var(--surface-strong)] p-1 ${className}`}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`flex min-h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[15px] font-medium transition-colors ${
            o.value === value
              ? 'bg-[var(--bg-color)] text-[var(--text-color)] shadow-sm'
              : 'text-[var(--sub-color)] hover:text-[var(--text-color)]'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
