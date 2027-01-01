import { ALL_CHARS, LESSONS, type Lesson } from './curriculum.ts';
import { evenly, pick, repeat, sample, seeded, typeable, wordsFor, type Part, type Random } from './parts.ts';
import { CODE_WORDS, COMMON_WORDS, SENTENCES, WORD_POOL } from './words.ts';

export const PRACTICE = {
  check: 'One-minute check',
  keys: 'Your slow and missed keys',
  pairs: 'Letter pairs',
  words: 'Keywords and common words',
  combos: 'Symbol combos',
  phrases: 'Sentence sprints',
  code: 'Code sprints',
} as const;

export type PracticeId = keyof typeof PRACTICE;
export const PRACTICE_IDS = Object.keys(PRACTICE) as PracticeId[];
export const isPracticeId = (id: string): id is PracticeId => Object.hasOwn(PRACTICE, id);

export interface PracticeInput {
  /** Changes the text each time. */
  round: number;
  /** Speed to practise at, in words a minute. */
  pace: number;
  /** Speed the one-minute check is measured against. */
  goal: number;
  /** Keys to work on, worst first. */
  weak: string[];
  /** Letter pairs to work on, worst first. */
  pairs: string[];
  /** Characters practice may use. */
  known: string;
}

/** The letter pairs that come up most, which is where speed is won. */
const PAIRS =
  'th he in er an re on at en nd ti es or te of ed is it al ar st to nt ng se ha as ou io le ve co me de hi ri ro ic ne ea ra ce li ch ll ma si om ur'.split(' ');

const CODE_LINES = [
  ...new Set(
    LESSONS.filter((l) => l.kind === 'code')
      .flatMap((l) => l.text?.split('\n') ?? [])
      .map((line) => line.trim())
      .filter((line) => line.length >= 14 && line.length <= 46 && !/^[<>=]{7}/.test(line))
  ),
];

function pairParts(slow: string[], known: string, rnd: Random): Part[] {
  const words = typeable([...new Set([...CODE_WORDS, ...WORD_POOL])], known);
  const usable = (list: string[]) => list.filter((p) => words.filter((w) => w.includes(p)).length >= 7);
  const own = usable(slow).slice(0, 3);
  return [...own, ...sample(usable(PAIRS).filter((p) => !own.includes(p)), 4 - own.length, rnd)].map((p) => ({
    title: own.includes(p) ? `A slow one: "${p}"` : `The pair "${p}"`,
    tip: 'Play the two letters as one quick roll, then keep that roll inside the words.',
    text: [p, p, p, ...sample(words.filter((w) => w.includes(p)), 7, rnd)].join(' '),
  }));
}

function wordParts(known: string, rnd: Random): Part[] {
  const keywords = typeable(CODE_WORDS, known);
  const common = typeable(COMMON_WORDS, known);
  const eight = sample([...sample(keywords, 5, rnd), ...sample(common, 3, rnd)], 8, rnd);
  return [
    { title: 'Make it automatic', tip: 'Three times each. By the third, type the word as one movement.', text: repeat(eight, 3) },
    { title: 'Same words, mixed', tip: 'Stay ahead of the marker.', text: sample([...eight, ...eight], 16, rnd).join(' ') },
    {
      title: 'Fresh words',
      tip: 'Read one word ahead while your fingers finish the current one.',
      text: sample([...sample(keywords, 8, rnd), ...sample(typeable(WORD_POOL, known), 7, rnd), ...sample(common, 7, rnd)], 22, rnd).join(' '),
    },
  ];
}

/** Symbols that belong together, with the code they appear in. */
const COMBOS: [combo: string, uses: string][] = [
  ['()', 'run() get(id) add(1, 2) len(list)'],
  [') {', 'if (ok) { while (true) { for (a of b) {'],
  ['();', 'init(); save(); res.json(); next();'],
  ['=>', '(a) => a () => {} x => x + 1 (e) => run(e)'],
  ['[]', 'rows[i] args[0] [] [1, 2] list[n - 1]'],
  ['==', 'a == b x == 0 a === b id === null'],
  ['!=', 'a != b n != 0 a !== b x !== null'],
  ['+=', 'i += 1 sum += n x -= 1 total *= 2'],
  ['&&', 'a && b ok && run() x && x.id a && !b'],
  ['||', 'a || b x || 0 name || "guest" a || !b'],
  ['<=', 'i <= 10 a >= b n <= max x >= 0'],
  ['""', '"id" name = "" "ok", "a" + "b" ["x", "y"]'],
  ['{}', '{} { id } {a: 1} useState({}) { ...rest }'],
  ['${', '`${id}` `/api/${id}` `${a}-${b}`'],
  ['?.', 'user?.id list?.[0] a ?? b res?.data'],
  ['</', '</div> <p> </p> <br /> </form> <li>'],
  ['->', 'fn() -> int p->next -> str x->id'],
  ['::', 'std::io Vec::new() a::b String::from("a")'],
];

