import React from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { span, type CourseProgress } from '@/lib/course/progress';

const Row: React.FC<{ value: string; label: string; change: number | null }> = ({ value, label, change }) => (
  <li className="flex items-end justify-between gap-4 py-4 first:pt-0 last:pb-0">
    <span>
      <span className="figure block text-3xl tabular-nums">{value}</span>
      <span className="mt-1 block text-[var(--sub-color)]">{label}</span>
    </span>
    {change !== null && (
      <span className="flex items-center gap-1 text-right text-[15px] tabular-nums text-[var(--sub-color)]">
        {change > 0 && <ArrowUp className="h-4 w-4 text-[var(--main-color)]" aria-hidden="true" />}
        {change < 0 && <ArrowDown className="h-4 w-4" aria-hidden="true" />}
        {change === 0 ? 'the same' : `${Math.abs(change)} ${change > 0 ? 'more' : 'less'}`}
      </span>
    )}
  </li>
);

/** The last seven days beside the seven before them. */
export const LastDays: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const now = span(progress, 7);
  const before = span(progress, 7, 7);
  const minutes = (s: number) => Math.round(s / 60);
  const compare = before.days > 0;
  return (
    <>
      <ul className="divide-y divide-[var(--line)]">
        <Row value={String(minutes(now.seconds))} label="minutes practised" change={compare ? minutes(now.seconds) - minutes(before.seconds) : null} />
        <Row value={`${now.days} of 7`} label="days practised" change={compare ? now.days - before.days : null} />
        <Row
          value={now.best ? String(now.best) : '–'}
          label="best check, words a minute"
          change={now.best && before.best ? now.best - before.best : null}
         
        />
      </ul>
      {compare && <p className="mt-5 text-sm text-[var(--sub-color)]">Compared with the seven days before.</p>}
    </>
  );
};
