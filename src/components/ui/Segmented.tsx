'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
  title?: string;
}

interface SegmentedProps<T extends string | number> {
  options: SegmentedOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  ariaLabel?: string;
}

/**
 * Segmented control with a sliding highlight that glides between options.
 */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  size = 'md',
  ariaLabel,
}: SegmentedProps<T>) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      const idx = options.findIndex((o) => o.value === value);
      const el = wrap.children[idx + 1] as HTMLElement | undefined; // +1 skips the pill
      if (idx < 0 || !el) {
        setPill(null);
        return;
      }
      setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [value, options]);

  const pad = size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]';

  return (
    <div ref={wrapRef} role="radiogroup" aria-label={ariaLabel} className="relative flex items-center">
      <span
        aria-hidden="true"
        className="absolute top-0 bottom-0 rounded-[10px] bg-[var(--main-soft)] ring-1 ring-inset ring-[var(--main-color)]/20 transition-[transform,width,opacity] duration-300 ease-[var(--ease-out)]"
        style={{
          width: pill?.w ?? 0,
          transform: `translateX(${pill?.x ?? 0}px)`,
          opacity: pill ? 1 : 0,
        }}
      />
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            role="radio"
            aria-checked={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`relative z-10 flex items-center gap-1.5 rounded-[10px] font-medium transition-colors duration-200 active:scale-[0.96] ${pad} ${
              active
                ? 'text-[var(--main-color)]'
                : 'text-[var(--sub-color)] hover:text-[var(--text-color)]'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
