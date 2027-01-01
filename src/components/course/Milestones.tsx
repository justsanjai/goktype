import React from 'react';
import { Award } from 'lucide-react';
import { MILESTONES, isReached } from '@/lib/course/milestones';
import type { CourseProgress } from '@/lib/course/progress';

/** Reached ones first, then the rest by how close they are. */
export const Milestones: React.FC<{ progress: CourseProgress }> = ({ progress }) => {
  const share = (m: (typeof MILESTONES)[number]) => Math.min(1, m.reached(progress) / m.goal);
  const list = [...MILESTONES].sort((a, b) => share(b) - share(a));
  return (
    <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      {list.map((m) => {
        const done = isReached(m, progress);
        return (
          <li key={m.id} className="flex items-center gap-4">
            <span className="cap" data-state={done ? 'done' : 'locked'} aria-hidden="true">
              <Award className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className={`block font-medium ${done ? '' : 'text-[var(--sub-color)]'}`}>{m.title}</span>
              <span className="block text-sm text-[var(--sub-color)]">{done ? m.text : `${m.text}: ${m.reached(progress)} of ${m.goal}`}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
};
