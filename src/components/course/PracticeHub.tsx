'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Combine, Gauge, MessageSquareText, Target, Type, Code2, Braces, type LucideIcon } from 'lucide-react';
import { PRACTICE, type PracticeId } from '@/lib/course/practice';
import { practicePace, useProgress } from '@/lib/course/progress';
import { PageTitle, Shell } from '../Shell';

const DRILLS: { id: PracticeId; text: string; icon: LucideIcon }[] = [
  { id: 'keys', text: 'Built from what slows you down most right now.', icon: Target },
  { id: 'check', text: 'How fast and how accurate you are today.', icon: Gauge },
  { id: 'words', text: 'The words that fill every file, until they are automatic.', icon: Type },
  { id: 'pairs', text: 'Two letters as one quick roll. This is where speed comes from.', icon: Combine },
  { id: 'combos', text: 'Arrows, brackets and quotes typed as single moves.', icon: Braces },
  { id: 'phrases', text: 'One sentence slowly, then twice at your sprint pace.', icon: MessageSquareText },
  { id: 'code', text: 'Real lines of code, a little faster than is comfortable.', icon: Code2 },
];

export const PracticeHub: React.FC = () => {
  const progress = useProgress();
  return (
    <Shell>
      <div className="wrap">
        <PageTitle
          title="Practice"
          lead={`The text is new every round${progress?.checks.length ? `, and paced at ${practicePace(progress)} words a minute from your last check` : ''}.`}
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DRILLS.map(({ id, text, icon: Icon }) => (
            <li key={id}>
              <Link href={`/practice/${id}`} className="card row-link group flex h-full flex-col p-6">
                <Icon className="h-7 w-7 text-[var(--main-color)]" strokeWidth={1.8} aria-hidden="true" />
                <h2 className="title-sm mt-5">{PRACTICE[id]}</h2>
                <p className="mt-1 flex-1 text-[var(--sub-color)]">{text}</p>
                <span className="mt-5 flex items-center gap-0.5 font-medium text-[var(--main-color)]">
                  Start
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
};
