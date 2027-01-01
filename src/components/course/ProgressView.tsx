'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LESSONS } from '@/lib/course/curriculum';
import { currentLesson, dayLabel, pairSlowness, resetProgress, slowness, slowPairs, starsFor, streak, useProgress, weakKeys, type CourseProgress } from '@/lib/course/progress';
import { useSettings } from '@/lib/storage/useSettings';
import { PageTitle, Shell } from '../Shell';
import { Segmented } from '../ui/Segmented';
import { SpeedChart } from '../ui/SpeedChart';
import { Calendar } from './Calendar';
import { Figures } from './Figures';
import { FingerChart } from './FingerChart';
import { KeyMap } from './KeyMap';
import { LastDays } from './LastDays';
import { Milestones } from './Milestones';
import { TestHistory } from './TestHistory';

const Card: React.FC<{ title: string; className?: string; children: React.ReactNode }> = ({ title, className = '', children }) => (
  <section className={`card p-6 sm:p-8 ${className}`}>
    <h2 className="title-sm mb-5">{title}</h2>
    {children}
  </section>
);

const WeakKeys: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const weak = weakKeys(progress);
  const begun = Object.keys(progress.keys).length > 0;
  if (!weak.length)
    return (
      <>
        <p className="mb-6 text-[var(--sub-color)]">{begun ? 'None right now. Keep going.' : 'Take a lesson and the keys you miss most will show up here.'}</p>
        <Link href={`/lesson/${currentLesson(progress).id}`} className="btn-primary">
          {begun ? 'Next lesson' : 'Start a lesson'}
        </Link>
      </>
    );
  return (
    <>
      <ul className="mb-6 flex flex-col gap-3">
        {weak.map((c) => {
          const s = progress.keys[c];
          const slow = Math.round((slowness(progress, c) - 1) * 100);
          return (
            <li key={c} className="flex items-center gap-4">
              <span className="cap !h-11 !w-11">{c}</span>
              <span>
                {Math.round((s.hits / (s.hits + s.misses)) * 100)}% accurate
                {slow >= 20 && <span className="block text-sm text-[var(--sub-color)]">{slow}% slower than your average</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <Link href="/practice/keys" className="btn-primary">
        Practise these
      </Link>
    </>
  );
};

const SlowPairs: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const pairs = slowPairs(progress, 6);
  if (pairs.length < 3) return null;
  return (
    <section className="card p-6 sm:p-8 lg:col-span-3">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="title-sm">Slow letter pairs</h2>
          <p className="mt-1 text-[var(--sub-color)]">Two letters in a row that take you longer than usual.</p>
        </div>
        <Link href="/practice/pairs" className="btn-quiet">
          Practise pairs
        </Link>
      </div>
      <ul className="grid grid-cols-3 gap-3 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
        {pairs.map((pair) => (
          <li key={pair} className="rounded-2xl bg-[var(--bg-color)] px-3 py-4 text-center">
            <span className="block font-mono text-2xl">{pair}</span>
            <span className="mt-1 block text-sm text-[var(--sub-color)]">{Math.round((pairSlowness(progress, pair) - 1) * 100)}% slower</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Course: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const { dailyMinutes } = useSettings();
  const [confirming, setConfirming] = useState(false);
  const passed = LESSONS.filter((l) => starsFor(progress, l.id) > 0).length;
  const days = streak(progress);
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section aria-label="Totals" className="card p-6 sm:p-8 lg:col-span-3">
        <Figures
          spread
          items={[
            [`${passed}/${LESSONS.length}`, 'lessons passed'],
            [String(LESSONS.reduce((n, l) => n + starsFor(progress, l.id), 0)), 'stars'],
            [String(days), days === 1 ? 'day in a row' : 'days in a row'],
            [String(Math.round(Object.values(progress.days).reduce((a, b) => a + b, 0) / 60)), 'minutes practised'],
            [String(Math.max(0, ...Object.values(progress.lessons).map((l) => l.bestWpm))), 'best words a minute'],
          ]}
        />
      </section>

      <Card title="One-minute checks" className="lg:col-span-2">
        {progress.checks.length > 1 ? (
          <SpeedChart label="Words a minute in each one-minute check" goal={progress.goal} points={progress.checks.slice(-40).map((c) => ({ when: dayLabel(c.day), wpm: c.wpm, accuracy: c.accuracy }))} />
        ) : (
          <>
            <p className="mb-6 max-w-md text-[var(--sub-color)]">
              {progress.checks.length
                ? `Your first check was ${progress.checks[0].wpm} words a minute. Take another and the line starts here.`
                : 'Take the one-minute check now and again, and your speed over time shows up here.'}
            </p>
            <Link href="/practice/check" className="btn-primary">
              Take the check
            </Link>
          </>
        )}
      </Card>
      <Card title="Practice days">
        <Calendar progress={progress} goal={dailyMinutes} />
      </Card>

      <Card title="Your keys" className="lg:col-span-2">
        <KeyMap keys={progress.keys} />
      </Card>
      <Card title="Slow and missed">
        <WeakKeys progress={progress} />
      </Card>
      <SlowPairs progress={progress} />

      <Card title="Your fingers" className="lg:col-span-2">
        <FingerChart progress={progress} />
      </Card>
      <Card title="Last 7 days">
        <LastDays progress={progress} />
      </Card>

      <Card title="Milestones" className="lg:col-span-3">
        <Milestones progress={progress} />
      </Card>

      <div className="flex min-h-11 flex-wrap items-center gap-3 px-1 text-[15px] lg:col-span-3">
        {confirming ? (
          <>
            <span>Erase all lesson progress? This can&apos;t be undone.</span>
            <button
              className="btn-quiet !text-[var(--error-color)]"
              onClick={() => {
                resetProgress();
                setConfirming(false);
              }}
            >
              Erase progress
            </button>
            <button className="btn-quiet" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </>
        ) : (
          <button className="text-[var(--sub-color)] hover:text-[var(--text-color)]" onClick={() => setConfirming(true)}>
            Erase lesson progress
          </button>
        )}
      </div>
    </div>
  );
};

export const ProgressView: React.FC = () => {
  const progress = useProgress();
  const [tab, setTab] = useState<'course' | 'tests'>('course');
  return (
    <Shell>
      <div className="wrap">
        <PageTitle title="Your progress">
          <Segmented
            label="What to show"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'course', label: 'Course' },
              { value: 'tests', label: 'Typing tests' },
            ]}
          />
        </PageTitle>
        <div className="min-h-[40rem]">{progress && (tab === 'course' ? <Course progress={progress} /> : <TestHistory />)}</div>
      </div>
    </Shell>
  );
};
