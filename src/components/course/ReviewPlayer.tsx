'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ALL_CHARS, reviewLesson } from '@/lib/course/curriculum';
import { useProgress, weakKeys, type CourseProgress } from '@/lib/course/progress';
import { LessonPlayer } from './LessonPlayer';

const Loaded: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  // Fixed when the page opens: finishing a round changes the weak keys, but not the lesson in progress.
  const [keys] = useState(() => weakKeys(progress).filter((c) => ALL_CHARS.includes(c)));
  const [round, setRound] = useState(0);

  if (!keys.length) {
    return (
      <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-semibold">No weak keys yet</h1>
        <p className="max-w-sm text-[var(--sub-color)]">
          Take a few lessons first. Keys you miss more than 1 time in 20 will show up here.
        </p>
        <Link href="/" className="btn-primary">
          Go to lessons
        </Link>
      </main>
    );
  }
  return <LessonPlayer key={round} lesson={reviewLesson(keys, round)} onRepeat={() => setRound((n) => n + 1)} />;
};

export const ReviewPlayer: React.FC = () => {
  const progress = useProgress();
  return progress ? <Loaded progress={progress} /> : null;
};
