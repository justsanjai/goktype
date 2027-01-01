'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Award } from 'lucide-react';
import { GOOD_ACCURACY, PASS_ACCURACY, type Score } from '@/lib/course/engine';
import { lessonById, type Lesson } from '@/lib/course/curriculum';
import { progressNow, secondsToday } from '@/lib/course/progress';
import { useSettings } from '@/lib/storage/useSettings';
import { homeOf, type LessonOutcome } from './LessonPlayer';
import { Bar } from '../ui/Meter';
import { Segmented } from '../ui/Segmented';
import { Figures } from './Figures';
import { KeyMap } from './KeyMap';
import { Stars } from './Stars';
import { WordChart } from './WordChart';

interface LessonResultProps {
  lesson: Lesson;
  outcome: LessonOutcome;
  onRepeat: () => void;
}

const HEADLINES = ['Not yet. Slow down a little.', 'Passed', 'Accurate work', 'Excellent'];

function advice(score: Score, goal: number): string {
  if (score.accuracy < PASS_ACCURACY) return `You need ${PASS_ACCURACY}% accuracy to pass. Press each key only when you are sure of it.`;
  if (score.accuracy < GOOD_ACCURACY) return `Reach ${GOOD_ACCURACY}% accuracy for the second star.`;
  if (score.wpm < goal) return `Reach ${goal} words a minute for the third star.`;
  return 'Accurate and up to speed.';
}

function checkAdvice({ score, before }: LessonOutcome): string {
  if (score.accuracy < PASS_ACCURACY) return `Only ${score.accuracy}% of keys were right first time. Slow down: mistakes cost more time than careful typing.`;
  const { goal } = before;
  if (score.wpm >= goal) return `You reached ${goal}. Keep it there with a check every few days, or raise your goal in the plan.`;
  const first = before.checks[0];
  if (!first) return 'This is your starting point. Every later check is measured against it.';
  const gain = score.wpm - first.wpm;
  if (gain > 0) return `${gain} more than your first check. ${goal - score.wpm} to go.`;
  return 'Speed often dips while new finger habits form. Accuracy first, and it comes back higher.';
}

export const LessonResult: React.FC<LessonResultProps> = ({ lesson, outcome, onRepeat }) => {
  const { score, keys, words, next, verdict, milestones, rest } = outcome;
  const isCheck = !!lesson.seconds;
  const passed = score.stars > 0 || isCheck || !!verdict;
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

  const missed = Object.values(keys).some((s) => s.misses > 0);
  const [view, setView] = useState<'keys' | 'words'>(missed || !words.slowest.length ? 'keys' : 'words');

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

  const figures: [string, string][] = [
    [`${score.accuracy}%`, 'accuracy'],
    [String(score.wpm), 'words a minute'],
    ...(verdict || (lesson.keepBest && best) ? [] : [[String(lesson.goalWpm), 'speed goal'] as [string, string]]),
    ...(best ? [[String(best), newBest ? 'best before this' : 'your best'] as [string, string]] : []),
  ];
  const upcoming = lessonById(next.href.split('/').at(-1)!);
  const minutes = Math.floor(secondsToday(progressNow()) / 60);
  const { dailyMinutes } = useSettings();

  return (
    <section aria-live="polite" className="view-enter flex-1 overflow-y-auto">
      <div className="wrap grid min-h-full content-center gap-4 pb-8 pt-2 lg:grid-cols-[1fr_1.35fr] lg:grid-rows-[minmax(auto,52dvh)_auto]">
        <div className="flex flex-col items-center justify-center gap-7 rounded-[28px] bg-[var(--main-soft)] p-7 text-center sm:p-10 lg:row-span-2">
          {milestones.map((m) => (
            <p key={m.id} className="inline-flex items-center gap-2 rounded-full bg-[var(--done)] px-4 py-2 font-medium">
              <Award className="h-[18px] w-[18px]" aria-hidden="true" />
              Milestone: {m.title}
            </p>
          ))}
          {!isCheck && !verdict && <Stars count={score.stars} size="w-16 h-16" animate />}
          <div>
            <h2 className="title-lg">{verdict ? verdict.headline : isCheck ? `${score.wpm} words a minute` : newBest && lesson.keepBest ? 'New best' : score.accuracy === 100 && score.stars === 3 ? 'Perfect run' : HEADLINES[score.stars]}</h2>
            <p className="lead mx-auto mt-3 max-w-xl">{verdict ? verdict.message : isCheck ? checkAdvice(outcome) : advice(score, lesson.goalWpm)}</p>
          </div>
          <Figures className="justify-center" items={figures} />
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
        </div>

        <div className="card flex flex-col justify-center p-6 sm:p-8 lg:col-start-2">
          <div className="mb-5 flex min-h-11 items-center justify-between gap-4">
            <h3 className="title-sm">{view === 'words' ? 'Slowest words' : missed ? 'Keys to watch' : 'No key missed'}</h3>
            {words.slowest.length > 0 && (
              <Segmented
                label="What to show"
                value={view}
                onChange={setView}
                options={[
                  { value: 'words', label: 'Words' },
                  { value: 'keys', label: 'Keys' },
                ]}
              />
            )}
          </div>
          {view === 'words' ? <WordChart speeds={words} /> : <KeyMap keys={keys} />}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-start-2">
          <div className="card flex flex-col justify-center gap-3 p-6">
            <p className="flex items-baseline justify-between gap-3">
              <span className="title-sm">Today</span>
              <span className="text-[var(--sub-color)]">
                {minutes} of {dailyMinutes} minutes
              </span>
            </p>
            <Bar value={Math.min(1, minutes / dailyMinutes)} label="Practice today" />
            <p className="text-sm text-[var(--sub-color)]">
              {rest
                ? 'That was 25 minutes without a break. Look away from the screen and shake out your hands for a minute.'
                : minutes >= dailyMinutes
                  ? 'Goal reached for today.'
                  : 'Short sessions every day work better than one long one.'}
            </p>
          </div>
          <div className="card flex flex-col justify-center gap-1 p-6">
            <p className="text-sm text-[var(--sub-color)]">{passed ? 'Up next' : 'For the next try'}</p>
            <p className="title-sm">{passed ? (upcoming?.title ?? next.label.replace(/^(Next|Start): /, '')) : 'Accuracy before speed'}</p>
            <p className="text-sm text-[var(--sub-color)]">
              {passed ? (upcoming?.tip ?? 'A new round each time.') : 'Press each key only when you are sure of it. Speed follows by itself.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
