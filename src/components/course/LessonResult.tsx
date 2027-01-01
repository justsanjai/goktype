'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { Lesson } from '@/lib/course/curriculum';
import { GOOD_ACCURACY, PASS_ACCURACY, type KeyStat, type Score } from '@/lib/course/engine';
import { charName } from '@/lib/course/keyboard';
import { Stars } from './Stars';

interface LessonResultProps {
  lesson: Lesson;
  score: Score;
  keys: Record<string, KeyStat>;
  next?: Lesson;
  onRepeat: () => void;
}

const HEADLINES = ['Not yet. Slow down a little.', 'Passed', 'Accurate work', 'Perfect run'];

function advice(score: Score, goal: number): string {
  if (score.accuracy < PASS_ACCURACY) return `You need ${PASS_ACCURACY}% accuracy to pass. Press each key only when you are sure of it.`;
  if (score.accuracy < GOOD_ACCURACY) return `Reach ${GOOD_ACCURACY}% accuracy for the second star.`;
  if (score.wpm < goal) return `Reach ${goal} words a minute for the third star.`;
  return 'Accurate and up to speed.';
}

export const LessonResult: React.FC<LessonResultProps> = ({ lesson, score, keys, next, onRepeat }) => {
  const passed = score.stars > 0;
  const mainRef = useRef<HTMLElement | null>(null);

  // Wait before taking focus, so the last keys of a fast finish do not press the button.
  useEffect(() => {
    const t = setTimeout(() => mainRef.current?.focus({ preventScroll: true }), 700);
    return () => clearTimeout(t);
  }, []);
  const setMain = (el: HTMLElement | null) => {
    mainRef.current = el;
  };

  const missed = Object.entries(keys)
    .filter(([, s]) => s.misses > 0)
    .sort(([, a], [, b]) => b.misses - a.misses)
    .slice(0, 6);

  const forward = passed && (
    <Link ref={setMain} href={next ? `/lesson/${next.id}` : lesson.number ? '/' : '/progress'} className="btn-primary">
      {next ? `Next: ${next.title}` : lesson.number ? 'Back to the course' : 'See your progress'}
    </Link>
  );

  return (
    <section
      aria-live="polite"
      className="view-enter flex flex-1 flex-col items-center justify-center gap-7 overflow-y-auto px-6 py-8 text-center"
    >
      <Stars count={score.stars} size="w-14 h-14" animate />
      <div>
        <h2 className="text-3xl font-semibold tracking-tight">{HEADLINES[score.stars]}</h2>
        <p className="mt-2 text-[var(--sub-color)]">{advice(score, lesson.goalWpm)}</p>
      </div>

      <dl className="flex gap-10 sm:gap-16">
        {[
          ['Accuracy', `${score.accuracy}%`],
          ['Words a minute', String(score.wpm)],
          ['Speed goal', String(lesson.goalWpm)],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm text-[var(--sub-color)]">{label}</dt>
            <dd className="text-4xl font-semibold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>

      {missed.length > 0 && (
        <p className="flex flex-wrap items-center justify-center gap-2 text-sm text-[var(--sub-color)]">
          Keys to watch
          {missed.map(([c, s]) => (
            <span key={c} className="kbd !text-base" title={`Missed ${s.misses} of ${s.hits + s.misses}`}>
              {charName(c)}
            </span>
          ))}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        {forward}
        <button ref={passed ? undefined : setMain} onClick={onRepeat} className={passed ? 'btn-quiet' : 'btn-primary'}>
          Try again
        </button>
        {!passed && (
          <Link href="/" className="btn-quiet">
            All lessons
          </Link>
        )}
      </div>
    </section>
  );
};
