import type { LessonKind } from './curriculum.ts';

/** What is written down for a lesson. Its id, number and known keys follow from its place in the course. */
export interface Draft {
  title: string;
  kind: LessonKind;
  keys?: string;
  tip: string;
  goalWpm?: number;
  text?: string;
  lang?: string;
  use?: string;
}

export interface StageDraft {
  id: string;
  title: string;
  summary: string;
  goalWpm: number;
  /** About one part of the job rather than new keys: open from the start, in any order. */
  topic?: boolean;
  lessons: Draft[];
}

export const pair = (keys: string) => keys.split('').join(' and ');

export const intro = (keys: string, tip: string, title = pair(keys), use?: string): Draft => ({ title, kind: 'intro', keys, tip, use });

export const words = (keys: string, title = `Words with ${pair(keys)}`): Draft => ({
  title,
  kind: 'words',
  keys,
  tip: 'Return each finger to its home key before the next reach.',
});

export const code = (lang: string, title: string, lines: string[], tip = 'Indentation is added for you after Enter.'): Draft => ({
  title,
  kind: 'code',
  lang,
  tip,
  text: lines.join('\n'),
});

export const text = (title: string, tip: string, body: string): Draft => ({ title, kind: 'text', tip, text: body });

export const check = (title: string, body?: string, goalWpm?: number): Draft => ({
  title,
  kind: 'check',
  tip: 'A mix of everything so far. Accuracy first, speed second.',
  text: body,
  goalWpm,
});
