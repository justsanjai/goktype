'use client';

import { useSyncExternalStore } from 'react';
import { PASS_ACCURACY, type KeyStat, type Score } from './engine.ts';
import { strokeFor } from './keyboard.ts';
import type { FingerName } from '../../types';
import { PROGRESS_KEY } from '../storage/keys.ts';
import { ALL_CHARS, COURSE, LESSONS, STAGES, TOPIC_STAGES, type Lesson } from './curriculum.ts';

const KEY = PROGRESS_KEY;

export interface LessonRecord {
  stars: number;
  bestWpm: number;
  bestAccuracy: number;
  attempts: number;
}

export interface CourseProgress {
  lessons: Record<string, LessonRecord>;
  keys: Record<string, KeyStat>;
  /** Two letters in a row, keyed "th". */
  pairs: Record<string, KeyStat>;
  /** Practice seconds per local day, keyed YYYY-MM-DD. */
  days: Record<string, number>;
  /** Stages opened early with "Start here". */
  opened: string[];
  /** Results of the one-minute check, oldest first. */
  checks: Check[];
  /** Finished rounds of each practice, which also seed the next round's text. */
  rounds: Record<string, number>;
  /** When the week plan was started, as YYYY-MM-DD. */
  planStart: string | null;
  /** Finished practice rounds per plan step, keyed "day.step". */
  plan: Record<string, number>;
  /** Best score in each game. */
  games: Record<string, number>;
  /** Words a minute to work towards. */
  goal: number;
}

/** Words a minute the week plan works towards at first. */
export const GOAL_WPM = 60;
/** Every goal there is to choose from. */
export const GOALS = [40, 60, 80, 100];

export interface Check {
  day: string;
  wpm: number;
  accuracy: number;
}

const EMPTY: CourseProgress = {
  lessons: {},
  keys: {},
  pairs: {},
  days: {},
  opened: [],
  checks: [],
  rounds: {},
  planStart: null,
  plan: {},
  games: {},
  goal: GOAL_WPM,
};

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
      pairs: isObject(raw.pairs) ? raw.pairs : {},
      days: isObject(raw.days) ? raw.days : {},
      opened: Array.isArray(raw.opened) ? raw.opened : [],
      checks: Array.isArray(raw.checks) ? raw.checks : [],
      rounds: isObject(raw.rounds) ? raw.rounds : {},
      planStart: typeof raw.planStart === 'string' ? raw.planStart : null,
      plan: isObject(raw.plan) ? raw.plan : {},
      games: isObject(raw.games) ? raw.games : {},
      goal: GOALS.includes(raw.goal) ? raw.goal : GOAL_WPM,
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

