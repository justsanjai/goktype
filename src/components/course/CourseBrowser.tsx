'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Check, LockKeyhole } from 'lucide-react';
import { COURSE_STAGES, STAGES, TOPIC_STAGES, type Lesson, type Stage } from '@/lib/course/curriculum';
import { strokeFor } from '@/lib/course/keyboard';
import { lessonParts } from '@/lib/course/parts';
import { currentLesson, isUnlocked, openStage, starsFor, type CourseProgress } from '@/lib/course/progress';
import { Bar } from '../ui/Meter';
import { Board } from './Board';
import { KIND, LessonCap } from './LessonCap';
import { Stars } from './Stars';

const passedIn = (stage: Stage, p: CourseProgress | null) => stage.lessons.filter((l) => starsFor(p, l.id) > 0).length;

const LessonRow: React.FC<{ lesson: Lesson; progress: CourseProgress | null; current: boolean }> = ({ lesson, progress, current }) => {
  const stars = starsFor(progress, lesson.id);
  const unlocked = isUnlocked(progress, lesson);
  const wpm = progress?.lessons[lesson.id]?.bestWpm;
  const body = (
    <>
      <LessonCap lesson={lesson} state={current ? 'current' : stars ? 'done' : unlocked ? undefined : 'locked'} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{lesson.title}</span>
        <span className="block truncate text-sm text-[var(--sub-color)]">
          {lesson.lang && lesson.lang !== lesson.title ? lesson.lang : KIND[lesson.kind]}
          {!!wpm && `, best ${wpm} wpm`}
        </span>
      </span>
      {stars > 0 ? <Stars count={stars} /> : !unlocked && <LockKeyhole className="h-4 w-4 shrink-0 text-[var(--sub-color)] opacity-60" aria-label="Locked" />}
    </>
  );
  const look = 'flex items-center gap-4 rounded-2xl px-3 py-2.5';
  return (
    <li>
      {unlocked ? (
        <Link href={`/lesson/${lesson.id}`} className={`row-link ${look}`}>
          {body}
        </Link>
      ) : (
        <div className={`${look} text-[var(--sub-color)]`} title="Pass the lesson before this one to open it">
          {body}
        </div>
      )}
    </li>
  );
};

/** The stages down one side, and the lessons of the chosen stage beside them. */
/** Beside the long list of stages: the keys a stage teaches, or the text of its next lesson. */
const StagePreview: React.FC<{ stage: Stage; progress: CourseProgress | null }> = ({ stage, progress }) => {
  const keys = stage.lessons.flatMap((l) => l.keys);
  const lesson = stage.lessons.find((l) => !starsFor(progress, l.id)) ?? stage.lessons[0];
  return (
    <div className="mt-5 hidden border-t border-[var(--line)] px-3 pb-2 pt-7 md:block">
      <h4 className="title-sm mb-4">{keys.length ? 'Keys in this stage' : lesson.title}</h4>
      {keys.length ? (
        <Board className="max-w-4xl" lit={new Set(keys.map((k) => strokeFor(k)?.key.code ?? ''))} />
      ) : (
        <>
          <pre className="overflow-hidden whitespace-pre-wrap font-mono text-[15px] leading-[1.8] text-[var(--sub-color)]">{lessonParts(lesson).at(-1)!.text}</pre>
          <p className="mt-4">{lesson.tip}</p>
        </>
      )}
    </div>
  );
};

export const CourseBrowser: React.FC<{ progress: CourseProgress | null }> = ({ progress }) => {
  const next = currentLesson(progress);
  const [chosen, setChosen] = useState<string | null>(null);
  const stage = STAGES.find((s) => s.id === (chosen ?? next.stageId))!;
  const passed = passedIn(stage, progress);
  const reachable = stage.lessons.some((l) => isUnlocked(progress, l));
  const panel = useRef<HTMLDivElement>(null);

  const stageButton = (s: Stage) => {
    const n = passedIn(s, progress);
    const all = n === s.lessons.length;
    return (
      <li key={s.id} className="shrink-0 snap-start">
        <button
          onClick={() => {
            setChosen(s.id);
            // Further down a long list, the chosen lessons would start off screen.
            if (panel.current && panel.current.getBoundingClientRect().top < 0) panel.current.scrollIntoView();
          }}
          aria-pressed={s.id === stage.id}
          className="flex min-h-11 w-full items-center justify-between gap-4 whitespace-nowrap rounded-full bg-[var(--surface)] px-4 text-left text-[15px] font-medium text-[var(--sub-color)] transition-colors hover:text-[var(--text-color)] aria-pressed:bg-[var(--main-soft)] aria-pressed:text-[var(--main-color)] md:rounded-2xl md:bg-transparent md:hover:bg-[var(--surface)] md:aria-pressed:bg-[var(--main-soft)]"
        >
          {s.title}
          {all ? (
            <Check className="h-4 w-4" strokeWidth={3} aria-label="Finished" />
          ) : (
            <span className="hidden text-sm font-normal tabular-nums opacity-80 md:inline">
              {n}/{s.lessons.length}
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <section className="wrap pt-12" aria-labelledby="course-title">
      <h2 id="course-title" className="title-lg mb-7">
        The course
      </h2>
      <div className="grid items-start gap-5 md:grid-cols-[17rem_1fr] lg:grid-cols-[19rem_1fr]">
        <ol className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0">
          {COURSE_STAGES.map(stageButton)}
          <li role="presentation" className="hidden px-4 pb-2 pt-6 text-sm text-[var(--sub-color)] md:block">
            Topics, in any order
          </li>
          {TOPIC_STAGES.map(stageButton)}
        </ol>

        <div ref={panel} className="card scroll-mt-20 p-4 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 px-3 pb-5 pt-2">
            <div className="max-w-lg">
              <h3 className="title-md">{stage.title}</h3>
              <p className="mt-1.5 text-[var(--sub-color)]">{stage.summary}</p>
            </div>
            {progress && !reachable ? (
              <Link href={`/lesson/${stage.lessons[0].id}`} onClick={() => openStage(stage.id)} className="btn-quiet">
                Skip to this stage
              </Link>
            ) : (
              <div className="w-40 pt-1.5">
                <Bar value={passed / stage.lessons.length} label={`${stage.title}: lessons passed`} />
                <p className="mt-2 text-sm text-[var(--sub-color)]">
                  {passed} of {stage.lessons.length} passed
                </p>
              </div>
            )}
          </div>
          <ol className="grid gap-x-4 gap-y-1 lg:grid-cols-2 2xl:grid-cols-3">
            {stage.lessons.map((l) => (
              <LessonRow key={l.id} lesson={l} progress={progress} current={l.id === next.id} />
            ))}
          </ol>
          <StagePreview stage={stage} progress={progress} />
        </div>
      </div>
    </section>
  );
};
