'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { clearHistory, deleteTestResult, loadPersonalBests, loadTestResults } from '@/lib/storage/localStorage';
import type { TestResult } from '@/types';
import { SpeedChart } from '../ui/SpeedChart';
import { Figures } from './Figures';

const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const average = (list: number[]) => Math.round(list.reduce((a, b) => a + b, 0) / list.length);

const testName = (r: TestResult) => {
  const size = { time: `${parseInt(r.modeConfig)} seconds`, words: `${parseInt(r.modeConfig)} words`, quote: `${r.modeConfig} quote`, code: `code, ${parseInt(r.modeConfig)} seconds`, zen: 'free typing' }[r.mode];
  const extra = [r.punctuation && 'punctuation', r.numbers && 'numbers'].filter(Boolean).join(' and ');
  return `${size[0].toUpperCase()}${size.slice(1)}${extra ? `, ${extra}` : ''}`;
};

/** Results of the typing test: bests, speed over time, and every recent run. Only drawn in the browser. */
export const TestHistory: React.FC = () => {
  const [results, setResults] = useState(loadTestResults);
  const [bests, setBests] = useState(loadPersonalBests);
  const [all, setAll] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (!results.length)
    return (
      <div className="card p-8 text-center sm:p-14">
        <h2 className="title-md">No tests yet</h2>
        <p className="lead mx-auto mt-2 max-w-md">Finish a typing test and your bests, speed and history show up here.</p>
        <Link href="/test" className="btn-primary btn-lg mt-7">
          Take a test
        </Link>
      </div>
    );

  const recent = [...results].reverse().slice(-40);
  const top = Object.values(bests)
    .sort((a, b) => b.wpm - a.wpm)
    .slice(0, 6);
  return (
    <div className="grid gap-4">
      <div className="card p-6 sm:p-8">
        <Figures
          spread
          items={[
            [String(Math.max(...Object.values(bests).map((r) => r.wpm), ...results.map((r) => r.wpm))), 'best words a minute'],
            [String(average(results.slice(0, 10).map((r) => r.wpm))), 'average of the last 10'],
            [`${average(results.map((r) => r.accuracy))}%`, 'average accuracy'],
            [String(results.length), results.length === 1 ? 'test' : 'tests'],
          ]}
        />
        {recent.length > 1 && (
          <div className="mt-9">
            <SpeedChart label="Words a minute in your recent tests" points={recent.map((r) => ({ when: day(r.timestamp), wpm: r.wpm, accuracy: r.accuracy }))} />
          </div>
        )}
      </div>

      <div className={`grid items-start gap-4 ${top.length ? 'lg:grid-cols-[1fr_1.6fr]' : ''}`}>
        {top.length > 0 && (
          <section>
            <h2 className="title-sm mb-3 mt-5 px-1">Personal bests</h2>
            <ul className="rows">
              {top.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <span>{testName(r)}</span>
                  <span className="font-semibold tabular-nums">{r.wpm}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 className="title-sm mb-3 mt-5 px-1">Recent tests</h2>
          <ul className="rows">
            {results.slice(0, all ? undefined : 8).map((r) => (
              <li key={r.id} className="group flex items-center gap-4 py-2.5 pl-5 pr-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{testName(r)}</span>
                  <span className="block text-sm text-[var(--sub-color)]">
                    {day(r.timestamp)}, {r.accuracy}% accurate
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{r.wpm}</span>
                <button
                  className="icon-btn"
                  aria-label={`Delete the test from ${day(r.timestamp)}`}
                  onClick={() => {
                    setResults(deleteTestResult(r.id));
                    setBests(loadPersonalBests());
                  }}
                >
                  <Trash2 className="h-[18px] w-[18px]" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {results.length > 8 && !all && (
              <button className="btn-quiet" onClick={() => setAll(true)}>
                Show all {results.length}
              </button>
            )}
            {confirming ? (
              <>
                <span>Erase every test and personal best?</span>
                <button
                  className="btn-quiet !text-[var(--error-color)]"
                  onClick={() => {
                    clearHistory();
                    setResults([]);
                  }}
                >
                  Erase
                </button>
                <button className="btn-quiet" onClick={() => setConfirming(false)}>
                  Keep them
                </button>
              </>
            ) : (
              <button className="px-2 text-[15px] text-[var(--sub-color)] hover:text-[var(--text-color)]" onClick={() => setConfirming(true)}>
                Erase test history
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
