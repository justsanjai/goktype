'use client';

import { useSyncExternalStore } from 'react';
import type { KeyStat, Score } from './engine';
import { LESSONS, STAGES, type Lesson } from './curriculum';

const KEY = 'goktype_course_v1';

export interface LessonRecord {
  stars: number;
  bestWpm: number;
  bestAccuracy: number;
  attempts: number;
}

export interface CourseProgress {
  lessons: Record<string, LessonRecord>;
  keys: Record<string, KeyStat>;
  /** Practice seconds per local day, keyed YYYY-MM-DD. */
  days: Record<string, number>;
  /** Stages opened early with "Start here". */
  opened: string[];
}

const EMPTY: CourseProgress = { lessons: {}, keys: {}, days: {}, opened: [] };

let current: CourseProgress | null = null;
const listeners = new Set<() => void>();

const isObject = (v: unknown): v is Record<string, never> => typeof v === 'object' && v !== null && !Array.isArray(v);

function load(): CourseProgress {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!isObject(raw)) return EMPTY;
    return {
      lessons: isObject(raw.lessons) ? raw.lessons : {},
      keys: isObject(raw.keys) ? raw.keys : {},
      days: isObject(raw.days) ? raw.days : {},
      opened: Array.isArray(raw.opened) ? raw.opened : [],
    };
  } catch {
    return EMPTY;
  }
}

const snapshot = () => (current ??= load());
const serverSnapshot = (): CourseProgress | null => null;

function subscribe(fn: () => void) {
  listeners.add(fn);
  // Another tab finished a lesson: pick up its result instead of overwriting it later.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    current = load();
    fn();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

function save(next: CourseProgress) {
  current = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {
    console.error('Could not save course progress', e);
  }
  listeners.forEach((fn) => fn());
}

/** Null until the browser has loaded saved progress. */
export const useProgress = (): CourseProgress | null => useSyncExternalStore(subscribe, snapshot, serverSnapshot);

export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function recordLesson(lesson: Lesson, score: Score, keys: Record<string, KeyStat>): void {
  const p = snapshot();
  const nextKeys = { ...p.keys };
  for (const [c, s] of Object.entries(keys)) {
    const old = nextKeys[c] ?? { hits: 0, misses: 0 };
    let hits = old.hits + s.hits;
    let misses = old.misses + s.misses;
    // Keep roughly the last 200 presses, so a key that has improved stops counting as weak.
    if (hits + misses > 200) {
      hits /= 2;
      misses /= 2;
    }
    nextKeys[c] = { hits, misses };
  }

  const today = dayKey(new Date());
  const old = p.lessons[lesson.id];
  save({
    ...p,
    keys: nextKeys,
    days: { ...p.days, [today]: (p.days[today] ?? 0) + Math.max(1, score.seconds) },
    lessons:
      lesson.id === 'review'
        ? p.lessons
        : {
            ...p.lessons,
            [lesson.id]: {
              stars: Math.max(old?.stars ?? 0, score.stars),
              // Speed only counts when the run was accurate enough to pass.
              bestWpm: Math.max(old?.bestWpm ?? 0, score.stars ? score.wpm : 0),
              bestAccuracy: Math.max(old?.bestAccuracy ?? 0, score.accuracy),
              attempts: (old?.attempts ?? 0) + 1,
            },
          },
  });
}

export function openStage(stageId: string): void {
  const p = snapshot();
  if (!p.opened.includes(stageId)) save({ ...p, opened: [...p.opened, stageId] });
}

export const resetProgress = (): void => save(EMPTY);

export const starsFor = (p: CourseProgress | null, id: string): number => p?.lessons[id]?.stars ?? 0;

export function isUnlocked(p: CourseProgress | null, lesson: Lesson): boolean {
  if (lesson.number === 1 || starsFor(p, lesson.id) > 0) return true;
  if (starsFor(p, LESSONS[lesson.number - 2].id) > 0) return true;
  const stage = STAGES.find((s) => s.id === lesson.stageId);
  return stage?.lessons[0].id === lesson.id && !!p?.opened.includes(lesson.stageId);
}

/** The next lesson to take: the first open, unfinished one in the furthest stage reached. */
export function currentLesson(p: CourseProgress | null): Lesson {
  let furthest = -1;
  LESSONS.forEach((l, i) => {
    if (starsFor(p, l.id) > 0) furthest = i;
  });
  const openedFirst = (p?.opened ?? [])
    .map((id) => STAGES.find((s) => s.id === id)?.lessons[0])
    .filter((l): l is Lesson => !!l && starsFor(p, l.id) === 0)
    .sort((a, b) => b.number - a.number)[0];
  if (openedFirst && openedFirst.number - 1 > furthest) return openedFirst;
  return LESSONS[Math.min(furthest + 1, LESSONS.length - 1)];
}

/** Keys missed most often, worst first. Needs a few presses before a key can count. */
export function weakKeys(p: CourseProgress, limit = 5): string[] {
  return Object.entries(p.keys)
    .filter(([c, s]) => c !== ' ' && c !== '\n' && s.hits + s.misses >= 6 && s.misses / (s.hits + s.misses) > 0.05)
    .sort(([, a], [, b]) => b.misses / (b.hits + b.misses) - a.misses / (a.hits + a.misses))
    .slice(0, limit)
    .map(([c]) => c);
}

/** Days practised in a row, ending today or yesterday. */
export function streak(p: CourseProgress, today = new Date()): number {
  const d = new Date(today);
  if (!p.days[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (p.days[dayKey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
