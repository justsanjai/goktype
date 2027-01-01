'use client';

import React, { useState } from 'react';
import { dayKey, type CourseProgress } from '@/lib/course/progress';

const WEEKS = 14;
/** Share of the accent colour for nothing, a little, some, and the day's goal reached. */
const STEPS = [0, 28, 60, 100];

/** Minutes practised on each of the last weeks, one column a week. */
export const Calendar: React.FC<{ progress: CourseProgress; goal: number }> = ({ progress, goal }) => {
  const [over, setOver] = useState<Date | null>(null);
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7) - (WEEKS - 1) * 7);
  const minutes = (d: Date) => Math.round((progress.days[dayKey(d)] ?? 0) / 60);
  const nice = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const weeks = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, n) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + w * 7 + n);
      return d;
    })
  );
  return (
    <div>
      <div className="flex gap-[3px] sm:gap-1" onPointerLeave={() => setOver(null)}>
        {weeks.map((days, w) => (
          <div key={w} className="flex flex-1 flex-col gap-[3px] sm:gap-1">
            {days.map((d) => {
              const future = d > today;
              const seconds = progress.days[dayKey(d)] ?? 0;
              const step = !seconds ? 0 : seconds >= goal * 60 ? 3 : seconds >= goal * 30 ? 2 : 1;
              return (
                <span
                  key={d.getTime()}
                  role={future ? undefined : 'img'}
                  aria-label={future ? undefined : `${nice(d)}: ${minutes(d)} minutes`}
                  onPointerEnter={() => setOver(future ? null : d)}
                  className={`aspect-square w-full max-w-6 rounded-[5px] ${future ? 'invisible' : ''}`}
                  style={{ background: step ? `color-mix(in oklab, var(--main-color) ${STEPS[step]}%, var(--bg-color))` : 'var(--surface-strong)' }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-4 min-h-6 text-[var(--sub-color)]">{over ? `${nice(over)}: ${minutes(over)} minutes` : `Full colour means you reached ${goal} minutes.`}</p>
    </div>
  );
};
