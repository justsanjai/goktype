'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { CornerDownLeft, Search } from 'lucide-react';
import { LESSONS, STAGES } from '@/lib/course/curriculum';
import { PRACTICE, PRACTICE_IDS } from '@/lib/course/practice';
import { SHORTCUT_SETS } from '@/lib/course/shortcuts';
import { LANGUAGES } from '@/lib/course/snippets';
import { currentLesson, isUnlocked, useProgress, type CourseProgress } from '@/lib/course/progress';
import { Modal } from './ui/Modal';

interface Item {
  title: string;
  group: string;
  href: string;
  /** Extra words to find it by. */
  more?: string;
}

const PAGES: Item[] = [
  { title: 'Learn', href: '/', group: 'Page', more: 'home course lessons' },
  { title: '7-day plan', href: '/plan', group: 'Page', more: 'week days goal' },
  { title: 'Practice', href: '/practice', group: 'Page', more: 'drills' },
  { title: 'Typing test', href: '/test', group: 'Page', more: 'speed wpm' },
  { title: 'Find your starting point', href: '/start', group: 'Page', more: 'placement skip level check' },
  { title: 'Which finger?', href: '/fingers', group: 'Page', more: 'hands posture position keyboard guide' },
  { title: 'Progress', href: '/progress', group: 'Page', more: 'statistics history streak' },
];

const PRACTICE_ITEMS: Item[] = [
  { title: 'Word rain', href: '/practice/rain', group: 'Game', more: 'play falling words' },
  ...PRACTICE_IDS.map((id) => ({ title: PRACTICE[id], href: `/practice/${id}`, group: 'Practice' })),
  ...SHORTCUT_SETS.map((s) => ({ title: s.title, href: `/shortcuts/${s.id}`, group: 'Shortcuts', more: 'shortcuts hotkeys keyboard' })),
];

const CODE_ITEMS: Item[] = [
  { title: 'Your own code', href: '/code/own', group: 'Practice', more: 'paste file custom' },
  ...LANGUAGES.flatMap((l) => [
    { title: `${l.title} code`, href: `/code/${l.id}`, group: 'Code library', more: 'snippets' },
    ...l.snippets.map((s) => ({ title: s.title, href: `/code/${l.id}/${s.id}`, group: l.title, more: 'code snippet' })),
  ]),
];

const STAGE_TITLES = new Map(STAGES.map((s) => [s.id, s.title]));
const LESSON_ITEMS = LESSONS.map((lesson) => ({
  lesson,
  item: {
    title: lesson.title,
    href: `/lesson/${lesson.id}`,
    group: STAGE_TITLES.get(lesson.stageId)!,
    more: `lesson ${lesson.number} ${lesson.lang ?? ''} ${lesson.keys.join(' ')}`,
  },
}));

function find(query: string, progress: CourseProgress | null): Item[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) {
    const next = currentLesson(progress);
    return [LESSON_ITEMS[next.number - 1].item, ...PAGES, ...PRACTICE_ITEMS.slice(0, 3)];
  }
  // Locked lessons are left out, because opening one would skip what it builds on.
  const all = [...PAGES, ...PRACTICE_ITEMS, ...LESSON_ITEMS.filter(({ lesson }) => isUnlocked(progress, lesson)).map((l) => l.item), ...CODE_ITEMS];
  const rank = (i: Item) => (i.title.toLowerCase().startsWith(words[0]) ? 0 : i.title.toLowerCase().includes(words[0]) ? 1 : 2);
  return all
    .filter((i) => words.every((w) => `${i.title} ${i.group} ${i.more ?? ''}`.toLowerCase().includes(w)))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 30);
}

// ── Open from anywhere ─────────────────────────────────────────

let isOpen = false;
const listeners = new Set<() => void>();
const set = (open: boolean) => {
  isOpen = open;
  listeners.forEach((fn) => fn());
};
export const openSearch = () => set(true);
const closeSearch = () => set(false);
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

const Results: React.FC = () => {
  const router = useRouter();
  const progress = useProgress();
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const items = useMemo(() => find(query, progress), [query, progress]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    closeSearch();
    router.push(item.href);
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b border-[var(--line)] px-6">
        <Search className="h-5 w-5 shrink-0 text-[var(--sub-color)]" aria-hidden="true" />
        <input
          data-autofocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setAt((n) => (items.length ? (n + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length : 0));
            }
            if (e.key === 'Enter') go(items[at]);
          }}
          placeholder="Find a lesson, a language or a page"
          aria-label="Search"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={items.length ? `result-${at}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="h-16 w-full bg-transparent text-lg !outline-none placeholder:text-[var(--sub-color)]"
        />
      </div>
      <ul id="search-results" role="listbox" aria-label="Results" className="max-h-[min(26rem,60dvh)] overflow-y-auto p-2.5">
        {items.map((item, i) => (
          <li
            key={item.href}
            id={`result-${i}`}
            role="option"
            aria-selected={i === at}
            ref={(el) => {
              if (el && i === at) el.scrollIntoView({ block: 'nearest' });
            }}
            onMouseMove={() => setAt(i)}
            onClick={() => go(item)}
            className={`flex cursor-pointer items-center gap-4 rounded-2xl px-4 py-3 ${i === at ? 'bg-[var(--surface-strong)]' : ''}`}
          >
            <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
            <span className="shrink-0 text-sm text-[var(--sub-color)]">{item.group}</span>
            <CornerDownLeft className={`h-4 w-4 shrink-0 text-[var(--sub-color)] ${i === at ? '' : 'invisible'}`} aria-hidden="true" />
          </li>
        ))}
        {!items.length && <li className="px-4 py-10 text-center text-[var(--sub-color)]">Nothing matches “{query}”.</li>}
      </ul>
    </>
  );
};

/** Ctrl or Cmd and K opens this on every page that has the header. */
export const SearchDialog: React.FC = () => {
  const open = useSyncExternalStore(subscribe, () => isOpen, () => false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      e.preventDefault();
      set(!isOpen);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      // Left pages stay in memory. They must not keep the dialog open.
      closeSearch();
    };
  }, []);
  return (
    <Modal isOpen={open} onClose={closeSearch} title="Search" bare top className="sm:max-w-xl">
      <Results />
    </Modal>
  );
};
