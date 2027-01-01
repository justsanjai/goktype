'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { bestFor, useProgress } from '@/lib/course/progress';
import { LANGUAGES, languageById, snippetKey } from '@/lib/course/snippets';
import { PageTitle, Shell } from '../Shell';

const PREVIEW_LINES = 6;

/** Links to every language, with the open one marked. */
const Languages: React.FC<{ at: string }> = ({ at }) => (
  <nav aria-label="Languages" className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
    {LANGUAGES.map((l) => (
      <Link key={l.id} href={`/code/${l.id}`} aria-current={l.id === at ? 'page' : undefined} className="chip shrink-0">
        {l.title}
      </Link>
    ))}
  </nav>
);

export const LanguageView: React.FC<{ id: string }> = ({ id }) => {
  const progress = useProgress();
  const language = languageById(id)!;
  return (
    <Shell>
      <div className="wrap">
        <div className="pt-8">
          <Link href="/practice" className="inline-flex items-center gap-1 font-medium text-[var(--main-color)]">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Practice
          </Link>
        </div>
        <div className="-mt-6">
          <PageTitle title={language.title} lead="Type a piece once to set a speed, then race it." />
        </div>
        <Languages at={id} />
        <ul className="grid gap-4 md:grid-cols-2">
          {language.snippets.map((s) => {
            const best = bestFor(progress, snippetKey(language, s));
            const lines = s.text.split('\n');
            return (
              <li key={s.id} className="min-w-0">
                <Link href={`/code/${id}/${s.id}`} className="card row-link flex h-full flex-col p-6 sm:p-7">
                  <span className="flex items-baseline justify-between gap-4">
                    <h2 className="title-sm">{s.title}</h2>
                    <span className="shrink-0 text-sm text-[var(--sub-color)]">{best ? `Best ${best} wpm` : `${lines.length} lines`}</span>
                  </span>
                  <pre
                    aria-hidden="true"
                    className={`mt-4 overflow-hidden font-mono text-[13px] leading-relaxed text-[var(--sub-color)] ${
                      lines.length > PREVIEW_LINES ? '[mask-image:linear-gradient(#000_55%,transparent)]' : ''
                    }`}
                  >
                    {lines.slice(0, PREVIEW_LINES).join('\n')}
                  </pre>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </Shell>
  );
};
