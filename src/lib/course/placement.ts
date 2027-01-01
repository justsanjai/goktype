import { ALL_CHARS, STAGES, type Lesson } from './curriculum.ts';
import { scoreRuns, type Run } from './engine.ts';

interface Trial {
  /** Where to begin if this part is not yet comfortable. */
  stageId: string;
  title: string;
  text: string;
  /** Words a minute that count as comfortable. */
  wpm: number;
}

const ACCURACY = 90;

const TRIALS: Trial[] = [
  {
    stageId: 'home-row',
    title: 'Letters',
    text: 'when the build breaks just fix one small thing at a time and push it quickly before you move on to the next',
    wpm: 25,
  },
  { stageId: 'shift', title: 'Capitals and punctuation', text: 'Yes, I checked. Is Anna\'s "fix" ready? No: wait for the review; then ship it!', wpm: 22 },
  { stageId: 'numbers', title: 'Numbers', text: 'port 8080, 24 hours, 365 days, 1920 by 1080, 64 bits', wpm: 16 },
  { stageId: 'symbols', title: 'Symbols', text: 'const big = list.filter((x) => x > 10);\nif (a !== b && ok) { run(`/api/${id}`); }', wpm: 16 },
];
/** Everything was comfortable, so only the code itself is left to practise. */
const AFTER = 'patterns';

export const placementLesson: Lesson = {
  id: 'start',
  number: 0,
  stageId: 'start',
  title: 'Find your starting point',
  kind: 'text',
  keys: [],
  known: ALL_CHARS,
  tip: 'Type the way you do today. Fixing mistakes is part of it.',
  goalWpm: 25,
  parts: TRIALS.map(({ title, text }) => ({ title, text })),
  home: '/',
};

/** The stage to begin with: the first part that was not accurate or quick enough. */
export function placement(runs: Run[]): string {
  const stuck = TRIALS.find(({ wpm }, i) => {
    const score = scoreRuns([runs[i]], 0);
    return score.accuracy < ACCURACY || score.wpm < wpm;
  });
  return stuck?.stageId ?? AFTER;
}

const MESSAGE: Record<string, string> = {
  'home-row': 'Begin with the home row. New finger habits need the first lessons, even if you already type with two fingers.',
  shift: 'Your letters are comfortable. Capitals and punctuation are next.',
  numbers: 'Letters and punctuation are comfortable. The number row is next.',
  symbols: 'Most keys are comfortable. Brackets and operators are next.',
  [AFTER]: 'You know the whole keyboard. Go straight to naming styles and real code.',
};

/** What to tell someone after the check, and where to send them. */
export function verdict(stageId: string) {
  const stage = STAGES.find((s) => s.id === stageId)!;
  return {
    headline: `Start at ${stage.title.toLowerCase()}`,
    message: MESSAGE[stageId],
    next: { label: `Start: ${stage.lessons[0].title}`, href: `/lesson/${stage.lessons[0].id}` },
  };
}
