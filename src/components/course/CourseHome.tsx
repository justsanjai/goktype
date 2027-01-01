'use client';

import React from 'react';
import Link from 'next/link';
import { AlignLeft, Code2, Flag, Lock, Repeat, Type } from 'lucide-react';
import { LESSONS, STAGES, type Lesson, type Stage } from '@/lib/course/curriculum';
import { currentLesson, isUnlocked, openStage, starsFor, useProgress, type CourseProgress } from '@/lib/course/progress';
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
  return <Icon className="h-6 w-6" strokeWidth={1.8} />;
};

const LessonCap: React.FC<{ lesson: Lesson; progress: CourseProgress | null; current: boolean }> = ({
  lesson,
  progress,
  current,
}) => {
  const stars = starsFor(progress, lesson.id);
  const unlocked = isUnlocked(progress, lesson);
  const state = current ? 'current' : stars > 0 ? 'done' : unlocked ? 'open' : 'locked';
  const body = (
    <>
      <span className="cap" data-state={state}>
        <Legend lesson={lesson} />
        {state === 'locked' && <Lock className="absolute right-2 top-2 h-3 w-3" aria-hidden="true" />}
      </span>
      <span className="mt-3 block text-[13px] leading-snug">
        <span className="text-[var(--sub-color)]">{lesson.number}. </span>
        {lesson.title}
      </span>
      {stars > 0 && <Stars count={stars} />}
    </>
  );
  return (
    <li>
      {unlocked ? (
        <Link href={`/lesson/${lesson.id}`} className="block rounded-2xl">
          {body}
        </Link>
      ) : (
        <div className="text-[var(--sub-color)]">
          {body}
          <span className="sr-only">Locked</span>
        </div>
      )}
    </li>
  );
};

const StageSection: React.FC<{ stage: Stage; index: number; progress: CourseProgress | null; currentId: string }> = ({
  stage,
  index,
  progress,
  currentId,
}) => {
  const passed = stage.lessons.filter((l) => starsFor(progress, l.id) > 0).length;
  const reachable = stage.lessons.some((l) => isUnlocked(progress, l));
  return (
    <section
      id={stage.id}
      aria-labelledby={`${stage.id}-title`}
      className="grid gap-8 border-t border-[var(--line)] py-12 md:grid-cols-[15rem_1fr] md:gap-12"
    >
      <div>
        <p className="text-sm text-[var(--sub-color)]">
          Stage {index + 1} of {STAGES.length}
        </p>
        <h2 id={`${stage.id}-title`} className="mt-1 text-2xl font-semibold tracking-tight">
          {stage.title}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--sub-color)]">{stage.summary}</p>
        {progress && !reachable ? (
          <Link href={`/lesson/${stage.lessons[0].id}`} onClick={() => openStage(stage.id)} className="btn-quiet mt-4">
            Start here
          </Link>
        ) : (
          <p className="mt-4 text-sm font-medium">
            {passed} of {stage.lessons.length} passed
          </p>
        )}
      </div>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(7.25rem,1fr))] gap-x-4 gap-y-7">
        {stage.lessons.map((l) => (
          <LessonCap key={l.id} lesson={l} progress={progress} current={l.id === currentId} />
        ))}
      </ol>
    </section>
  );
};

export const CourseHome: React.FC = () => {
  const progress = useProgress();
  const lesson = currentLesson(progress);
  const passed = LESSONS.filter((l) => starsFor(progress, l.id) > 0).length;
  const begun = passed > 0;

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center">
      <Header />
      <main className="w-full max-w-6xl px-5 sm:px-8">
        <section className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.25fr] lg:py-14">
          <div>
            <h1 className="text-balance text-[clamp(2.4rem,5.4vw,3.9rem)] font-semibold leading-[1.04] tracking-[-0.035em]">
              Learn to type like a programmer
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-[var(--sub-color)]">
              Start with two keys and follow the hands. {LESSONS.length} short lessons later you are typing brackets,
              operators and real code without looking down.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Link href={`/lesson/${lesson.id}`} className="btn-primary !px-6 !py-3.5 !text-base">
                {begun ? `Continue: ${lesson.title}` : lesson.number > 1 ? `Start: ${lesson.title}` : 'Start lesson 1'}
              </Link>
              <Link href="/plan" className="btn-quiet !px-6 !py-3.5 !text-base">
                {progress?.planStart ? 'Open your 7-day plan' : 'Follow the 7-day plan'}
              </Link>
              <span className="w-full text-sm text-[var(--sub-color)]">
                {begun ? `${passed} of ${LESSONS.length} lessons passed` : 'Free. No account needed.'}
              </span>
            </div>
          </div>
          <HeroDemo />
        </section>

        {STAGES.map((s, i) => (
          <StageSection key={s.id} stage={s} index={i} progress={progress} currentId={lesson.id} />
        ))}
      </main>
      <Footer />
    </div>
  );
};
