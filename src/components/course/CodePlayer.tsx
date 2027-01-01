'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ownKey, ownLesson } from '@/lib/course/ownCode';
import { bestFor, codePace, progressNow, useProgress } from '@/lib/course/progress';
import { languageById, snippetKey, snippetLesson } from '@/lib/course/snippets';
import { useOwnCode } from '@/lib/storage/useOwnCode';
import { Rounds } from './Rounds';

export const SnippetPlayer: React.FC<{ lang: string; id: string }> = ({ lang, id }) => {
  const language = languageById(lang)!;
  const snippet = language.snippets.find((s) => s.id === id)!;
  const make = () => snippetLesson(language, snippet, bestFor(progressNow(), snippetKey(language, snippet)), codePace(progressNow()));
  return useProgress() ? <Rounds make={make} /> : null;
};

function onHash(fn: () => void) {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
}

/** Your code lives in this browser only, so its page finds it by the part of the address after #. */
export const OwnCodePlayer: React.FC = () => {
  const id = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => '');
  const saved = useOwnCode();
  const ready = useProgress() && saved;
  if (!ready || !id) return null;
  const code = saved.find((c) => c.id === id);
  if (!code)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="title-md">This piece of code is not in this browser any more.</h1>
        <Link href="/code/own" className="btn-primary">
          Your code
        </Link>
      </main>
    );
  return <Rounds key={id} make={() => ownLesson(code, bestFor(progressNow(), ownKey(id)), codePace(progressNow()))} />;
};
