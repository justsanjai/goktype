import { lessonById, nextLesson, STAGES, type Lesson } from './curriculum.ts';
import { PASS_ACCURACY } from './engine.ts';
import { GOAL_WPM, PRACTICE, type PracticeId } from './practice.ts';
import type { CourseProgress } from './progress.ts';

export type Step =
  | { kind: 'lessons'; title: string; lessons: string[] }
  | { kind: 'practice'; title: string; practice: PracticeId; rounds: number };

export interface Day {
  title: string;
  summary: string;
  steps: Step[];
}

const lessons = (title: string, stageId: string, from: number, to: number): Step => ({
  kind: 'lessons',
  title,
  lessons: STAGES.find((s) => s.id === stageId)!.lessons.slice(from - 1, to).map((l) => l.id),
});
const practice = (id: PracticeId, rounds = 1): Step => ({ kind: 'practice', title: PRACTICE[id], practice: id, rounds });

/** Letters first, then the keys code is made of. Real code and speed work take over from day 5. */
export const DAYS: Day[] = [
  {
    title: 'Home row and your first reaches',
    summary: 'Measure where you start, however you type today. Then begin again with the right fingers.',
    steps: [practice('check'), lessons('Home row', 'home-row', 1, 10), lessons('E, I, R and U', 'top-row', 1, 4)],
  },
  {
    title: 'Most of the alphabet',
    summary: 'You will feel slower than usual today. That is your fingers swapping old habits for new ones.',
    steps: [practice('keys'), lessons('Finish the top row', 'top-row', 5, 11), lessons('V, M, B and N', 'bottom-row', 1, 4)],
  },
  {
    title: 'The whole alphabet and Shift',
    summary: 'The last letters, file paths, then capitals. From tonight every keyword is within reach.',
    steps: [
      lessons('Finish the alphabet', 'bottom-row', 5, 12),
      lessons('Capitals and class names', 'shift', 1, 3),
      practice('words', 2),
      practice('check'),
    ],
  },
  {
    title: 'Quotes, numbers and brackets',
    summary: 'The keys that ordinary typing courses leave out and every line of code needs.',
    steps: [
      lessons('Quotes, colons and commit messages', 'shift', 4, 6),
      lessons('Numbers', 'numbers', 1, 6),
      lessons('Brackets', 'symbols', 1, 4),
      practice('words', 2),
      practice('check'),
    ],
  },
  {
    title: 'Operators and naming styles',
    summary: 'Equals, arrows, camelCase and snake_case, until they feel like ordinary words.',
    steps: [
      practice('keys'),
      lessons('Hyphen', 'numbers', 7, 7),
      lessons('Equals to percent', 'symbols', 5, 10),
      lessons('New lines and naming styles', 'patterns', 1, 3),
      practice('combos', 2),
      practice('words', 2),
      practice('phrases'),
      practice('check'),
    ],
  },
  {
    title: 'Real code',
    summary: 'Complete snippets, then short sprints just above your comfortable pace.',
    steps: [
      practice('keys'),
      lessons('Dollar and backtick', 'symbols', 12, 13),
      lessons('Arrows and logic', 'patterns', 5, 6),
      lessons('JavaScript and TypeScript', 'real-code', 1, 3),
      lessons('Python', 'real-code', 6, 6),
      practice('combos', 2),
      practice('code', 3),
      practice('words', 3),
      practice('phrases', 2),
      practice('check'),
    ],
  },
  {
    title: 'Push for 60',
    summary: 'Warm up, sprint, then take the check three times. Your best one counts.',
    steps: [
      practice('keys'),
      practice('pairs', 2),
      practice('words', 4),
      practice('code', 3),
      practice('phrases', 4),
      practice('check', 3),
    ],
  },
];

/** Every day after the first seven, until the goal is met. */
const EXTRA_DAY: Day = {
  title: 'Another speed day',
  summary: 'Same routine, new code. The pace follows your last check, so it rises as you do.',
  steps: [practice('keys'), practice('combos'), practice('words', 3), practice('code', 3), practice('phrases', 3), practice('check', 2)],
};

export const dayAt = (n: number): Day => DAYS[n - 1] ?? EXTRA_DAY;

export const stepKey = (day: number, index: number): string => `${day}.${index}`;

/** How much of a step is finished, as [done, total]. */
export function stepProgress(p: CourseProgress, day: number, index: number): [number, number] {
  const step = dayAt(day).steps[index];
  if (step.kind === 'practice') return [Math.min(step.rounds, p.plan[stepKey(day, index)] ?? 0), step.rounds];
  return [step.lessons.filter((id) => (p.lessons[id]?.stars ?? 0) > 0).length, step.lessons.length];
}

const openStep = (p: CourseProgress, day: number): number =>
  dayAt(day).steps.findIndex((_, i) => {
    const [done, total] = stepProgress(p, day, i);
    return done < total;
  });

export const goalMet = (p: CourseProgress): boolean =>
  p.checks.some((c) => c.wpm >= GOAL_WPM && c.accuracy >= PASS_ACCURACY);

export interface NextStep {
  day: number;
  index: number;
  step: Step;
  href: string;
}

/** What to do next, or null once all seven days are done and the goal is met. */
export function nextStep(p: CourseProgress): NextStep | null {
  for (let day = 1; ; day++) {
    if (day > DAYS.length && goalMet(p)) return null;
    const index = openStep(p, day);
    if (index < 0) continue;
    const step = dayAt(day).steps[index];
    const href =
      step.kind === 'practice'
        ? `/practice/${step.practice}`
        : `/lesson/${step.lessons.find((id) => !p.lessons[id]?.stars)}`;
    return { day, index, step, href };
  }
}

/** The open plan step today that a practice round counts towards. */
export function planStepFor(p: CourseProgress, id: string): string | null {
  const next = p.planStart ? nextStep(p) : null;
  if (!next) return null;
  const index = dayAt(next.day).steps.findIndex((s, i) => {
    const [done, total] = stepProgress(p, next.day, i);
    return s.kind === 'practice' && s.practice === id && done < total;
  });
  return index < 0 ? null : stepKey(next.day, index);
}

export interface Action {
  label: string;
  href: string;
}

export function stepAction(p: CourseProgress, { day, index, step, href }: NextStep): Action {
  if (step.kind === 'lessons') return { label: lessonById(href.split('/').at(-1)!)!.title, href };
  const [done, total] = stepProgress(p, day, index);
  return { label: total > 1 ? `${step.title}, round ${done + 1} of ${total}` : step.title, href };
}

/** Where to go after a lesson or practice: along today's plan if it was part of it, else along the course. */
export function actionAfter(before: CourseProgress, after: CourseProgress, lesson: Lesson): Action {
  const today = before.planStart ? nextStep(before) : null;
  const inPlan =
    today &&
    (planStepFor(before, lesson.id) ||
      dayAt(today.day).steps.some((s) => s.kind === 'lessons' && s.lessons.includes(lesson.id)));
  if (inPlan) {
    const next = nextStep(after);
    if (next?.day !== today.day) return { label: `Day ${today.day} done: see your plan`, href: '/plan' };
    const action = stepAction(after, next);
    return { ...action, label: `Next: ${action.label}` };
  }
  if (!lesson.number) return before.planStart ? { label: 'Back to the plan', href: '/plan' } : { label: 'More practice', href: '/practice' };
  const next = nextLesson(lesson);
  return next ? { label: `Next: ${next.title}`, href: `/lesson/${next.id}` } : { label: 'Back to the course', href: '/' };
}
