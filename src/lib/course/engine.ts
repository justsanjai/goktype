/**
 * Lesson typing engine. The cursor only moves on the right key, so a learner never
 * leaves a mistake behind, and every position counts once towards accuracy.
 */
export interface KeyStat {
  hits: number;
  misses: number;
  /** Total milliseconds over the `timed` presses that were right first time. */
  ms: number;
  timed: number;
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
  /** Milliseconds each position took to get right, counted from the key before it. */
  times: readonly number[];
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
  // A piece cut from the middle of a file can start indented, and indentation is never typed.
  pos: Math.max(0, text.search(/\S/)),
  missed: new Set(),
  typed: 0,
  activeMs: 0,
  lastAt: null,
  times: [],
});

export const isDone = (run: Run): boolean => run.pos >= run.text.length;

export function press(run: Run, char: string, now: number): Run {
  if (isDone(run)) return run;
  const gap = run.lastAt === null ? 0 : Math.min(MAX_GAP_MS, Math.max(0, now - run.lastAt));
  const activeMs = run.activeMs + gap;
  const expected = run.text[run.pos];

  if (char !== expected) {
    const missed = run.missed.has(run.pos) ? run.missed : new Set(run.missed).add(run.pos);
    return { ...run, missed, activeMs, lastAt: now };
  }

  const times = [...run.times];
  times[run.pos] = gap;
  let pos = run.pos + 1;
  // A code editor indents the next line for you, so lessons do too.
  if (expected === '\n') while (run.text[pos] === ' ') pos++;
  return { ...run, pos, typed: run.typed + 1, activeMs, lastAt: now, times };
}

/** Score a lesson from its parts. `timedSeconds` is the length of a timed check, which has no breaks to leave out. */
export function scoreRuns(runs: Run[], goalWpm: number, timedSeconds?: number): Score {
  const sum = (of: (r: Run) => number) => runs.reduce((n, r) => n + of(r), 0);
  const typed = sum((r) => r.typed);
  const accuracy = typed ? Math.floor(((typed - sum((r) => r.missed.size)) / typed) * 100) : 0;
  const ms = timedSeconds ? timedSeconds * 1000 : sum((r) => r.activeMs);
  // The clock starts on the first key of each part, so that key itself took no measured time.
  const chars = timedSeconds ? typed : sum((r) => Math.max(0, r.typed - 1));
  const wpm = ms > 0 ? Math.round(chars / 5 / (ms / 60000)) : 0;
  const stars =
    accuracy < PASS_ACCURACY ? 0 : accuracy < GOOD_ACCURACY ? 1 : wpm < goalWpm ? 2 : 3;
  return { accuracy, wpm, stars, seconds: Math.round(ms / 1000) };
}

const LOWER = /[a-z]/;

/** The same counts for every two letters typed in a row. The time is how long the second one took. */
export function pairStats(...runs: Run[]): Record<string, KeyStat> {
  const out: Record<string, KeyStat> = {};
  for (const { text, pos, missed, times } of runs) {
    for (let i = 1; i < pos; i++) {
      // After a mistake the hand is out of place, so the key that follows says nothing about the pair.
      if (!LOWER.test(text[i - 1]) || !LOWER.test(text[i]) || missed.has(i - 1)) continue;
      const stat = (out[text[i - 1] + text[i]] ??= { hits: 0, misses: 0, ms: 0, timed: 0 });
      if (missed.has(i)) {
        stat.misses++;
        continue;
      }
      stat.hits++;
      if (times[i]) {
        stat.ms += times[i];
        stat.timed++;
      }
    }
  }
  return out;
}

/** Per-character hits, misses and time for everything typed so far. */
export function keyStats(...runs: Run[]): Record<string, KeyStat> {
  const out: Record<string, KeyStat> = {};
  for (const run of runs) {
    let lineStart = true;
    for (let i = 0; i < run.pos; i++) {
      const c = run.text[i];
      if (lineStart && c === ' ') continue;
      lineStart = c === '\n';
      const stat = (out[c] ??= { hits: 0, misses: 0, ms: 0, timed: 0 });
      if (run.missed.has(i)) {
        stat.misses++;
        continue;
      }
      stat.hits++;
      if (run.times[i]) {
        stat.ms += run.times[i];
        stat.timed++;
      }
    }
  }
  return out;
}
