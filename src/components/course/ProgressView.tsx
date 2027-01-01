'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LESSONS } from '@/lib/course/curriculum';
import { KEYS, type Key } from '@/lib/course/keyboard';
import { resetProgress, slowness, starsFor, streak, useProgress, weakKeys, type CourseProgress } from '@/lib/course/progress';
import { Footer } from '../Footer';
import { Header } from '../Header';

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

const KeyMap: React.FC<{ progress: CourseProgress }> = ({ progress }) => (
  <svg viewBox={`-20 -20 ${15 * U + 40} ${5 * U + 40}`} className="kb w-full" role="img" aria-label="Keyboard coloured by how often you miss each key">
    <rect x={-18} y={-18} width={15 * U + 36} height={5 * U + 36} rx={18} className="kb-case" />
    {KEYS.map((k) => {
      const { total, rate } = keyTotals(progress, k);
      // Full colour at 1 miss in 4: anything worse needs the same attention.
      const mix = Math.round(Math.min(1, rate * 4) * 85);
      return (
        <g key={k.code} opacity={total ? 1 : 0.45}>
          <title>{total ? `${k.base === ' ' ? 'Space' : k.base}: ${Math.round((1 - rate) * 100)}% accurate` : 'Not practised yet'}</title>
          <rect
            x={k.x * U + 3}
            y={k.row * U + 3}
            width={k.w * U - 6}
            height={U - 6}
            rx={7}
            className="kb-key"
            style={total ? { fill: `color-mix(in oklab, var(--error-color) ${mix}%, var(--sub-alt-color))` } : undefined}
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
);

const Loaded: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const [confirming, setConfirming] = useState(false);
  const passed = LESSONS.filter((l) => starsFor(progress, l.id) > 0).length;
  const stars = LESSONS.reduce((n, l) => n + starsFor(progress, l.id), 0);
  const minutes = Math.round(Object.values(progress.days).reduce((a, b) => a + b, 0) / 60);
  const best = Math.max(0, ...Object.values(progress.lessons).map((l) => l.bestWpm));
  const days = streak(progress);
  const weak = weakKeys(progress);

  const stats: [string, string][] = [
    [`${passed}/${LESSONS.length}`, 'lessons passed'],
    [`${stars}`, 'stars'],
    [`${days}`, days === 1 ? 'day in a row' : 'days in a row'],
    [`${minutes}`, 'minutes practised'],
    [`${best}`, 'best lesson speed'],
  ];

  return (
    <>
      <dl className="flex flex-wrap gap-x-12 gap-y-6">
        {stats.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm text-[var(--sub-color)]">{label}</dt>
            <dd className="text-4xl font-semibold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="grid items-start gap-8 lg:grid-cols-[1.9fr_1fr]">
        <div>
          <h2 className="text-xl font-semibold">Your keys</h2>
          <p className="mb-4 mt-1 text-[var(--sub-color)]">The redder a key, the more often you miss it.</p>
          <KeyMap progress={progress} />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Slow and missed keys</h2>
          {weak.length ? (
            <>
              <ul className="my-4 flex flex-col gap-2">
                {weak.map((c) => {
                  const s = progress.keys[c];
                  const slow = Math.round((slowness(progress, c) - 1) * 100);
                  return (
                    <li key={c} className="flex items-center gap-3">
                      <span className="kbd !text-base">{c}</span>
                      <span className="text-[var(--sub-color)]">{Math.round((s.hits / (s.hits + s.misses)) * 100)}% accurate{slow >= 20 && `, ${slow}% slower than your average`}</span>
                    </li>
                  );
                })}
              </ul>
              <Link href="/practice/keys" className="btn-primary">
                Practise these keys
              </Link>
            </>
          ) : (
            <p className="mt-2 text-[var(--sub-color)]">
              {passed ? 'None right now. Keep going.' : 'Take a lesson and the keys you miss most will show up here.'}
            </p>
          )}
        </div>
      </section>

      <section className="border-t border-[var(--line)] pt-6 text-sm text-[var(--sub-color)]">
        <p>Your progress is saved in this browser only.</p>
        {confirming ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-[var(--text-color)]">Erase all lesson progress? This can&apos;t be undone.</span>
            <button
              className="btn-quiet !text-[var(--error-color)]"
              onClick={() => {
                resetProgress();
                setConfirming(false);
              }}
            >
              Erase progress
            </button>
            <button className="btn-quiet" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </div>
        ) : (
          <button className="mt-2 underline underline-offset-4 hover:text-[var(--text-color)]" onClick={() => setConfirming(true)}>
            Erase lesson progress
          </button>
        )}
      </section>
    </>
  );
};

export const ProgressView: React.FC = () => {
  const progress = useProgress();
  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center">
      <Header />
      <main className="flex w-full max-w-6xl flex-1 flex-col gap-12 px-5 py-10 sm:px-8">
        <h1 className="text-4xl font-semibold tracking-tight">Your progress</h1>
        {progress && <Loaded progress={progress} />}
      </main>
      <Footer />
    </div>
  );
};
