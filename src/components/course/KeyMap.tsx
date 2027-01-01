'use client';

import React, { useState } from 'react';
import { KEYS, type Key } from '@/lib/course/keyboard';
import type { CourseProgress } from '@/lib/course/progress';

const U = 60;

/** Hits and misses for a physical key, counting its shifted character too. */
function keyTotals(p: CourseProgress, k: Key) {
  let hits = 0;
  let misses = 0;
  for (const c of [k.base, k.shift]) {
    const s = c && c.length === 1 ? p.keys[c] : undefined;
    if (!s) continue;
    hits += s.hits;
    misses += s.misses;
  }
  return { total: hits + misses, rate: hits + misses ? misses / (hits + misses) : 0 };
}

const nameOf = (k: Key) => (k.base === ' ' ? 'Space' : k.base.length > 1 || !k.base ? 'This key' : k.base.toUpperCase());

/** The keyboard, redder where keys are missed more often. Point at a key for its number. */
export const KeyMap: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const [over, setOver] = useState<Key | null>(null);
  const shown = over && keyTotals(progress, over);
  return (
    <div>
      <svg viewBox={`0 0 ${15 * U} ${5 * U}`} className="kb w-full" role="img" aria-label="Keyboard coloured by how often you miss each key" onPointerLeave={() => setOver(null)}>
        {KEYS.map((k) => {
          const { total, rate } = keyTotals(progress, k);
          // Full colour at 1 miss in 4: anything worse needs the same attention.
          const mix = Math.round(Math.min(1, rate * 4) * 85);
          return (
            <g key={k.code} opacity={total ? 1 : 0.5} onPointerEnter={() => setOver(k)}>
              <rect
                x={k.x * U + 3}
                y={k.row * U + 3}
                width={k.w * U - 6}
                height={U - 6}
                rx={11}
                fill={total ? `color-mix(in oklab, var(--error-color) ${mix}%, var(--sub-alt-color))` : 'var(--surface-strong)'}
              />
              {k.base.length === 1 && (
                <text x={(k.x + k.w / 2) * U} y={(k.row + 0.5) * U} className="kb-label">
                  {k.base}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <p className="mt-4 min-h-6 text-[var(--sub-color)]">
        {over && shown?.total
          ? `${nameOf(over)}: ${Math.round((1 - shown.rate) * 100)}% right first time`
          : over
            ? `${nameOf(over)}: not practised yet`
            : 'The redder a key, the more often you miss it.'}
      </p>
    </div>
  );
};