function comboParts(known: string, rnd: Random): Part[] {
  const taught = COMBOS.filter((c) => c.every((text) => [...text].every((k) => known.includes(k))));
  return sample(taught.length >= 4 ? taught : COMBOS, 4, rnd).map(([combo, uses]) => ({
    title: `One move: ${combo}`,
    tip: 'Roll through the symbols without lifting your hand, then use them in code.',
    text: `${repeat([combo], 4)} ${uses}`,
  }));
}

function keyParts(weak: string[], known: string, rnd: Random): Part[] {
  const near = () => pick<string>('asdf', rnd) + pick<string>('jkl', rnd);
  const pool = wordsFor(weak.filter((k) => /[a-z]/.test(k)), known);
  const symbols = weak.filter((k) => !/[a-z]/i.test(k));
  const coded = typeable(CODE_LINES, known).filter((line) => symbols.some((k) => line.includes(k)));
  const parts: Part[] = [
    {
      title: 'The keys on their own',
      tip: 'Go slowly enough to get every key right the first time.',
      tiles: true,
      text: evenly(weak.flatMap((k) => [k + k + k, near()[0] + k + near()[1], k + near()])),
    },
  ];
  if (pool.length) {
    const words = sample(pool, 8, rnd);
    parts.push({ title: 'In words, twice each', text: repeat(words, 2) });
    parts.push({ title: 'In fresh words', text: sample(pool, 18, rnd).join(' ') });
  }
  if (coded.length) parts.push({ title: 'In code', text: sample(coded, Math.min(3, coded.length), rnd).join('\n') });
  return parts;
}

const sprintParts = (lines: string[], join: string): Part[] =>
  lines.flatMap((line, i) => [
    { title: `Sprint ${i + 1}, accurately`, tip: 'First time: no mistakes, any speed.', text: line, unpaced: true },
    { title: `Sprint ${i + 1}, faster`, tip: 'Again, twice. Stay ahead of the marker.', text: line + join + line },
  ]);

/** Practice made for one person: their pace, their weak keys and the keys they have learned. */
export function practiceLesson(id: PracticeId, { round, pace, goal, weak, pairs, known }: PracticeInput): Lesson {
  const rnd = seeded(`${id}:${round}:${weak.join('')}`);
  const typeableCode = typeable(CODE_LINES, known);
  const focus = weak.length ? weak : typeable(['e', 'a', 't', 'i', 'r', 's'], known);
  const base = { id, number: 0, stageId: 'practice', title: PRACTICE[id], keys: [], known, goalWpm: pace, pace: true };
  switch (id) {
    case 'check':
      return {
        ...base,
        kind: 'check',
        tip: 'The clock starts on your first key. Type normally and keep your eyes on the screen.',
        goalWpm: goal,
        pace: false,
        known: ALL_CHARS,
        seconds: 60,
        // Enough for 250 words a minute.
        parts: [{ title: 'One minute', text: sample(SENTENCES, 22, rnd).join(' ') }],
      };
    case 'keys':
      return {
        ...base,
        kind: 'drill',
        keys: focus,
        pace: false,
        tip: weak.length ? 'These keys cost you the most time right now.' : 'No weak keys right now, so here are some of the most used letters.',
        parts: keyParts(focus, known, rnd),
      };
    case 'pairs':
      return { ...base, kind: 'words', tip: 'Speed comes from rolling through common pairs.', parts: pairParts(pairs, known, rnd) };
    case 'words':
      return { ...base, kind: 'words', tip: 'Stay ahead of the marker.', parts: wordParts(known, rnd) };
    case 'combos':
      return { ...base, kind: 'text', tip: 'Stay ahead of the marker.', parts: comboParts(known, rnd) };
    case 'phrases':
      return { ...base, kind: 'text', known: ALL_CHARS, tip: 'Stay ahead of the marker.', parts: sprintParts(sample(SENTENCES, 3, rnd), ' ') };
    case 'code':
      return { ...base, kind: 'code', tip: 'Stay ahead of the marker.', parts: sprintParts(sample(typeableCode.length >= 8 ? typeableCode : CODE_LINES, 3, rnd), '\n') };
  }
}
