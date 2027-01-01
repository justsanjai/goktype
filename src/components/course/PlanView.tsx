'use client';

import React from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { PASS_ACCURACY } from '@/lib/course/engine';
import { DAYS, dayAt, goalMet, nextStep, stepAction, stepProgress } from '@/lib/course/plan';
import { GOAL_WPM, PRACTICE, PRACTICE_IDS } from '@/lib/course/practice';
import { startPlan, useProgress, type CourseProgress } from '@/lib/course/progress';
import { Fold } from '../Fold';
import { Footer } from '../Footer';
import { Header } from '../Header';
import { Figures } from './Figures';

const Speeds: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const passed = progress.checks.filter((c) => c.accuracy >= PASS_ACCURACY);
  const best = Math.max(0, ...passed.map((c) => c.wpm));
  const figures: [string, string][] = [
    [progress.checks.length ? String(progress.checks[0].wpm) : '–', 'first check'],
    [best ? String(best) : '–', 'best check'],
    [String(GOAL_WPM), 'goal'],
  ];
  return (
    <Figures items={figures} />
  );
};

const DayRow: React.FC<{ n: number; progress: CourseProgress; today: number }> = ({ n, progress, today }) => {
  const day = dayAt(n);
  const steps = day.steps.map((step, i) => ({ step, count: stepProgress(progress, n, i) }));
  const left = steps.filter(({ count: [d, t] }) => d < t).length;
  const begun = !!progress.planStart;
  const isToday = n === today;
  return (
    <Fold
      title={day.title}
      summary={day.summary}
      defaultOpen={isToday}
      lead={
        <span className="w-14 shrink-0 self-start sm:w-16">
          <span className="cap !h-16 !text-2xl" data-state={!left ? 'done' : isToday && begun ? 'current' : 'open'}>
            {n}
          </span>
        </span>
      }
      status={<span className="text-[15px] font-semibold">{!left ? 'Done' : `${steps.length - left} of ${steps.length} steps done`}</span>}
    >
      <ol className="flex max-w-3xl flex-col gap-3 sm:ml-[5.5rem]">
        {steps.map(({ step, count: [d, t] }, i) => (
          <li key={i} className="flex items-center gap-3 text-[17px]">
            <span
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-md ${
                d >= t ? 'bg-[var(--brand)] text-[var(--brand-ink)]' : 'border-2 border-[var(--line-strong)]'
              }`}
            >
              {d >= t && <Check className="h-4 w-4" strokeWidth={3.5} aria-label="Done" />}
            </span>
            {step.title}
            {t > 1 && (
              <span className="ml-auto shrink-0 text-[15px] tabular-nums text-[var(--sub-color)]">
                {d} of {t} {step.kind === 'lessons' ? 'lessons' : 'rounds'}
              </span>
            )}
          </li>
        ))}
      </ol>
    </Fold>
  );
};

const Intro: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const next = nextStep(progress);
  const today = next?.day ?? 0;
  const begun = !!progress.planStart;
  const action = next && stepAction(progress, next);
  return (
    <>
      <div className="max-w-3xl">
        <h1 className="page-title">
          {!begun ? `Seven days towards ${GOAL_WPM} words a minute` : next ? `Day ${today}. ${dayAt(today).title}` : `You type ${GOAL_WPM} words a minute`}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">
          {!begun
            ? `Built for code: keywords, brackets, operators and naming styles. Set aside about 45 minutes a day. ${GOAL_WPM} in a week is a stretch, and longer is normal if you are new to touch typing, so the plan keeps adding days until you get there.`
            : goalMet(progress)
              ? 'Goal reached. The practice below will keep your speed where it is.'
              : 'Take a break of a few minutes whenever your hands feel tight. Tired practice teaches mistakes.'}
        </p>
        {action && (
          <Link href={action.href} onClick={startPlan} className="btn-primary mt-7 !min-h-14 !px-7 !text-lg">
            {begun ? `Continue: ${action.label}` : 'Start day 1'}
          </Link>
        )}
      </div>
      {begun && <Speeds progress={progress} />}
    </>
  );
};

const Days: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const today = nextStep(progress)?.day ?? 0;
  return (
    <>
      <section aria-labelledby="days-title">
        <h2 id="days-title" className="section-title mb-7">
          Day by day
        </h2>
        {Array.from({ length: Math.max(DAYS.length, today) }, (_, i) => (
          <DayRow key={i} n={i + 1} progress={progress} today={today} />
        ))}
      </section>

      <section className="pt-12" aria-labelledby="extra-title">
        <h2 id="extra-title" className="section-title">
          Extra practice
        </h2>
        <p className="mt-2 text-lg text-[var(--sub-color)]">Any time, in any order. The text is new every round.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {PRACTICE_IDS.map((id) => (
            <Link key={id} href={`/practice/${id}`} className="btn-quiet">
              {PRACTICE[id]}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
};

export const PlanView: React.FC = () => {
  const progress = useProgress();
  return (
    <div className="flex min-h-screen flex-col">
      <div className="field">
        <Header />
        <div className="wrap flex min-h-80 flex-wrap items-end justify-between gap-x-16 gap-y-9 pb-12 pt-8 sm:pb-14 sm:pt-12">
          {progress && <Intro progress={progress} />}
        </div>
      </div>
      <main className="wrap flex-1 py-14 sm:py-16">{progress && <Days progress={progress} />}</main>
      <Footer />
    </div>
  );
};
