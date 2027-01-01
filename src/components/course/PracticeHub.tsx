'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Combine, Gauge, ClipboardPaste, MessageSquareText, Target, Type, Code2, Braces, type LucideIcon } from 'lucide-react';
import { PRACTICE, type PracticeId } from '@/lib/course/practice';
import { bestFor, practicePace, starsFor, useProgress } from '@/lib/course/progress';
import { SHORTCUT_SETS, shortcutKey } from '@/lib/course/shortcuts';
import { LANGUAGES, snippetKey } from '@/lib/course/snippets';
import { PageTitle, Shell } from '../Shell';
import { Stars } from './Stars';

const DRILLS: { id: PracticeId | 'own'; text: string; icon: LucideIcon }[] = [
  { id: 'keys', text: 'Built from what slows you down most right now.', icon: Target },
  { id: 'check', text: 'How fast and how accurate you are today.', icon: Gauge },
  { id: 'words', text: 'The words that fill every file, until they are automatic.', icon: Type },
  { id: 'pairs', text: 'Two letters as one quick roll. This is where speed comes from.', icon: Combine },
  { id: 'combos', text: 'Arrows, brackets and quotes typed as single moves.', icon: Braces },
  { id: 'phrases', text: 'One sentence slowly, then twice at your sprint pace.', icon: MessageSquareText },
  { id: 'code', text: 'Real lines of code, a little faster than is comfortable.', icon: Code2 },
  { id: 'own', text: 'Paste a file you work on and type that.', icon: ClipboardPaste },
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
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {DRILLS.map(({ id, text, icon: Icon }) => (
            <li key={id}>
              <Link href={id === 'own' ? '/code/own' : `/practice/${id}`} className="card row-link group flex h-full items-start gap-5 p-5 sm:flex-col sm:gap-0 sm:p-6">
                <Icon className="h-7 w-7 shrink-0 text-[var(--main-color)]" strokeWidth={1.8} aria-hidden="true" />
                <div className="sm:mt-5 sm:flex-1">
                  <h2 className="title-sm">{id === 'own' ? 'Your own code' : PRACTICE[id]}</h2>
                  <p className="mt-1 text-[var(--sub-color)]">{text}</p>
                </div>
                <span className="mt-5 hidden items-center gap-0.5 font-medium text-[var(--main-color)] sm:flex">
                  Start
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 id="shortcuts" className="title-md mt-16 scroll-mt-24">
          Shortcuts
        </h2>
        <p className="mb-6 mt-1.5 text-[var(--sub-color)]">Press them once with the keys showing, then from memory.</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUT_SETS.map((s) => {
            const stars = starsFor(progress, shortcutKey(s.id));
            return (
              <li key={s.id}>
                <Link href={`/shortcuts/${s.id}`} className="card row-link flex h-full flex-col gap-1 !rounded-3xl px-5 py-4">
                  <span className="flex min-h-6 items-center justify-between gap-3 font-medium">
                    {s.title}
                    {stars > 0 && <Stars count={stars} />}
                  </span>
                  <span className="text-[15px] text-[var(--sub-color)]">{s.text}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <h2 className="title-md mb-6 mt-16">Code by language</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {LANGUAGES.map((l) => {
            const typed = l.snippets.filter((s) => bestFor(progress, snippetKey(l, s))).length;
            return (
              <li key={l.id}>
                <Link href={`/code/${l.id}`} className="card row-link flex h-full flex-col justify-between gap-1 !rounded-3xl px-5 py-4">
                  <span className="font-medium">{l.title}</span>
                  <span className="text-sm text-[var(--sub-color)]">
                    {typed ? `${typed} of ${l.snippets.length} typed` : `${l.snippets.length} pieces`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </Shell>
  );
};
