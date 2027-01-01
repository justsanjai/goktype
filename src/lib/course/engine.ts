/**
 * Lesson typing engine. The cursor only moves on the right key, so a learner never
 * leaves a mistake behind, and every position counts once towards accuracy.
 */
export interface KeyStat {
  hits: number;
  misses: number;
}

export interface Run {
  text: string;
  pos: number;
  /** Positions where the first try was wrong. */
  missed: ReadonlySet<number>;
  /** Characters the learner actually typed (auto-skipped indentation is left out). */
  typed: number;
  activeMs: number;
  lastAt: number | null;
}

export interface Score {
  accuracy: number;
  wpm: number;
  stars: 0 | 1 | 2 | 3;
  seconds: number;
}

/** Breaks longer than this are left out of the speed calculation. */
const MAX_GAP_MS = 5000;
export const PASS_ACCURACY = 85;
export const GOOD_ACCURACY = 95;

export const startRun = (text: string): Run => ({
  text,
  pos: 0,
  missed: new Set(),
  typed: 0,
  activeMs: 0,
  lastAt: null,
});

export const isDone = (run: Run): boolean => run.pos >= run.text.length;

export function press(run: Run, char: string, now: number): Run {
  if (isDone(run)) return run;
  const activeMs =
    run.lastAt === null ? 0 : run.activeMs + Math.min(MAX_GAP_MS, Math.max(0, now - run.lastAt));
  const expected = run.text[run.pos];

  if (char !== expected) {
    const missed = run.missed.has(run.pos) ? run.missed : new Set(run.missed).add(run.pos);
    return { ...run, missed, activeMs, lastAt: now };
  }

  let pos = run.pos + 1;
  // A code editor indents the next line for you, so lessons do too.
  if (expected === '\n') while (run.text[pos] === ' ') pos++;
  return { ...run, pos, typed: run.typed + 1, activeMs, lastAt: now };
}

export function scoreRun(run: Run, goalWpm: number): Score {
  const accuracy = run.typed ? Math.floor(((run.typed - run.missed.size) / run.typed) * 100) : 0;
  // The clock starts on the first key, so that key itself took no measured time.
  const minutes = run.activeMs / 60000;
  const wpm = minutes > 0 ? Math.round(Math.max(0, run.typed - 1) / 5 / minutes) : 0;
  const stars =
    accuracy < PASS_ACCURACY ? 0 : accuracy < GOOD_ACCURACY ? 1 : wpm < goalWpm ? 2 : 3;
  return { accuracy, wpm, stars, seconds: Math.round(run.activeMs / 1000) };
}

/** Per-character hits and misses for the part of the text typed so far. */
export function keyStats(run: Run): Record<string, KeyStat> {
  const out: Record<string, KeyStat> = {};
  let lineStart = false;
  for (let i = 0; i < run.pos; i++) {
    const c = run.text[i];
    if (lineStart && c === ' ') continue;
    lineStart = c === '\n';
    const stat = (out[c] ??= { hits: 0, misses: 0 });
    if (run.missed.has(i)) stat.misses++;
    else stat.hits++;
  }
  return out;
}
