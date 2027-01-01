import React from 'react';
import type { WordSpeeds } from '@/lib/course/engine';

/** The words that held a lesson back, against the average of all of them. */
export const WordChart: React.FC<{ speeds: WordSpeeds }> = ({ speeds: { slowest, average } }) => (
  <div>
    <ul className="grid gap-x-5 gap-y-3.5 [grid-template-columns:fit-content(45%)_1fr_auto]">
      {slowest.map(({ word, wpm }) => (
        <li key={word} className="col-span-3 grid grid-cols-subgrid items-center">
          <span className="truncate font-mono">{word}</span>
          <span className="relative h-5" aria-hidden="true">
            <span className="absolute inset-y-0 left-0 rounded-r-[4px] bg-[var(--main-color)]" style={{ width: `${(wpm / average) * 88}%` }} />
            <span className="absolute -inset-y-[7px] left-[88%] border-l-2 border-dashed border-[var(--line-strong)]" />
          </span>
          <span className="figure min-w-8 text-right text-lg tabular-nums">{wpm}</span>
        </li>
      ))}
    </ul>
    <p className="mt-5 text-[var(--sub-color)]">Words a minute for each word typed without a slip. The dashed line is your average here, {average}.</p>
  </div>
);
