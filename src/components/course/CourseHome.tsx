'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { ChevronRight, Flame } from 'lucide-react';
import { COURSE, LESSONS, STAGES } from '@/lib/course/curriculum';
import { dayAt, nextStep, stepAction } from '@/lib/course/plan';
import { GOAL_WPM } from '@/lib/course/practice';
import { currentLesson, secondsToday, starsFor, streak, useProgress, weakKeys, type CourseProgress } from '@/lib/course/progress';
import { useSettings } from '@/lib/storage/useSettings';
import { Shell } from '../Shell';
import { Ring } from '../ui/Meter';
import { CourseBrowser } from './CourseBrowser';
import { HeroDemo } from './HeroDemo';

/** What a first visit sees. */
const Intro: React.FC = () => (
  <section className="wrap pt-12 text-center sm:pt-20">
    <h1 className="title-xl mx-auto max-w-4xl">Type code without looking down</h1>
    <p className="lead mx-auto mt-5 max-w-2xl">
      Start with two keys and follow the hands. {LESSONS.length} short lessons take you from the home row to real code, Git and the terminal.
    </p>
    <div className="mt-8 flex flex-wrap justify-center gap-3">
      <Link href={`/lesson/${LESSONS[0].id}`} className="btn-primary btn-lg">
        Start lesson 1
      </Link>
      <Link href="/plan" className="btn-quiet btn-lg">
        See the 7-day plan
      </Link>
    </div>
    <div className="stage card mx-auto mt-14 overflow-hidden px-4 pt-7 sm:px-12 sm:pt-10">
      <div className="mx-auto max-w-[54rem] sm:-mb-8">
        <HeroDemo />
      </div>
    </div>
  </section>
);

const SmallCard: React.FC<{ title: string; href: string; action: string; children: React.ReactNode }> = ({ title, href, action, children }) => (
  <Link href={href} className="card row-link group flex flex-col p-6">
    <h2 className="text-[15px] font-medium text-[var(--sub-color)]">{title}</h2>
    <div className="mt-2 flex-1">{children}</div>
    <span className="mt-5 flex items-center gap-0.5 font-medium text-[var(--main-color)]">
      {action}
      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </span>
  </Link>
);

/** What a returning learner sees: the next lesson, today's practice, and where the plan and their keys stand. */
const Today: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const { dailyMinutes } = useSettings();
  const lesson = currentLesson(progress);
  const stage = STAGES.find((s) => s.id === lesson.stageId)!;
  const minutes = Math.floor(secondsToday(progress) / 60);
  const days = streak(progress);
  const step = progress.planStart ? nextStep(progress) : null;
  const weak = weakKeys(progress);
  const last = progress.checks.at(-1);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="flex flex-col items-start justify-between gap-10 rounded-[28px] bg-[var(--main-soft)] p-7 sm:p-9 md:col-span-2">
        <div>
          <p className="font-medium text-[var(--main-color)]">
            Lesson {lesson.number} of {COURSE.length}, {stage.title.toLowerCase()}
          </p>
          <h1 className="title-lg mt-2">{lesson.title}</h1>
          <p className="lead mt-3 max-w-md">{lesson.tip}</p>
        </div>
        <Link href={`/lesson/${lesson.id}`} className="btn-primary btn-lg">
          {starsFor(progress, lesson.id) ? 'Practise again' : 'Continue'}
        </Link>
      </div>

      <div className="card flex flex-col items-center justify-center gap-5 p-7 text-center">
        <Ring value={minutes / dailyMinutes} label={`${minutes} of ${dailyMinutes} minutes practised today`} size={148}>
          <span>
            <span className="figure block text-4xl">{minutes}</span>
            <span className="mt-1 block text-sm text-[var(--sub-color)]">of {dailyMinutes} min</span>
          </span>
        </Ring>
        <p className="flex items-center gap-1.5 font-medium">
          <Flame className="h-5 w-5 text-[var(--main-color)]" aria-hidden="true" />
          {days ? `${days} ${days === 1 ? 'day' : 'days'} in a row` : 'Practise today to start a streak'}
        </p>
      </div>

      <SmallCard title={step ? `Plan, day ${step.day}` : '7-day plan'} href={step ? step.href : '/plan'} action={step ? 'Next step' : 'Open the plan'}>
        <p className="title-sm">{step ? stepAction(progress, step).label : progress.planStart ? 'All seven days done' : `Work towards ${GOAL_WPM} words a minute`}</p>
        {step && <p className="mt-1 text-[var(--sub-color)]">{dayAt(step.day).title}</p>}
      </SmallCard>

      <SmallCard title="Slow and missed keys" href="/practice/keys" action="Practise them">
        {weak.length ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {weak.map((k) => (
              <span key={k} className="cap !h-10 !w-10">
                {k}
              </span>
            ))}
          </div>
        ) : (
          <p className="title-sm">None right now</p>
        )}
      </SmallCard>

      <SmallCard title="One-minute check" href="/practice/check" action={last ? 'Check again' : 'Measure your speed'}>
        {last ? (
          <p>
            <span className="figure text-4xl">{last.wpm}</span>
            <span className="ml-2 text-[var(--sub-color)]">words a minute, {last.accuracy}% accurate</span>
          </p>
        ) : (
          <p className="title-sm">See where you start from</p>
        )}
      </SmallCard>
    </div>
  );
};

export const CourseHome: React.FC = () => {
  const progress = useProgress();

  // Set before the first paint by the script in the layout. Kept right after a first lesson, or a reset.
  const returning = !!progress && (!!progress.planStart || Object.keys(progress.lessons).length > 0);
  useEffect(() => {
    if (!progress) return;
    document.documentElement.toggleAttribute('data-returning', returning);
  }, [progress, returning]);

  return (
    <Shell>
      {/* Both are in the page, and the style sheet shows one: the server cannot know which. */}
      {(!progress || !returning) && (
        <div className="first-visit">
          <Intro />
        </div>
      )}
      {(!progress || returning) && (
        <div className="returning wrap min-h-[38rem] pt-6 sm:pt-10">{progress && <Today progress={progress} />}</div>
      )}
      <CourseBrowser progress={progress} />
    </Shell>
  );
};
