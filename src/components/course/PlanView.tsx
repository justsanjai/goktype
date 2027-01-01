'use client';

import React from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { PASS_ACCURACY } from '@/lib/course/engine';
import { DAYS, dayAt, goalMet, nextStep, stepAction, stepProgress } from '@/lib/course/plan';
import { GOAL_WPM } from '@/lib/course/practice';
import { dayLabel, startPlan, useProgress, type CourseProgress } from '@/lib/course/progress';
import { Fold } from '../Fold';
import { PageTitle, Shell } from '../Shell';
import { Figures } from './Figures';
import { SpeedChart } from '../ui/SpeedChart';

const Steps: React.FC<{ n: number; progress: CourseProgress }> = ({ n, progress }) => (
  <ol className="divide-y divide-[var(--line)]">
    {dayAt(n).steps.map((step, i) => {
      const [done, total] = stepProgress(progress, n, i);
      return (
        <li key={i} className="flex min-h-14 items-center gap-3.5 py-2">
          <span
            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
              done >= total ? 'bg-[var(--main-color)] text-[var(--on-main)]' : 'shadow-[inset_0_0_0_1.5px_var(--line-strong)]'
            }`}
          >
            {done >= total && <Check className="h-4 w-4" strokeWidth={3} aria-label="Done" />}
          </span>
          <span className="min-w-0 flex-1">{step.title}</span>
          {total > 1 && (
            <span className="shrink-0 text-sm tabular-nums text-[var(--sub-color)]">
              {done} of {total} {step.kind === 'lessons' ? 'lessons' : 'rounds'}
            </span>
          )}
        </li>
      );
    })}
  </ol>
);

const DayRow: React.FC<{ n: number; progress: CourseProgress; today: number }> = ({ n, progress, today }) => {
  const day = dayAt(n);
  const left = day.steps.filter((_, i) => {
    const [done, total] = stepProgress(progress, n, i);
    return done < total;
  }).length;
  return (
    <Fold
      title={day.title}
      summary={day.summary}
      defaultOpen={n === today && !progress.planStart}
      lead={
        <span className="cap self-start" data-state={!left ? 'done' : n === today && progress.planStart ? 'current' : undefined}>
          {n}
        </span>
      }
      status={left ? `${day.steps.length} steps` : 'Done'}
    >
      <div className="max-w-2xl sm:pl-[4.25rem]">
        <Steps n={n} progress={progress} />
      </div>
    </Fold>
  );
};

const NotStarted: React.FC<{ progress: CourseProgress }> = ({ progress }) => (
  <PageTitle
    title={`Seven days towards ${GOAL_WPM} words a minute`}
    lead={`About 45 minutes a day, built for code. ${GOAL_WPM} in a week is a stretch, and longer is normal if you are new to touch typing, so the plan keeps adding days until you get there.`}
  >
    <Link href={nextStep(progress)?.href ?? '/'} onClick={startPlan} className="btn-primary btn-lg">
      Start day 1
    </Link>
  </PageTitle>
);

const Started: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const next = nextStep(progress);
  const action = next && stepAction(progress, next);
  const best = Math.max(0, ...progress.checks.filter((c) => c.accuracy >= PASS_ACCURACY).map((c) => c.wpm));
  return (
    <>
      <PageTitle
        title={next ? `Day ${next.day}. ${dayAt(next.day).title}` : `You type ${GOAL_WPM} words a minute`}
        lead={
          goalMet(progress)
            ? 'Goal reached. A little practice most days will keep your speed where it is.'
            : 'Take a few minutes off whenever your hands feel tight. Tired practice teaches mistakes.'
        }
      />
      <div className="mb-8 grid gap-4 lg:grid-cols-2">
        {next && action && (
          <div className="card flex flex-col justify-between gap-8 p-6 sm:p-8">
            <div>
              <h2 className="title-sm mb-2">Today</h2>
              <Steps n={next.day} progress={progress} />
            </div>
            <Link href={action.href} className="btn-primary btn-lg max-w-full self-start !whitespace-normal text-center">
              Continue: {action.label}
            </Link>
          </div>
        )}
        <div className="card flex flex-col justify-center gap-7 p-6 sm:p-8">
          <Figures
            items={[
              [progress.checks.length ? String(progress.checks[0].wpm) : '–', 'first check'],
              [best ? String(best) : '–', 'best check'],
              [String(GOAL_WPM), 'goal'],
            ]}
          />
          {progress.checks.length > 1 ? (
            <SpeedChart
              label="Words a minute in each one-minute check"
              goal={GOAL_WPM}
              points={progress.checks.slice(-30).map((c) => ({ when: dayLabel(c.day), wpm: c.wpm, accuracy: c.accuracy }))}
            />
          ) : (
            <p className="text-[var(--sub-color)]">Words a minute in a one-minute check. Your line towards {GOAL_WPM} starts after the second one.</p>
          )}
        </div>
      </div>
    </>
  );
};

export const PlanView: React.FC = () => {
  const progress = useProgress();
  const today = progress ? (nextStep(progress)?.day ?? 0) : 1;
  return (
    <Shell>
      <div className="wrap">
        <div className="min-h-64">{progress && (progress.planStart ? <Started progress={progress} /> : <NotStarted progress={progress} />)}</div>
        {progress && (
          <section aria-label="Every day">
            <ol className="rows">
              {Array.from({ length: Math.max(DAYS.length, today) }, (_, i) => (
                <DayRow key={i} n={i + 1} progress={progress} today={today} />
              ))}
            </ol>
          </section>
        )}
      </div>
    </Shell>
  );
};
