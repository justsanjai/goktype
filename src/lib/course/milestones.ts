import { COURSE, LESSONS, STAGES, TOPIC_STAGES } from './curriculum.ts';
import { dayKey, starsFor, type CourseProgress } from './progress.ts';
import { SHORTCUT_SETS, shortcutKey } from './shortcuts.ts';
import { LANGUAGES } from './snippets.ts';

export interface Milestone {
  id: string;
  title: string;
  text: string;
  /** How far along, and how far it goes. */
  reached: (p: CourseProgress) => number;
  goal: number;
}

/** The longest run of days in a row, at any time. */
export function longestStreak(days: Record<string, number>): number {
  let best = 0;
  let run = 0;
  let last: Date | null = null;
  for (const key of Object.keys(days).sort()) {
    const day = new Date(`${key}T12:00`);
    if (last) last.setDate(last.getDate() + 1);
    run = last && dayKey(last) === key ? run + 1 : 1;
    best = Math.max(best, run);
    last = day;
  }
  return best;
}

const passedIn = (stageIds: string[]) => {
  const ids = STAGES.filter((s) => stageIds.includes(s.id)).flatMap((s) => s.lessons.map((l) => l.id));
  return { goal: ids.length, reached: (p: CourseProgress) => ids.filter((id) => starsFor(p, id) > 0).length };
};
const passedWith = (p: CourseProgress, prefix: string) => Object.entries(p.lessons).filter(([id, l]) => id.startsWith(prefix) && l.stars > 0).length;
const bestCheck = (p: CourseProgress) => Math.max(0, ...p.checks.filter((c) => c.accuracy >= 90).map((c) => c.wpm));
const courseStars = (p: CourseProgress) => COURSE.reduce((n, l) => n + starsFor(p, l.id), 0);
const streakOf = (p: CourseProgress) => longestStreak(p.days);
const topicsDone = (p: CourseProgress) => TOPIC_STAGES.filter((s) => s.lessons.every((l) => starsFor(p, l.id) > 0)).length;
const hours = (p: CourseProgress) => Math.floor(Object.values(p.days).reduce((a, b) => a + b, 0) / 3600);

export const MILESTONES: Milestone[] = [
  { id: 'home', title: 'Home row', text: 'Pass every home row lesson', ...passedIn(['home-row']) },
  { id: 'letters', title: 'The whole alphabet', text: 'Pass the three letter stages', ...passedIn(['home-row', 'top-row', 'bottom-row']) },
  { id: 'symbols', title: 'Every symbol', text: 'Pass shift, numbers and code symbols', ...passedIn(['shift', 'numbers', 'symbols']) },
  { id: 'course', title: 'The course', text: 'Pass all nine stages', goal: COURSE.length, reached: (p) => COURSE.filter((l) => starsFor(p, l.id) > 0).length },
  { id: 'stars', title: '100 stars', text: 'Earn them in the course', goal: 100, reached: courseStars },
  { id: 'days-3', title: 'Three days running', text: 'Practise three days in a row', goal: 3, reached: streakOf },
  { id: 'days-7', title: 'A full week', text: 'Practise seven days in a row', goal: 7, reached: streakOf },
  { id: 'days-30', title: 'A full month', text: 'Practise thirty days in a row', goal: 30, reached: streakOf },
  { id: 'wpm-30', title: '30 a minute', text: 'In a one-minute check, 90% accurate', goal: 30, reached: bestCheck },
  { id: 'wpm-45', title: '45 a minute', text: 'In a one-minute check, 90% accurate', goal: 45, reached: bestCheck },
  { id: 'wpm-60', title: '60 a minute', text: 'In a one-minute check, 90% accurate', goal: 60, reached: bestCheck },
  { id: 'wpm-80', title: '80 a minute', text: 'In a one-minute check, 90% accurate', goal: 80, reached: bestCheck },
  { id: 'code', title: 'Ten pieces of code', text: 'Pass them in the code library', goal: 10, reached: (p) => passedWith(p, 'code/') },
  {
    id: 'shortcuts',
    title: 'Hands off the mouse',
    text: 'Pass every shortcut set',
    goal: SHORTCUT_SETS.length,
    reached: (p) => SHORTCUT_SETS.filter((s) => starsFor(p, shortcutKey(s.id)) > 0).length,
  },
  { id: 'rain', title: 'Dry feet', text: 'Clear 40 words in Word rain', goal: 40, reached: (p) => p.games.rain ?? 0 },
  { id: 'topic', title: 'One whole topic', text: 'Pass every lesson in any topic', goal: 1, reached: topicsDone },
  { id: 'topics', title: 'Five topics', text: 'Pass every lesson in five of them', goal: 5, reached: topicsDone },
  { id: 'perfect', title: 'Not one slip', text: 'Finish ten lessons with 100% accuracy', goal: 10, reached: (p) => LESSONS.filter((l) => p.lessons[l.id]?.bestAccuracy === 100).length },
  {
    id: 'languages',
    title: 'Five languages',
    text: 'Pass a piece in each, in the code library',
    goal: 5,
    reached: (p) => LANGUAGES.filter((l) => passedWith(p, `code/${l.id}/`) > 0).length,
  },
  { id: 'hours', title: 'Ten hours', text: 'Of practice in total', goal: 10, reached: hours },
];

export const isReached = (m: Milestone, p: CourseProgress): boolean => m.reached(p) >= m.goal;

/** Milestones that `after` has and `before` did not. */
export const newlyReached = (before: CourseProgress, after: CourseProgress): Milestone[] =>
  MILESTONES.filter((m) => isReached(m, after) && !isReached(m, before));
