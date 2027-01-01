import { STAGES, type Lesson } from './curriculum.ts';
import type { Run } from './engine.ts';
import { KEYS, strokeFor } from './keyboard.ts';
import { CODE_WORDS, COMMON_WORDS, WORD_POOL } from './words.ts';

/** One step of a lesson: a short text with its own instruction. */
export interface Part {
  title: string;
  /** Replaces the lesson's own tip. */
  tip?: string;
  text: string;
  /** Show large tiles, one short group at a time. */
  tiles?: boolean;
  /** Leave out the speed marker, for a step about accuracy. */
  unpaced?: boolean;
}

// ── Helpers ────────────────────────────────────────────────────

export type Random = () => number;

/** Small seeded generator, so a lesson reads the same on the server and in the browser. */
export function seeded(seed: string): Random {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(list: readonly T[] | string, rnd: Random) => list[Math.floor(rnd() * list.length)] as T;

/** `count` items in random order. An item repeats only once the whole list has been used. */
export function sample<T>(list: readonly T[], count: number, rnd: Random): T[] {
  const out: T[] = [];
  let bag: T[] = [];
  while (out.length < count && list.length) {
    if (!bag.length) bag = [...list];
    out.push(bag.splice(Math.floor(rnd() * bag.length), 1)[0]);
  }
  return out;
}

/** Each item `times` over: "the the the and and and". */
export const repeat = (items: string[], times: number): string => items.flatMap((w) => Array<string>(times).fill(w)).join(' ');

const DEV_WORDS = [...new Set([...CODE_WORDS, ...WORD_POOL])];
const ALL_WORDS = [...new Set([...DEV_WORDS, ...COMMON_WORDS])];

export const typeable = (words: string[], known: string): string[] =>
  words.filter((w) => [...w].every((c) => known.includes(c)));

/** Words with a focus key. Programming words only, as long as there are enough of them. */
export const wordsFor = (focus: string[], known: string): string[] => {
  const withFocus = (words: string[]) => typeable(words, known).filter((w) => focus.some((k) => w.includes(k)));
  const code = withFocus(DEV_WORDS);
  return code.length >= 24 ? code : withFocus(ALL_WORDS);
};

/** The home row key of the finger that types `char`. */
const HOME_KEYS = KEYS.filter((k) => 'asdfjkl;'.includes(k.base) && k.base.length === 1);
const homeKey = (char: string): string => HOME_KEYS.find((k) => k.finger === strokeFor(char)?.key.finger)?.base ?? 'f';

// ── Key drills ─────────────────────────────────────────────────

function meetKeys(keys: string[], rnd: Random): string {
  if (keys.length === 1) {
    const k = keys[0];
    const mates = 'asdfjkl;';
    return Array.from({ length: 10 }, (_, i) => (i % 3 === 0 ? k.repeat(3) : pick<string>(mates, rnd) + k + pick<string>(mates, rnd))).join(' ');
  }
  if (keys.length === 2) {
    const [a, b] = keys;
    return [a + a + a, b + b + b, a + b + a, b + a + b, a + a + b, b + b + a].join(' ');
  }
  if (keys.length === 3) {
    const [a, b, c] = keys;
    return [a + a + a, b + b + b, c + c + c, a + b + c, c + b + a, b + a + c].join(' ');
  }
  // Shift lessons: a capital followed by lowercase home keys, so Shift is tapped rather than held down.
  return evenly(keys.map((k) => k + pick<string>('asdf', rnd) + pick<string>('jkl', rnd)));
}

/** Tiles show two groups at a time, so an odd list gets its first group again. */
export const evenly = (groups: string[]): string => (groups.length % 2 ? [...groups, groups[0]] : groups).join(' ');

/** From the home key to the new key and back, the movement every later word depends on. */
const outAndBack = (keys: string[]): string =>
  evenly(
    keys.flatMap((k) => {
      const h = homeKey(k);
      return [h + k + h, k + h + k, h + h + k];
    })
  );

/** Groups of 3 keys that always include a focus key. */
function mixed(focus: string[], others: string[], count: number, rnd: Random): string {
  return Array.from({ length: count }, (_, g) => {
    const size = 3;
    const at = Math.floor(rnd() * size);
    let group = '';
    for (let i = 0; i < size; i++) {
      const c: string = i === at ? focus[g % focus.length] : pick(rnd() < 0.35 ? focus : others, rnd);
      group += c;
    }
    return group;
  }).join(' ');
}

const letters = (chars: string): string[] => [...chars].filter((c) => /[a-z]/.test(c));

// ── Lesson parts ───────────────────────────────────────────────

function introParts(l: Lesson, rnd: Random): Part[] {
  const { keys, known, use } = l;
  const meet = { title: 'Meet the keys', tiles: true };
  if (!known.includes(' ')) {
    return [
      { ...meet, text: 'ffffjjjjfjfjffjj' },
      { title: 'Change hands', tiles: true, text: 'jfjfjffjjfjjffjf' },
      { title: 'Steady rhythm', tip: 'Same gap between every key. Rhythm matters more than speed.', tiles: true, text: 'fjfjjfjffjfjjffj' },
    ];
  }
  if (keys[0] === ' ') {
    return [
      { ...meet, title: 'Meet the space bar', text: 'f j f j j f j f fff jjj' },
      { title: 'Keep the beat', tip: 'The space is a key like any other. Do not pause before it.', tiles: true, text: 'fjf jfj ffj jjf fjj jff' },
    ];
  }

  const parts: Part[] = [{ ...meet, text: meetKeys(keys, rnd) }];
  const onHomeRow = keys.every((k) => 'asdfghjkl;'.includes(k));
  if (keys.length <= 3 && (!onHomeRow || keys.includes('g'))) {
    parts.push({
      title: 'Out and back',
      tip: 'Reach from the home key, press, and come straight back.',
      tiles: true,
      text: outAndBack(keys),
    });
  }
  const others = letters(known).filter((c) => !keys.includes(c));
  parts.push({
    title: 'Mix with keys you know',
    tip: 'Look at the whole group before you start it.',
    tiles: true,
    text: mixed(keys, others, 10, rnd),
  });
  if (use) {
    parts.push({ title: 'Put them to use', tip: 'Eyes on the screen. Trust your fingers to find the key.', text: use });
  }
  const pool = wordsFor(letters(keys.join('')), known);
  if (pool.length >= 6) {
    parts.push({ title: 'In real words', tip: 'Read the word, then type it in one go.', text: sample(pool, 12, rnd).join(' ') });
  }
  return parts;
}

/** The pieces of a text that are hardest to type: those with the most symbols, capitals and digits. */
function trickyPieces(body: string, count: number): string[] {
  const score = (w: string) => [...w].filter((c) => !/[a-z]/.test(c)).length / Math.sqrt(w.length);
  return [...new Set(body.split(/\s+/))]
    .filter((w) => w.length > 1 && w.length <= 18 && score(w) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, count);
}

/** One line from each of eight lessons, or one sentence when the topic is mostly prose. */
function topicCheck(texts: string[], rnd: Random): string {
  const isCode = texts.filter((t) => t.includes('\n')).length > texts.length / 2;
  const line = (body: string) => {
    const lines = body.split(body.includes('\n') ? '\n' : /(?<=[.?!]) /).map((l) => l.trim());
    return sample(lines.filter((l) => l.length >= 8 && l.length <= 58), 1, rnd);
  };
  return sample(texts.filter((t) => isCode || !t.includes('\n')), 8, rnd).flatMap(line).join(isCode ? '\n' : ' ');
}

/** A lesson as short steps, from single keys to real use. `attempt` changes generated text on a repeat. */
export function lessonParts(lesson: Lesson, attempt = 0): Part[] {
  if (lesson.parts) return lesson.parts;
  const rnd = seeded(`${lesson.id}:${attempt}`);
  const { kind, keys, known, text } = lesson;

  if (kind === 'intro') return introParts(lesson, rnd);

  if (kind === 'check') {
    if (text) return [{ title: 'Check', text }];
    const stage = STAGES.find((s) => s.id === lesson.stageId);
    if (stage?.topic) return [{ title: 'Check', text: topicCheck(stage.lessons.flatMap((l) => l.text ?? []), rnd) }];
    const stageKeys = stage?.lessons.flatMap((l) => l.keys) ?? [];
    return [{ title: 'Check', text: sample(wordsFor(stageKeys, known), 30, rnd).join(' ') }];
  }

  if (text) {
    const pieces = trickyPieces(text, 6);
    const parts: Part[] = pieces.length
      ? [{ title: 'Tricky pieces first', tip: 'Type each piece twice: once carefully, once smoothly.', text: repeat(pieces, 2) }]
      : [];
    parts.push({ title: 'The whole thing', text });
    if (kind === 'text') parts.push({ title: 'Once more, smoother', tip: 'Same text. Aim for an even rhythm, not a faster one.', text });
    return parts;
  }

  if (kind === 'drill') {
    const parts: Part[] = [
      { title: 'Find the keys', text: mixed(keys, keys, 10, rnd), tiles: true },
      { title: 'Different order', tip: 'Look at the whole group before you start it.', text: mixed(keys, keys, 12, rnd), tiles: true },
    ];
    const pool = wordsFor(letters(keys.join('')), known);
    if (pool.length >= 6) parts.push({ title: 'In real words', text: sample(pool, 12, rnd).join(' ') });
    return parts;
  }

  const pool = wordsFor(keys, known);
  const words = sample(pool, 14, rnd);
  return [
    { title: 'Say it twice', tip: 'Type each word twice. Make the second one smoother.', text: repeat(words.slice(0, 7), 2) },
    { title: 'Mixed words', text: words.join(' ') },
    {
      title: 'New words',
      tip: 'Read one word ahead while your fingers finish the current one.',
      text: sample(pool.filter((w) => !words.includes(w)).concat(words.slice(0, 4)), 14, rnd).join(' '),
    },
  ];
}

/** A last step built from the words that went wrong, or that were clearly slower than the rest. */
export function fixPart(parts: Part[], runs: Run[]): Part | null {
  const typed = runs.reduce((n, r) => n + r.typed, 0);
  const average = runs.reduce((n, r) => n + r.activeMs, 0) / Math.max(1, typed);
  const scores = new Map<string, number>();
  runs.forEach((run, i) => {
    for (const { 0: word, index } of run.text.slice(0, run.pos).matchAll(/\S+/g)) {
      if (word.length < 2 || word.length > 18) continue;
      let missed = 0;
      let ms = 0;
      for (let at = index; at < index + word.length; at++) {
        if (run.missed.has(at)) missed++;
        ms += run.times[at] ?? 0;
      }
      const slowness = ms / word.length / (average || 1);
      // Key drills are slow by nature, so only mistakes count there.
      const slow = !parts[i].tiles && word.length > 2 && slowness > 1.6;
      if (missed || slow) scores.set(word, Math.max(scores.get(word) ?? 0, missed * 10 + slowness));
    }
  });
  const words = [...scores].sort(([, a], [, b]) => b - a).slice(0, 4).map(([w]) => w);
  if (!words.length) return null;
  // Groups from a key drill keep the tiles they were first shown in.
  const tiles = parts.some((p) => p.tiles) && words.every((w) => w.length === 3);
  return {
    title: 'Fix what slowed you down',
    tip: 'You missed or paused on these. Repeat each one, slowly enough to get it right.',
    text: repeat(words, tiles ? 4 : 3),
    tiles,
  };
}

// ── Layout ─────────────────────────────────────────────────────

/** Tiles on one screen: two groups of three keys, each followed by a space. */
export const TILES = 8;

/** Greedy wrap into [start, end) ranges. The space after a line's last word belongs to that line. */
function wrap(body: string, width: number): [number, number][] {
  const out: [number, number][] = [];
  let start = 0;
  while (start < body.length) {
    let end = Math.min(body.length, start + width);
    if (end < body.length) {
      const space = body.lastIndexOf(' ', end - 1);
      if (space > start) end = space + 1;
    }
    out.push([start, end]);
    start = end;
  }
  return out;
}

/** Few lines of similar length. Repeats of a word stay on one line, even if that takes an extra line. */
function wrapEvenly(body: string, width: number): [number, number][] {
  const words = [...body.matchAll(/\S+\s*/g)].map((m) => ({ start: m.index, end: m.index + m[0].length, word: m[0].trim() }));
  // best[i] is the cheapest way to lay out the words from i on.
  const best: { cost: number; next: number }[] = Array(words.length + 1).fill({ cost: 0, next: 0 });
  for (let i = words.length - 1; i >= 0; i--) {
    best[i] = { cost: Infinity, next: i + 1 };
    for (let j = i + 1; j <= words.length; j++) {
      const length = words[j - 1].end - words[i].start;
      if (length > width && j > i + 1) break;
      const splitsRepeat = words[j]?.word === words[j - 1].word;
      const cost = 5e3 + (width - length) ** 2 + (splitsRepeat ? 1e4 : 0) + best[j].cost;
      if (cost < best[i].cost) best[i] = { cost, next: j };
    }
  }
  const out: [number, number][] = [];
  for (let i = 0; i < words.length; i = best[i].next) out.push([words[i].start, words[best[i].next - 1].end]);
  return out;
}

/**
 * Split text into [start, end) ranges: screens of tiles, lines of prose (`balanced`), or lines of code.
 */
export function layoutText(body: string, width: number, balanced = false): [number, number][] {
  if (body.includes('\n')) {
    let start = 0;
    return body.split('\n').map((line) => {
      const range: [number, number] = [start, Math.min(body.length, start + line.length + 1)];
      start += line.length + 1;
      return range;
    });
  }
  return balanced ? wrapEvenly(body, width) : wrap(body, width);
}
