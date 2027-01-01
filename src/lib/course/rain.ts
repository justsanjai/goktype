import type { KeyStat } from './engine.ts';
import { pick, typeable, wordsFor, type Random } from './parts.ts';
import { CODE_WORDS, WORD_POOL } from './words.ts';

/** Word rain: words fall, and typing one clears it before it lands. */
export interface Drop {
  id: number;
  text: string;
  /** Where it falls, from 0 (left) to 1 (right). */
  x: number;
  /** Seconds from top to bottom. */
  seconds: number;
  typed: number;
}

export interface Rain {
  phase: 'ready' | 'playing' | 'paused' | 'over';
  drops: Drop[];
  /** The word being typed. */
  target: number | null;
  lives: number;
  cleared: number;
  spawned: number;
  /** Characters typed in cleared words. */
  chars: number;
  keys: Record<string, KeyStat>;
  /** Counts wrong keys, so the page can react to each one. */
  slips: number;
}

export type RainEvent =
  | { type: 'start' | 'pause' | 'release' }
  | { type: 'spawn'; words: string[]; x: number }
  | { type: 'key'; char: string }
  | { type: 'land'; id: number };

export const LIVES = 3;

export const newRain: Rain = { phase: 'ready', drops: [], target: null, lives: LIVES, cleared: 0, spawned: 0, chars: 0, keys: {}, slips: 0 };

/** Milliseconds until the next word: a little slower than you type at first, then faster with every word. */
export const spawnDelay = (pace: number, cleared: number): number => Math.max(350, (60_000 / Math.max(12, pace * 0.65)) * 0.975 ** cleared);

const fallSeconds = (cleared: number) => Math.max(5, 12 - cleared * 0.1);

function count(keys: Rain['keys'], char: string, hit: boolean): Rain['keys'] {
  const old = keys[char] ?? { hits: 0, misses: 0, ms: 0, timed: 0 };
  return { ...keys, [char]: { ...old, hits: old.hits + (hit ? 1 : 0), misses: old.misses + (hit ? 0 : 1) } };
}

export function rain(s: Rain, e: RainEvent): Rain {
  switch (e.type) {
    case 'start':
      return s.phase === 'over' ? s : { ...s, phase: 'playing' };
    case 'pause':
      return s.phase === 'playing' ? { ...s, phase: 'paused' } : s;
    case 'release':
      return { ...s, target: null, drops: s.drops.map((d) => (d.id === s.target ? { ...d, typed: 0 } : d)) };
    case 'spawn': {
      // No two words on screen start with the same letter, so the first key always picks one.
      const taken = new Set(s.drops.map((d) => d.text[0]));
      const text = e.words.find((w) => !taken.has(w[0]));
      if (s.phase !== 'playing') return s;
      const spawned = s.spawned + 1;
      if (!text) return { ...s, spawned };
      return { ...s, spawned, drops: [...s.drops, { id: spawned, text, x: e.x, seconds: fallSeconds(s.cleared), typed: 0 }] };
    }
    case 'land': {
      if (!s.drops.some((d) => d.id === e.id)) return s;
      const lives = s.lives - 1;
      return {
        ...s,
        lives,
        drops: s.drops.filter((d) => d.id !== e.id),
        target: s.target === e.id ? null : s.target,
        phase: lives ? s.phase : 'over',
      };
    }
    case 'key': {
      if (s.phase !== 'playing') return s;
      const drop = s.drops.find((d) => (s.target === null ? d.text[0] === e.char : d.id === s.target));
      if (!drop) return { ...s, slips: s.slips + 1 };
      const expected = drop.text[drop.typed];
      if (expected !== e.char) return { ...s, slips: s.slips + 1, keys: count(s.keys, expected, false) };
      const keys = count(s.keys, e.char, true);
      if (drop.typed + 1 < drop.text.length)
        return { ...s, keys, target: drop.id, drops: s.drops.map((d) => (d === drop ? { ...d, typed: d.typed + 1 } : d)) };
      return { ...s, keys, target: null, cleared: s.cleared + 1, chars: s.chars + drop.text.length, drops: s.drops.filter((d) => d !== drop) };
    }
  }
}

/** A few words to choose the next one from. Every other word has one of your weak keys. */
export function rainWords(weak: string[], known: string, rnd: Random): string[] {
  const all = typeable([...CODE_WORDS, ...WORD_POOL], known).filter((w) => w.length >= 3 && w.length <= 9);
  const hard = wordsFor(weak.filter((k) => /[a-z]/.test(k)), known).filter((w) => w.length >= 3 && w.length <= 9);
  const from = hard.length > 8 && rnd() < 0.5 ? hard : all;
  return Array.from({ length: 12 }, () => pick<string>(from, rnd));
}
