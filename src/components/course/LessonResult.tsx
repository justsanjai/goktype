'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { Lesson } from '@/lib/course/curriculum';
import { GOOD_ACCURACY, PASS_ACCURACY, type Score } from '@/lib/course/engine';
import { charName } from '@/lib/course/keyboard';
import { GOAL_WPM } from '@/lib/course/practice';
import { homeOf, type LessonOutcome } from './LessonPlayer';
import { Figures } from './Figures';
import { Stars } from './Stars';

interface LessonResultProps {
  lesson: Lesson;
  outcome: LessonOutcome;
  onRepeat: () => void;
}

const HEADLINES = ['Not yet. Slow down a little.', 'Passed', 'Accurate work', 'Perfect run'];

function advice(score: Score, goal: number): string {
  if (score.accuracy < PASS_ACCURACY) return `You need ${PASS_ACCURACY}% accuracy to pass. Press each key only when you are sure of it.`;
  if (score.accuracy < GOOD_ACCURACY) return `Reach ${GOOD_ACCURACY}% accuracy for the second star.`;
  if (score.wpm < goal) return `Reach ${goal} words a minute for the third star.`;
  return 'Accurate and up to speed.';
}

function checkAdvice({ score, before }: LessonOutcome): string {
  if (score.accuracy < PASS_ACCURACY) return `Only ${score.accuracy}% of keys were right first time. Slow down: mistakes cost more time than careful typing.`;
  if (score.wpm >= GOAL_WPM) return `You reached ${GOAL_WPM}. Keep it there with a check every few days.`;
  const first = before.checks[0];
  if (!first) return 'This is your starting point. Every later check is measured against it.';
  const gain = score.wpm - first.wpm;
  if (gain > 0) return `${gain} more than your first check. ${GOAL_WPM - score.wpm} to go.`;
  return 'Speed often dips while new finger habits form. Accuracy first, and it comes back higher.';
}

export const LessonResult: React.FC<LessonResultProps> = ({ lesson, outcome, onRepeat }) => {
  const { score, keys, next } = outcome;
  const isCheck = !!lesson.seconds;
  const passed = score.stars > 0 || isCheck;
  // The next plan step can be another round of this same practice, which a link would not restart.
  const again = next.href === `/practice/${lesson.id}`;
  const best = outcome.before.lessons[lesson.id]?.bestWpm ?? 0;
  const newBest = passed && best > 0 && score.wpm > best;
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

  const forward =
    passed &&
    (again ? (
      <button ref={setMain} onClick={onRepeat} className="btn-primary btn-lg">
        {next.label}
      </button>
    ) : (
      <Link ref={setMain} href={next.href} className="btn-primary btn-lg">
        {next.label}
      </Link>
    ));

  return (
    <section
      aria-live="polite"
      className="view-enter flex flex-1 flex-col items-center justify-center gap-9 overflow-y-auto px-6 py-8 text-center"
    >
      {!isCheck && <Stars count={score.stars} size="w-16 h-16" animate />}
      <div>
        <h2 className="title-xl">{isCheck ? `${score.wpm} words a minute` : newBest && lesson.keepBest ? 'New best' : HEADLINES[score.stars]}</h2>
        <p className="lead mt-3">{isCheck ? checkAdvice(outcome) : advice(score, lesson.goalWpm)}</p>
      </div>

      <Figures
        className="justify-center"
        items={[
          [`${score.accuracy}%`, 'accuracy'],
          [String(score.wpm), 'words a minute'],
          ...(lesson.keepBest && best ? [] : [[String(lesson.goalWpm), 'speed goal'] as [string, string]]),
          ...(best ? [[String(best), newBest ? 'best before this' : 'your best'] as [string, string]] : []),
        ]}
      />

      {missed.length > 0 && (
        <p className="flex flex-wrap items-center justify-center gap-2 text-[var(--sub-color)]">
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
        {!(passed && again) && (
          <button ref={passed ? undefined : setMain} onClick={onRepeat} className={`btn-lg ${passed ? 'btn-quiet' : 'btn-primary'}`}>
            Try again
          </button>
        )}
        {!passed && (
          <Link href={homeOf(lesson)} className="btn-quiet btn-lg">
            {lesson.number ? 'All lessons' : 'Back'}
          </Link>
        )}
      </div>
    </section>
  );
};
