import { ALL_CHARS, type Lesson } from './curriculum.ts';
import type { Part } from './parts.ts';

export interface OwnCode {
  id: string;
  title: string;
  text: string;
}

const MAX_LINES = 200;
const STEP_LINES = 10;

const PLAIN: [RegExp, string][] = [
  [/\r\n?/g, '\n'],
  [/\t/g, '  '],
  [/[‘’‚′]/g, "'"],
  [/[“”„″]/g, '"'],
  [/[‐-―−]/g, '-'],
  [/…/g, '...'],
  [/\u00a0/g, ' '],
];

const indentOf = (line: string) => line.length - line.trimStart().length;

/** Removes the indentation every line shares. */
function dedent(lines: string[]): string[] {
  const least = Math.min(...lines.filter(Boolean).map(indentOf));
  return lines.map((l) => l.slice(least));
}

/** Pasted text as something that can be typed: plain quotes, no tabs, and only keys that are on the keyboard. */
export function cleanCode(raw: string): string {
  const plain = PLAIN.reduce((text, [from, to]) => text.replace(from, to), raw);
  const lines = [...plain]
    .filter((c) => c === '\n' || c === ' ' || ALL_CHARS.includes(c))
    .join('')
    .split('\n')
    .map((l) => l.trimEnd())
    // One blank line in a row is enough to type.
    .filter((l, i, all) => l || (i > 0 && all[i - 1]))
    .slice(0, MAX_LINES);
  while (lines.length && !lines.at(-1)) lines.pop();
  return lines.some(Boolean) ? dedent(lines).join('\n') : '';
}

/** Steps of about ten lines, cut at a blank line where there is one nearby. */
export function codeParts(text: string): Part[] {
  const lines = text.split('\n');
  const parts: Part[] = [];
  for (let from = 0; from < lines.length; ) {
    let to = Math.min(lines.length, from + STEP_LINES);
    if (to < lines.length) {
      const blank = lines.slice(from, to + 1).lastIndexOf('');
      if (blank >= 4) to = from + blank;
      // Two lines on their own are not worth a step.
      else if (lines.length - to <= 2) to = lines.length;
    }
    const body = lines.slice(from, to);
    while (body.length && !body.at(-1)) body.pop();
    while (body.length && !body[0]) body.shift();
    if (body.length) parts.push({ title: `Lines ${from + 1} to ${to}`, text: dedent(body).join('\n') });
    from = to;
    while (from < lines.length && !lines[from]) from++;
  }
  return parts.length > 1 ? parts : parts.map((p) => ({ ...p, title: 'The whole thing' }));
}

export const ownKey = (id: string): string => `own/${id}`;

/** Your own code as a lesson. With a best speed to beat, a marker moves along at that speed. */
export const ownLesson = (code: OwnCode, best: number, pace: number): Lesson => ({
  id: ownKey(code.id),
  number: 0,
  stageId: 'code',
  title: code.title,
  kind: 'code',
  keys: [],
  known: ALL_CHARS,
  tip: best ? `The marker moves at your best, ${best} words a minute. Stay ahead of it.` : 'Indentation is added for you after Enter.',
  goalWpm: best ? best + 1 : pace,
  pace: best > 0,
  parts: codeParts(code.text),
  keepBest: true,
  home: '/code/own',
  then: { label: 'Your code', href: '/code/own' },
});
