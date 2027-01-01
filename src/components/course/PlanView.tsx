'use client';

import React from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { PASS_ACCURACY } from '@/lib/course/engine';
import { DAYS, dayAt, goalMet, nextStep, stepAction, stepProgress } from '@/lib/course/plan';
import { GOAL_WPM, PRACTICE, PRACTICE_IDS } from '@/lib/course/practice';
import { startPlan, useProgress, type CourseProgress } from '@/lib/course/progress';
import { Footer } from '../Footer';
import { Header } from '../Header';

const Speeds: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const passed = progress.checks.filter((c) => c.accuracy >= PASS_ACCURACY);
  const best = Math.max(0, ...passed.map((c) => c.wpm));
  const figures: [string, string][] = [
    [progress.checks.length ? String(progress.checks[0].wpm) : '–', 'first check'],
    [best ? String(best) : '–', 'best check'],
    [String(GOAL_WPM), 'goal'],
  ];
  return (
    <dl className="flex gap-10 sm:gap-14">
      {figures.map(([value, label]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-sm text-[var(--sub-color)]">{label}</dt>
          <dd className="text-4xl font-semibold tracking-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

const DayRow: React.FC<{ n: number; progress: CourseProgress; today: number }> = ({ n, progress, today }) => {
  const day = dayAt(n);
  const steps = day.steps.map((step, i) => ({ step, count: stepProgress(progress, n, i) }));
  const done = steps.every(({ count: [d, t] }) => d >= t);
  const isToday = n === today;
  return (
    <li className="grid gap-4 border-t border-[var(--line)] py-8 md:grid-cols-[17rem_1fr] md:gap-12" aria-current={isToday ? 'step' : undefined}>
      <div>
        <p className={`text-sm ${isToday ? 'font-semibold text-[var(--main-color)]' : 'text-[var(--sub-color)]'}`}>
          Day {n}
          {done ? ', done' : isToday && progress.planStart ? ', now' : ''}
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">{day.title}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--sub-color)]">{day.summary}</p>
      </div>
      <ol className="flex flex-col gap-2.5 md:pt-6">
        {steps.map(({ step, count: [d, t] }, i) => (
          <li key={i} className="flex items-center gap-3">
            <span
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                d >= t ? 'bg-[var(--good)] text-white' : 'border border-[var(--line-strong)]'
              }`}
            >
              {d >= t && <Check className="h-4 w-4" strokeWidth={3} aria-label="Done" />}
            </span>
            {step.title}
            {t > 1 && (
              <span className="ml-auto text-sm tabular-nums text-[var(--sub-color)]">
                {d} of {t} {step.kind === 'lessons' ? 'lessons' : 'rounds'}
              </span>
            )}
          </li>
        ))}
      </ol>
    </li>
  );
};

const Loaded: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const next = nextStep(progress);
  const today = next?.day ?? 0;
  const begun = !!progress.planStart;
  const action = next && stepAction(progress, next);

  return (
    <>
      <section className="flex flex-col gap-8 pb-12">
        <div>
          <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            {!begun ? `Seven days towards ${GOAL_WPM} words a minute` : next ? `Day ${today}. ${dayAt(today).title}` : `You type ${GOAL_WPM} words a minute`}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--sub-color)]">
            {!begun
              ? `Built for code: keywords, brackets, operators and naming styles. Set aside about 45 minutes a day. ${GOAL_WPM} in a week is a stretch, and longer is normal if you are new to touch typing, so the plan keeps adding days until you get there.`
              : goalMet(progress)
                ? 'Goal reached. The practice below will keep your speed where it is.'
                : 'Take a break of a few minutes whenever your hands feel tight. Tired practice teaches mistakes.'}
          </p>
        </div>
        {begun && <Speeds progress={progress} />}
        {action && (
          <div>
            <Link href={action.href} onClick={startPlan} className="btn-primary !px-6 !py-3.5 !text-base">
              {begun ? `Continue: ${action.label}` : 'Start day 1'}
            </Link>
          </div>
        )}
      </section>

      <ol>
        {Array.from({ length: Math.max(DAYS.length, today) }, (_, i) => (
          <DayRow key={i} n={i + 1} progress={progress} today={today} />
        ))}
      </ol>

      <section className="border-t border-[var(--line)] py-10">
        <h2 className="text-xl font-semibold">Extra practice</h2>
        <p className="mt-1 text-[var(--sub-color)]">Any time, in any order. The text is new every round.</p>
        <div className="mt-5 flex flex-wrap gap-3">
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
    <div className="relative z-10 flex min-h-screen flex-col items-center">
      <Header />
      <main className="w-full max-w-6xl flex-1 px-5 pt-10 sm:px-8">{progress && <Loaded progress={progress} />}</main>
      <Footer />
    </div>
  );
};
