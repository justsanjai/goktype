'use client';

import React, { useMemo } from 'react';
import type { Run } from '@/lib/course/engine';
import { layoutText } from '@/lib/course/parts';

type State = 'done' | 'missed' | 'now' | 'next';

const stateAt = (run: Run, i: number): State =>
  i === run.pos ? 'now' : i > run.pos ? 'next' : run.missed.has(i) ? 'missed' : 'done';

interface LessonTextProps {
  tiles: boolean;
  run: Run;
  /** Position of the marker that moves at the goal speed. */
  pace: number | null;
  /** Counts wrong presses, to replay the shake. */
  wrong: number;
}

/** What to type: big tiles for key drills, wrapped lines for words, a code block for code. */
export const LessonText: React.FC<LessonTextProps> = ({ tiles, run, pace, wrong }) => {
  const isCode = run.text.includes('\n');
  const ranges = useMemo(() => layoutText(run.text, tiles ? 9 : 42), [run.text, tiles]);
  const active = Math.max(0, ranges.findIndex(([, end]) => run.pos < end));
  const at = run.pos >= run.text.length ? ranges.length - 1 : active;

  if (tiles) {
    const [start, end] = ranges[at];
    // A space at the end of a screen is still typed, so it keeps its tile.
    return (
      <div key={start} className="fade-in flex justify-center gap-1.5 sm:gap-3.5 pb-3">
        {[...run.text.slice(start, end)].map((c, i) => {
          const state = stateAt(run, start + i);
          return (
            <span key={state === 'now' ? `now-${wrong}` : i} className={`tile ${state === 'now' && wrong ? 'wrong' : ''}`} data-state={state}>
              {c}
            </span>
          );
        })}
      </div>
    );
  }

  const visible = Math.min(ranges.length, isCode ? 4 : 3);
  const offset = Math.min(Math.max(0, at - 1), ranges.length - visible);
  const cols = Math.max(42, ...ranges.map(([a, b]) => b - a)) + (isCode ? 4 : 0);
  return (
    <div
      className={`mx-auto max-w-full overflow-hidden font-mono leading-[1.75] [font-variant-ligatures:none] ${
        isCode ? 'rounded-2xl border border-[var(--line)] bg-[var(--sub-alt-color)] px-4 py-2' : ''
      }`}
      style={{ fontSize: `min(1.45rem, 3.1dvh, calc((100vw - 4.5rem) / ${cols} / 0.6))`, width: `calc(${cols}ch + ${isCode ? '2.1rem' : '0px'})` }}
    >
      <div className="overflow-hidden" style={{ height: `${visible * 1.75}em` }}>
        <div
          className="transition-transform duration-300 ease-[var(--ease-out)]"
          style={{ transform: `translateY(-${offset * 1.75}em)` }}
        >
          {ranges.map(([start, end], line) => (
            <div key={start} className="flex h-[1.75em]">
              {isCode && (
                <span className="w-[4ch] shrink-0 select-none text-[var(--sub-color)] opacity-60" aria-hidden="true">
                  {line + 1}
                </span>
              )}
              <span>
                {[...run.text.slice(start, end)].map((c, i) => {
                  const state = stateAt(run, start + i);
                  const now = state === 'now';
                  return (
                    <span
                      key={now ? `now-${wrong}` : i}
                      className={`glyph ${now && wrong ? 'wrong inline-block leading-[1.4]' : ''}`}
                      data-state={state}
                      data-space={c === ' ' || undefined}
                      data-pace={start + i === pace || undefined}
                    >
                      {c === '\n' ? (now ? '↵' : ' ') : c}
                    </span>
                  );
                })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
