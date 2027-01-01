'use client';

import React, { useState } from 'react';
import { fingerLabel } from '@/lib/course/keyboard';
import { byFinger, type CourseProgress, type FingerStat } from '@/lib/course/progress';

/** Too few presses say nothing about a finger. */
const ENOUGH = 20;

const nameOf = (finger: FingerStat['finger']) => {
  const name = finger.split('-')[1];
  return name === 'pinky' ? 'Little' : name[0].toUpperCase() + name.slice(1);
};
const sentence = ({ finger, presses, missed, ms }: FingerStat) => {
  const label = fingerLabel(finger);
  const who = label[0].toUpperCase() + label.slice(1);
  if (presses < ENOUGH) return `${who}: not enough practice yet`;
  return `${who}: misses ${missed.toFixed(1)} keys in 100${ms ? `, ${ms} milliseconds a letter` : ''}`;
};

/** Misses in every 100 keys, one column for each finger in the order they lie on the keyboard. */
export const FingerChart: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const [over, setOver] = useState<FingerStat | null>(null);
  const stats = byFinger(progress);
  const max = Math.max(5, ...stats.filter((s) => s.presses >= ENOUGH).map((s) => s.missed));
  const worst = stats.filter((s) => s.presses >= ENOUGH && s.missed > 0).sort((a, b) => b.missed - a.missed)[0];
  return (
    <div>
      <div className="grid grid-cols-2 gap-4 sm:gap-10" onPointerLeave={() => setOver(null)}>
        {(['left', 'right'] as const).map((hand) => (
          <section key={hand} aria-label={`${hand} hand`}>
            <ol className="grid h-52 grid-cols-4 gap-1.5 border-b border-[var(--line-strong)] sm:gap-3">
              {stats
                .filter((s) => s.finger.startsWith(hand))
                .map((s) => (
                  <li key={s.finger} className="flex flex-col items-center justify-end" onPointerEnter={() => setOver(s)}>
                    <span className="sr-only">{sentence(s)}</span>
                    <span className="mb-1.5 text-sm tabular-nums" aria-hidden="true">
                      {s.presses >= ENOUGH ? s.missed.toFixed(1) : '–'}
                    </span>
                    <span
                      className="w-full max-w-12 rounded-t-[4px] bg-[var(--main-color)] transition-opacity"
                      style={{ height: `${s.presses >= ENOUGH ? (s.missed / max) * 78 : 0}%`, opacity: over && over !== s ? 0.45 : 1 }}
                    />
                  </li>
                ))}
            </ol>
            <div className="mt-2 grid grid-cols-4 text-center text-[11px] text-[var(--sub-color)] sm:gap-3 sm:text-sm" aria-hidden="true">
              {stats
                .filter((s) => s.finger.startsWith(hand))
                .map((s) => (
                  <span key={s.finger}>{nameOf(s.finger)}</span>
                ))}
            </div>
            <p className="mt-1 text-center text-sm font-medium" aria-hidden="true">
              {hand === 'left' ? 'Left hand' : 'Right hand'}
            </p>
          </section>
        ))}
      </div>
      <p className="mt-5 min-h-6 text-[var(--sub-color)]">
        {over ? sentence(over) : worst ? `Keys missed in every 100. Your ${fingerLabel(worst.finger)} misses most.` : 'Keys missed in every 100, for each finger.'}
      </p>
    </div>
  );
};