/** A saved day as it is shown: "4 Dec". */
export const dayLabel = (key: string): string => new Date(`${key}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** Saved progress right now, for code outside rendering. */
export const progressNow = snapshot;

/** When this stretch of practice began, and the last time something was finished in it. */
let stretch = { from: 0, last: 0 };
const REST_MS = 4 * 60_000;
const STRETCH_MS = 25 * 60_000;

/** True once for every 25 minutes of practice without a real break. */
export function breakDue(): boolean {
  if (stretch.last - stretch.from < STRETCH_MS) return false;
  stretch = { from: stretch.last, last: stretch.last };
  return true;
}

function addStats(saved: Record<string, KeyStat>, fresh: Record<string, KeyStat>): Record<string, KeyStat> {
  const next = { ...saved };
  for (const [c, s] of Object.entries(fresh)) {
    const old = next[c];
    const sum = {
      hits: (old?.hits ?? 0) + s.hits,
      misses: (old?.misses ?? 0) + s.misses,
      // Progress saved before keys were timed has neither of these.
      ms: (old?.ms ?? 0) + s.ms,
      timed: (old?.timed ?? 0) + s.timed,
    };
    // Keep roughly the last 200 presses, so a key that has improved stops counting as weak.
    const keep = sum.hits + sum.misses > 200 ? 0.5 : 1;
    next[c] = { hits: sum.hits * keep, misses: sum.misses * keep, ms: sum.ms * keep, timed: sum.timed * keep };
  }
  return next;
}

/** Save the keys and time of one finished part, so leaving a lesson halfway keeps them. */
export function recordKeys(keys: Record<string, KeyStat>, seconds: number, pairs: Record<string, KeyStat> = {}): void {
  const p = snapshot();
  const now = Date.now();
  stretch = { from: now - stretch.last > REST_MS + seconds * 1000 ? now - seconds * 1000 : stretch.from, last: now };
  const today = dayKey(new Date());
  save({ ...p, keys: addStats(p.keys, keys), pairs: addStats(p.pairs, pairs), days: { ...p.days, [today]: (p.days[today] ?? 0) + Math.max(1, seconds) } });
}

export function recordLesson(lesson: Pick<Lesson, 'id'>, score: Score): void {
  const p = snapshot();
  const old = p.lessons[lesson.id];
  save({
    ...p,
    lessons: {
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

/** Save a practice round. `planStep` is the plan step it counts towards, if any. */
export function recordPractice(lesson: Lesson, score: Score, planStep: string | null): void {
  const p = snapshot();
  const check: Check = { day: dayKey(new Date()), wpm: score.wpm, accuracy: score.accuracy };
  save({
    ...p,
    rounds: { ...p.rounds, [lesson.id]: (p.rounds[lesson.id] ?? 0) + 1 },
    checks: lesson.seconds ? [...p.checks, check] : p.checks,
    plan: planStep ? { ...p.plan, [planStep]: (p.plan[planStep] ?? 0) + 1 } : p.plan,
  });
}

/** Save a finished game: its keys and time, and the score if it is the best so far. */
export function recordGame(id: string, score: number, keys: Record<string, KeyStat>, seconds: number): void {
  recordKeys(keys, seconds);
  const p = snapshot();
  if (score > (p.games[id] ?? 0)) save({ ...p, games: { ...p.games, [id]: score } });
}

export function startPlan(): void {
  const p = snapshot();
  if (!p.planStart) save({ ...p, planStart: dayKey(new Date()) });
}

export function setGoal(goal: number): void {
  save({ ...snapshot(), goal });
}

export function openStage(stageId: string): void {
  const p = snapshot();
  if (!p.opened.includes(stageId)) save({ ...p, opened: [...p.opened, stageId] });
}

export const resetProgress = (): void => save(EMPTY);

export const starsFor = (p: CourseProgress | null, id: string): number => p?.lessons[id]?.stars ?? 0;

/** Best passing speed in a lesson or a saved piece of code, or 0. */
export const bestFor = (p: CourseProgress | null, id: string): number => p?.lessons[id]?.bestWpm ?? 0;

const TOPICS = new Set(TOPIC_STAGES.map((s) => s.id));

export function isUnlocked(p: CourseProgress | null, lesson: Lesson): boolean {
  if (lesson.number === 1 || TOPICS.has(lesson.stageId) || starsFor(p, lesson.id) > 0) return true;
  if (starsFor(p, LESSONS[lesson.number - 2].id) > 0) return true;
  const stage = STAGES.find((s) => s.id === lesson.stageId);
  return stage?.lessons[0].id === lesson.id && !!p?.opened.includes(lesson.stageId);
}

/** The next lesson of the course to take: the first open, unfinished one in the furthest stage reached. */
export function currentLesson(p: CourseProgress | null): Lesson {
  let furthest = -1;
  COURSE.forEach((l, i) => {
    if (starsFor(p, l.id) > 0) furthest = i;
  });
  const openedFirst = (p?.opened ?? [])
    .map((id) => STAGES.find((s) => s.id === id)?.lessons[0])
    .filter((l): l is Lesson => !!l && starsFor(p, l.id) === 0)
    .sort((a, b) => b.number - a.number)[0];
  if (openedFirst && openedFirst.number - 1 > furthest) return openedFirst;
  return COURSE[Math.min(furthest + 1, COURSE.length - 1)];
}

const isLetter = (c: string) => /^[a-z]$/.test(c);
const meanMs = (stats: KeyStat[]): number => {
  const timed = stats.reduce((n, s) => n + (s.timed ?? 0), 0);
  return timed ? stats.reduce((n, s) => n + (s.ms ?? 0), 0) / timed : 0;
};

/** How much slower than your average letter a key is: 1.5 means half as slow again. */
export function slowness(p: CourseProgress, char: string): number {
  const average = meanMs(Object.entries(p.keys).filter(([c]) => isLetter(c)).map(([, s]) => s));
  const s = p.keys[char];
  return average && (s?.timed ?? 0) >= 6 ? meanMs([s]) / average : 1;
}

/** How much slower than your average pair: 1.5 means half as slow again. */
export function pairSlowness(p: CourseProgress, pair: string): number {
  const average = meanMs(Object.values(p.pairs));
  const s = p.pairs[pair];
  return average && s?.timed >= 4 ? meanMs([s]) / average : 1;
}

/** Letter pairs that cost the most time in all: slow ones first, and the more often typed the sooner. */
export const slowPairs = (p: CourseProgress, limit = 4): string[] =>
  Object.entries(p.pairs)
    .map(([pair, s]): [string, number, number] => [pair, pairSlowness(p, pair), s.timed])
    .filter(([, slow]) => slow >= 1.25)
    .sort(([, a, n], [, b, m]) => (b - 1) * m - (a - 1) * n)
    .slice(0, limit)
    .map(([pair]) => pair);

/** Characters typed right almost every time, over enough presses to be sure. */
export const mastered = (p: CourseProgress): Set<string> =>
  new Set(Object.entries(p.keys).filter(([, s]) => s.hits >= 40 && s.hits / (s.hits + s.misses) >= 0.95).map(([c]) => c));

/** Keys that cost the most time, worst first: often missed, or slow letters. Needs a few presses to count. */
export function weakKeys(p: CourseProgress, limit = 5): string[] {
  const cost = ([c, s]: [string, KeyStat]) => {
    const missed = s.misses / (s.hits + s.misses);
    // Symbols are slower for everyone, so only letters are judged on speed.
    const slow = isLetter(c) ? slowness(p, c) - 1 : 0;
    return (missed > 0.05 ? missed * 4 : 0) + (slow > 0.35 ? slow : 0);
  };
  return Object.entries(p.keys)
    .filter(([c, s]) => c !== ' ' && c !== '\n' && s.hits + s.misses >= 6)
    .map((e): [string, number] => [e[0], cost(e)])
    .filter(([, n]) => n > 0)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([c]) => c);
}

/** Speed for sprints: a little above the last check, which is where speed grows. */
export function practicePace(p: CourseProgress): number {
  const last = p.checks.at(-1);
  return last ? Math.min(150, Math.max(15, Math.round(last.wpm * 1.1) + 1)) : 20;
}

/** Code is slower to type than prose, so a first try at a piece of code aims lower. */
export const codePace = (p: CourseProgress): number => Math.round(practicePace(p) * 0.7);

/** Characters practice may use: only what someone on the plan has learned, or the whole keyboard for everyone else. */
export function practiceChars(p: CourseProgress): string {
  const learned = new Set(LESSONS.filter((l) => starsFor(p, l.id) > 0).flatMap((l) => l.keys));
  const enough = [...learned].filter(isLetter).length >= 12;
  return p.planStart && enough ? [...learned, ' ', '\n'].join('') : ALL_CHARS;
}

/** Seconds of practice today. */
export const secondsToday = (p: CourseProgress): number => p.days[dayKey(new Date())] ?? 0;

export interface Span {
  seconds: number;
  /** Days with any practice. */
  days: number;
  /** Fastest accurate check, or 0. */
  best: number;
}

/** Practice over `length` days, the last of them `ago` days before today. */
export function span(p: CourseProgress, length: number, ago = 0, today = new Date()): Span {
  const keys = Array.from({ length }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - ago - i);
    return dayKey(d);
  });
  const practised = keys.map((k) => p.days[k] ?? 0).filter((s) => s > 0);
  return {
    seconds: practised.reduce((a, b) => a + b, 0),
    days: practised.length,
    best: Math.max(0, ...p.checks.filter((c) => keys.includes(c.day) && c.accuracy >= PASS_ACCURACY).map((c) => c.wpm)),
  };
}

export interface FingerStat {
  finger: FingerName;
  presses: number;
  /** Misses in every 100 presses. */
  missed: number;
  /** Average milliseconds for its letters, or 0 when it has too few. */
  ms: number;
}

export const FINGERS: FingerName[] = ['left-pinky', 'left-ring', 'left-middle', 'left-index', 'right-index', 'right-middle', 'right-ring', 'right-pinky'];

/** How each finger does, from the left little finger to the right one. */
export const byFinger = (p: CourseProgress): FingerStat[] =>
  FINGERS.map((finger) => {
    const own = Object.entries(p.keys).filter(([c]) => strokeFor(c)?.key.finger === finger);
    const presses = own.reduce((n, [, s]) => n + s.hits + s.misses, 0);
    const misses = own.reduce((n, [, s]) => n + s.misses, 0);
    const letters = own.filter(([c]) => isLetter(c)).map(([, s]) => s);
    const timed = letters.reduce((n, s) => n + s.timed, 0);
    return { finger, presses, missed: presses ? (misses / presses) * 100 : 0, ms: timed >= 10 ? Math.round(meanMs(letters)) : 0 };
  });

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
