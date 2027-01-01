'use client';

import React from 'react';
import Link from 'next/link';
import { AlignLeft, Code2, Flag, Repeat, Type } from 'lucide-react';
import { LESSONS, STAGES, type Lesson, type Stage } from '@/lib/course/curriculum';
import { DAYS, dayAt, nextStep, stepProgress } from '@/lib/course/plan';
import { GOAL_WPM } from '@/lib/course/practice';
import { currentLesson, isUnlocked, openStage, starsFor, useProgress, type CourseProgress } from '@/lib/course/progress';
import { Fold } from '../Fold';
import { Footer } from '../Footer';
import { Header } from '../Header';
import { HeroDemo } from './HeroDemo';
import { Stars } from './Stars';

const ICONS = { drill: Repeat, words: Type, text: AlignLeft, code: Code2, check: Flag, intro: Type };

const Legend: React.FC<{ lesson: Lesson }> = ({ lesson }) => {
  if (lesson.keys[0] === ' ') return <>␣</>;
  if (lesson.keys[0] === '\n') return <>↵</>;
  if (lesson.kind === 'intro') return <>{lesson.keys.length > 3 ? '⇧' : lesson.keys.join(' ')}</>;
  const Icon = ICONS[lesson.kind];
  return <Icon className="h-6 w-6" strokeWidth={2} />;
};

const LessonCap: React.FC<{ lesson: Lesson; progress: CourseProgress | null; current: boolean }> = ({
  lesson,
  progress,
  current,
}) => {
  const stars = starsFor(progress, lesson.id);
  const unlocked = isUnlocked(progress, lesson);
  const body = (
    <>
      <span className="cap" data-state={current ? 'current' : stars > 0 ? 'done' : unlocked ? 'open' : 'locked'}>
        <Legend lesson={lesson} />
      </span>
      <span className="mt-2.5 block text-balance text-[15px] font-semibold leading-snug">{lesson.title}</span>
      {stars > 0 && <Stars count={stars} />}
    </>
  );
  return (
    <li>
      {unlocked ? (
        <Link href={`/lesson/${lesson.id}`} className="block rounded-xl">
          {body}
        </Link>
      ) : (
        <div className="text-[var(--sub-color)]" title="Pass the lesson before this one to open it">
          {body}
          <span className="sr-only">Locked</span>
        </div>
      )}
    </li>
  );
};

const StageRow: React.FC<{ stage: Stage; progress: CourseProgress | null; current: Lesson }> = ({ stage, progress, current }) => {
  const passed = stage.lessons.filter((l) => starsFor(progress, l.id) > 0).length;
  const reachable = stage.lessons.some((l) => isUnlocked(progress, l));
  return (
    <Fold
      id={stage.id}
      title={stage.title}
      summary={stage.summary}
      defaultOpen={stage.id === current.stageId}
      status={
        <span className="flex w-72 flex-col items-end gap-2">
          <span className="flex flex-wrap justify-end gap-[3px]" aria-hidden="true">
            {stage.lessons.map((l) => (
              <span key={l.id} className="mini" data-state={l.id === current.id ? 'current' : starsFor(progress, l.id) > 0 ? 'done' : undefined} />
            ))}
          </span>
          <span className="text-[15px] font-semibold">
            {passed} of {stage.lessons.length} passed
          </span>
        </span>
      }
    >
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(6.75rem,1fr))] gap-x-4 gap-y-6">
        {stage.lessons.map((l) => (
          <LessonCap key={l.id} lesson={l} progress={progress} current={l.id === current.id} />
        ))}
      </ol>
      {progress && !reachable && (
        <p className="mt-7 flex flex-wrap items-center gap-4">
          <Link href={`/lesson/${stage.lessons[0].id}`} onClick={() => openStage(stage.id)} className="btn-quiet">
            Start here
          </Link>
          <span className="text-[var(--sub-color)]">Already know the earlier keys? Skip straight to this stage.</span>
        </p>
      )}
    </Fold>
  );
};

/** The number row, one key a day. */
const Week: React.FC<{ progress: CourseProgress | null }> = ({ progress }) => {
  const next = progress && nextStep(progress);
  const begun = !!progress?.planStart;
  return (
    <section className="wrap py-14 sm:py-20" aria-labelledby="week-title">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <h2 id="week-title" className="section-title">
            Seven days towards {GOAL_WPM} words a minute
          </h2>
          <p className="mt-3 max-w-2xl text-pretty text-lg text-[var(--sub-color)]">
            About 45 minutes a day, in order. A one-minute check shows how far you have come.
          </p>
        </div>
        <Link href="/plan" className="btn-primary">
          {begun && next ? `Open day ${next.day}` : begun ? 'Open your plan' : 'See the plan'}
        </Link>
      </div>
      <ol className="mt-9 grid grid-cols-7 gap-1.5 sm:gap-x-4 sm:gap-y-6 md:grid-cols-4 lg:grid-cols-7">
        {DAYS.map((day, i) => {
          const done = !!progress && day.steps.every((_, s) => {
            const [d, t] = stepProgress(progress, i + 1, s);
            return d >= t;
          });
          return (
            <li key={day.title}>
              <span className="cap !h-14 !text-xl md:!h-24 md:!text-3xl" data-state={begun && next?.day === i + 1 ? 'current' : done ? 'done' : 'open'}>
                {i + 1}
              </span>
              <span className="mt-3 hidden text-balance font-semibold leading-snug md:block">{dayAt(i + 1).title}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export const CourseHome: React.FC = () => {
  const progress = useProgress();
  const lesson = currentLesson(progress);
  const passed = LESSONS.filter((l) => starsFor(progress, l.id) > 0).length;

  return (
    <div className="flex min-h-screen flex-col">
      <div className="field hero">
        <Header />
        <section className="wrap pt-6 sm:pt-8">
          <h1>
            Type code without looking down
          </h1>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-12 gap-y-5">
            <p className="max-w-xl text-lg leading-snug sm:text-xl">
              Start with two keys and follow the hands. {LESSONS.length} short lessons take you to brackets, operators and real code.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link href={`/lesson/${lesson.id}`} className="btn-primary !min-h-14 !px-7 !text-lg">
                {passed ? `Continue: ${lesson.title}` : lesson.number > 1 ? `Start: ${lesson.title}` : 'Start lesson 1'}
              </Link>
              <span className="font-semibold">{passed ? `${passed} of ${LESSONS.length} passed` : 'Free, no account'}</span>
            </div>
          </div>
          <div className="mx-auto mt-9 max-w-[64rem] sm:-mb-6">
            <HeroDemo />
          </div>
        </section>
      </div>

      <main className="flex-1">
        <Week progress={progress} />
        <section className="wrap pb-16" aria-labelledby="course-title">
          <h2 id="course-title" className="section-title mb-7">
            The course
          </h2>
          {STAGES.map((s) => (
            <StageRow key={s.id} stage={s} progress={progress} current={lesson} />
          ))}
        </section>
      </main>
      <Footer />
    </div>
  );
};
