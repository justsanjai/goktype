'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { Check, RotateCcw, X } from 'lucide-react';
import type { Lesson } from '@/lib/course/curriculum';
import { GOOD_ACCURACY, isDone, keyStats, pairStats, press, scoreRuns, startRun, wordSpeeds, type KeyStat, type Run, type Score, type WordSpeeds } from '@/lib/course/engine';
import { charName, fingerLabel, strokeFor } from '@/lib/course/keyboard';
import { fixPart, lessonParts, type Part } from '@/lib/course/parts';
import { actionAfter, planStepFor, type Action } from '@/lib/course/plan';
import { newlyReached, type Milestone } from '@/lib/course/milestones';
import { breakDue, mastered, progressNow, recordKeys, recordLesson, recordPractice, type CourseProgress } from '@/lib/course/progress';
import { soundPlayer } from '@/lib/sound/soundPlayer';
import { useSettings } from '@/lib/storage/useSettings';
import { IconButton, SettingsButton } from '../Header';
import { KeyboardHands, type KeyPress } from './KeyboardHands';
import { LessonResult } from './LessonResult';
import { LessonText } from './LessonText';

/** Phone keyboards insert curly quotes and dashes that no lesson asks for. */
const PLAIN: Record<string, string> = { '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '\u00a0': ' ' };

/** Which finger to use. Fixed columns, so the line does not shift from one key to the next. */
const HowTo: React.FC<{ char: string }> = ({ char }) => {
  const stroke = strokeFor(char);
  if (!stroke) return null;
  return (
    <p className="grid w-60 grid-cols-[4rem_auto] items-center gap-3 whitespace-nowrap">
      <span className="kbd justify-self-end !text-[0.95rem]">{charName(char)}</span>
      <span>
        {fingerLabel(stroke.key.finger)}
        {stroke.shift && <strong className="font-semibold"> + {stroke.shift.finger.split('-')[0]} Shift</strong>}
      </span>
    </p>
  );
};

/** One segment per step, so it is clear how much is left. */
const StepBar: React.FC<{ parts: Part[]; index: number; done: number }> = ({ parts, index, done }) => (
  <div
    role="progressbar"
    aria-label="Lesson progress"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(((index + done) / parts.length) * 100)}
    className="flex h-2 w-full max-w-2xl gap-1.5"
  >
    {parts.map((p, i) => (
      <div key={i} className="overflow-hidden rounded-full bg-[var(--surface-strong)]" style={{ flex: `${Math.max(20, p.text.length)} 1 0` }}>
        <div
          className="h-full rounded-full bg-[var(--main-color)] transition-[width] duration-200"
          style={{ width: `${i < index ? 100 : i > index ? 0 : done * 100}%` }}
        />
      </div>
    ))}
  </div>
);

/** Left of the text on wide screens: where you are in the lesson, and what to think about. */
const Guide: React.FC<{ title: string; parts: Part[]; index: number; tip: string }> = ({ title, parts, index, tip }) => (
  <aside aria-label="This lesson" className="hidden flex-col gap-5 pt-[5dvh] xl:flex">
    <h1 className="title-md px-3">{title}</h1>
    {parts.length > 1 && (
      <ol className="grid gap-0.5" aria-label="Steps">
        {parts.map((p, i) => (
          <li
            key={i}
            aria-current={i === index ? 'step' : undefined}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-1.5 text-[var(--sub-color)] aria-[current]:bg-[var(--main-soft)] aria-[current]:font-medium aria-[current]:text-[var(--text-color)]"
          >
            <span className="grid w-5 shrink-0 place-items-center tabular-nums">
              {i < index ? <Check className="h-4 w-4 text-[var(--main-color)]" strokeWidth={3} aria-label="Done" /> : i + 1}
            </span>
            {p.title}
          </li>
        ))}
      </ol>
    )}
    <p className="px-3 text-[var(--sub-color)]">{tip}</p>
  </aside>
);

const LiveFigure: React.FC<{ value: string; label: string; note?: string }> = ({ value, label, note }) => (
  <p>
    <span className="figure block text-5xl tabular-nums">{value}</span>
    <span className="mt-2 block">{label}</span>
    {note && <span className="block text-sm text-[var(--sub-color)]">{note}</span>}
  </p>
);

/** The page a lesson was opened from. */
export const homeOf = (lesson: Lesson): string => lesson.home ?? (lesson.number ? '/' : '/practice');

export interface Verdict {
  headline: string;
  message: string;
  next: Action;
}

export interface LessonOutcome {
  score: Score;
  keys: Record<string, KeyStat>;
  words: WordSpeeds;
  next: Action;
  before: CourseProgress;
  /** Set by a check that has its own way of reading the result. */
  verdict: Verdict | null;
  milestones: Milestone[];
  /** Practised for a long time without a break. */
  rest: boolean;
}

/**
 * Runs when the page is left. Next.js keeps left pages in memory, so without this
 * a lesson opened again would still show its last result.
 */
export function useOnLeave(fn: () => void) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => () => ref.current(), []);
}

interface LessonPlayerProps {
  lesson: Lesson;
  /** Overrides "Try again", for lessons built outside the course. */
  onRepeat?: () => void;
  /** Reads the result itself. Nothing is saved as a lesson or a practice round. */
  judge?: (runs: Run[]) => Verdict;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({ lesson, onRepeat, judge }) => {
  const settings = useSettings();
  const [attempt, setAttempt] = useState(0);
  const parts = useMemo(() => lessonParts(lesson, attempt), [lesson, attempt]);
  const [index, setIndex] = useState(0);
  const [fix, setFix] = useState<Part | null>(null);
  const part = fix ?? parts[index];
  const [run, setRun] = useState<Run>(() => startRun(part.text));
  const [lastPress, setLastPress] = useState<KeyPress | null>(null);
  const [wrong, setWrong] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  /** Milliseconds since the first key of this part. Only kept up to date when something on screen needs it. */
  const [elapsed, setElapsed] = useState(0);
  /** Speed and accuracy so far. Changes once a second, so it stays calm at the edge of the eye. */
  const [live, setLive] = useState<Score | null>(null);
  const [outcome, setOutcome] = useState<LessonOutcome | null>(null);
  const [finished, setFinished] = useState(false);

  // Fixed while the lesson runs, so that no letter disappears under your eyes.
  const [sure] = useState(() => mastered(progressNow()));
  const labels = settings.hideKnown ? [...lesson.known].filter((c) => !sure.has(c)).join('') : lesson.known;

  const inputRef = useRef<HTMLInputElement>(null);
  // Two keys can arrive before React renders, so the live run is kept in a ref as well.
  const runRef = useRef(run);
  const doneRuns = useRef<Run[]>([]);
  const startedAt = useRef(0);

  const begin = useCallback((text: string) => {
    const fresh = startRun(text);
    runRef.current = fresh;
    setRun(fresh);
    setWrong(false);
    setElapsed(0);
  }, []);

  const restart = useCallback(() => {
    if (onRepeat && finished) return onRepeat();
    const next = finished ? attempt + 1 : attempt;
    doneRuns.current = [];
    setAttempt(next);
    setIndex(0);
    setFix(null);
    setOutcome(null);
    setFinished(false);
    setLastPress(null);
    setLive(null);
    begin(lessonParts(lesson, next)[0].text);
    inputRef.current?.focus();
  }, [attempt, begin, finished, lesson, onRepeat]);

  const finishPart = () => {
    const current = runRef.current;
    recordKeys(keyStats(current), Math.round(current.activeMs / 1000), pairStats(current));
    if (fix) return setFinished(true);

    doneRuns.current.push(current);
    const runs = doneRuns.current;
    if (runs.length < parts.length) {
      setIndex(runs.length);
      begin(parts[runs.length].text);
      return;
    }

    const score = scoreRuns(runs, lesson.goalWpm, lesson.seconds);
    const before = progressNow();
    const verdict = judge?.(runs) ?? null;
    if (!verdict && (lesson.number || lesson.keepBest)) recordLesson(lesson, score);
    // A check always counts. Other practice has to be accurate enough to be worth anything.
    else if (!verdict) recordPractice(lesson, score, score.stars || lesson.seconds ? planStepFor(before, lesson.id) : null);
    const after = progressNow();
    setOutcome({
      score,
      keys: keyStats(...runs),
      // Key drills are not words.
      words: wordSpeeds(runs.filter((_, i) => !parts[i].tiles)),
      next: verdict?.next ?? lesson.then ?? actionAfter(before, after, lesson),
      before,
      verdict,
      milestones: newlyReached(before, after),
      rest: breakDue(),
    });

    const repair = verdict || lesson.seconds || !lesson.known.includes(' ') ? null : fixPart(parts, runs);
    if (repair) {
      setFix(repair);
      begin(repair.text);
    } else {
      setFinished(true);
    }
  };

  const type = (char: string) => {
    const before = runRef.current;
    if (finished || isDone(before)) return;
    // A space typed out of habit after the last word belongs to the step that just ended.
    if (before.pos === 0 && doneRuns.current.length && /\s/.test(char)) return;
    const now = performance.now();
    if (before.lastAt === null) startedAt.current = now;
    const after = press(before, char, now);
    const ok = after.pos > before.pos;
    runRef.current = after;
    setRun(after);
    soundPlayer.playKey(settings.soundPack, settings.soundVolume, char === ' ', !ok);
    const stroke = strokeFor(char);
    if (stroke) setLastPress((p) => ({ code: stroke.key.code, ok, n: (p?.n ?? 0) + 1 }));
    setWrong(!ok);
    if (isDone(after)) finishPart();
  };

  useEffect(() => {
    if (!finished || !outcome) return;
    if (settings.soundPack === 'typewriter') soundPlayer.playBell(settings.soundVolume);
    if (outcome.score.stars === 3 || (lesson.kind === 'check' && outcome.score.stars > 0)) {
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.45 }, colors: ['#ffd21e', '#1a5cff', '#8ab0ff'], disableForReducedMotion: true });
    }
    // Once per finish: later changes to sound settings should not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  // Confetti is drawn over the whole window, so it would carry on over the next page.
  useEffect(() => () => void confetti.reset(), []);

  const finishRef = useRef(finishPart);
  useEffect(() => {
    finishRef.current = finishPart;
  });

  const started = run.lastAt !== null;
  const paced = !!lesson.pace && !fix && !part.unpaced;
  useEffect(() => {
    if (!started || finished || !(paced || lesson.seconds)) return;
    const id = setInterval(() => {
      const ms = performance.now() - startedAt.current;
      if (lesson.seconds && ms >= lesson.seconds * 1000) finishRef.current();
      else setElapsed(ms);
    }, 100);
    return () => clearInterval(id);
  }, [started, finished, paced, lesson.seconds, part]);

  useEffect(() => {
    if (!started || finished) return;
    const id = setInterval(() => setLive(scoreRuns([...doneRuns.current, runRef.current], lesson.goalWpm)), 1000);
    return () => clearInterval(id);
  }, [started, finished, lesson.goalWpm]);

  const typeRef = useRef(type);
  useEffect(() => {
    typeRef.current = type;
  });

  // Listen on the whole page, so typing works wherever the last click was.
  useEffect(() => {
    if (finished) return;
    inputRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      setCapsLock(e.getModifierState('CapsLock'));
      if (e.defaultPrevented || e.repeat || document.querySelector('[role="dialog"]')) return;
      // AltGr types symbols on many layouts. Other modifier combinations are shortcuts.
      if ((e.ctrlKey || e.metaKey || e.altKey) && !e.getModifierState('AltGraph')) return;
      const char = e.key === 'Enter' ? '\n' : e.key;
      if (char.length !== 1) return;
      const onControl = document.activeElement?.closest('a, button');
      if (onControl && (char === ' ' || char === '\n')) return;
      e.preventDefault();
      typeRef.current(char);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished]);

  const target = finished ? null : (run.text[run.pos] ?? null);
  const home = homeOf(lesson);
  const showKeyboard = settings.lessonKeyboard;
  const showHands = settings.lessonHands;
  const clock = lesson.seconds ? `0:${String(Math.min(59, Math.ceil(lesson.seconds - elapsed / 1000))).padStart(2, '0')}` : '';
  const title = lesson.lang && !lesson.title.includes(lesson.lang) ? `${lesson.title}, ${lesson.lang}` : lesson.title;
  const tip = part.tip ?? lesson.tip;
  const steps = fix ? [...parts, fix] : parts;
  const step = fix ? parts.length : index;
  const done = finished ? 1 : lesson.seconds ? elapsed / 1000 / lesson.seconds : run.pos / run.text.length;

  return (
    <main className="flex h-dvh min-h-[30rem] flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 px-3 sm:gap-6 sm:px-5">
        <Link href={home} aria-label="Leave this lesson" title="Leave" className="icon-btn">
          <X className="h-5 w-5" />
        </Link>
        <div className="flex flex-1 justify-center">
          <StepBar parts={steps} index={step} done={done} />
        </div>
        <div className="flex items-center">
          <IconButton label="Start again" onClick={restart}>
            <RotateCcw className="h-5 w-5" />
          </IconButton>
          <SettingsButton />
        </div>
      </header>

      {/* Takes input from phone keyboards, which do not send usable key events. */}
      <input
        ref={inputRef}
        type="text"
        aria-label={`Type: ${run.text}`}
        className="fixed left-0 top-0 h-px w-px opacity-0"
        onInput={(e) => {
          const { value } = e.currentTarget;
          e.currentTarget.value = '';
          for (const c of value) type(PLAIN[c] ?? c);
        }}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />

      {finished && outcome ? (
        <LessonResult lesson={lesson} outcome={outcome} onRepeat={restart} />
      ) : (
        <div
          className="mx-auto grid min-h-0 w-full max-w-[110rem] flex-1 grid-rows-[minmax(0,1fr)] gap-x-10 px-3 pb-3 [--kb-max:min(46dvh,38rem)] [--line-max:3.3dvh] [--code-max:2.75dvh] sm:px-6 xl:grid-cols-[15rem_minmax(0,1fr)_15rem] xl:[--kb-max:min(56dvh,42rem)] xl:[--line-max:4.3dvh] xl:[--code-max:3.5dvh]"
          onClick={() => inputRef.current?.focus()}
        >
          <Guide title={title} parts={steps} index={step} tip={tip} />
          {/* Heading, text and hint each keep their place from step to step. */}
          <div className="flex min-h-0 min-w-0 flex-col items-center">
            <div className="flex min-h-[5.5rem] flex-col items-center gap-1 pt-2 text-center xl:hidden">
              <h1 className="text-[var(--sub-color)]">{title}</h1>
              {lesson.seconds ? (
                <p className="figure text-3xl tabular-nums" role="timer">
                  {clock}
                </p>
              ) : (
                steps.length > 1 && (
                  <p className="title-md" aria-live="polite">
                    {part.title}
                  </p>
                )
              )}
              <p className="max-w-2xl text-[var(--sub-color)]">{tip}</p>
            </div>
            <div className="grid min-h-[6rem] w-full flex-1 items-center py-2 [container-type:inline-size]">
              <LessonText
                tiles={!!part.tiles}
                run={run}
                wrong={wrong}
                pace={paced && started ? Math.floor((lesson.goalWpm * 5 * elapsed) / 60000) : null}
              />
            </div>
            <div className="mb-3 flex h-8 w-full shrink-0 items-center justify-center">
              {capsLock && target !== target?.toUpperCase() ? (
                <strong className="font-semibold text-[var(--error-color)]">Caps Lock is on. Turn it off to continue.</strong>
              ) : (
                target && <HowTo char={target} />
              )}
            </div>
            {(showKeyboard || showHands) && (
              <KeyboardHands
                target={target}
                known={labels}
                lastPress={lastPress}
                showKeyboard={showKeyboard}
                showHands={showHands}
                demo={lesson.kind === 'intro' && step === 0 && !started}
                maxHeight="var(--kb-max)"
                className="w-full shrink-0"
              />
            )}
          </div>
          <aside aria-label="How it is going" className="hidden w-44 flex-col gap-8 justify-self-end pt-[5dvh] xl:flex">
            {!!lesson.seconds && <LiveFigure value={clock} label="left" />}
            <LiveFigure value={live ? String(live.wpm) : '–'} label="words a minute" note={judge ? undefined : `Goal ${lesson.goalWpm}`} />
            <LiveFigure value={live ? `${live.accuracy}%` : '–'} label="accuracy" note={judge ? undefined : `Goal ${GOOD_ACCURACY}%`} />
          </aside>
        </div>
      )}
    </main>
  );
};

/** A course lesson that starts again each time it is opened. */
export const CourseLesson: React.FC<{ lesson: Lesson }> = ({ lesson }) => {
  const [visit, setVisit] = useState(0);
  useOnLeave(() => setVisit((n) => n + 1));
  return <LessonPlayer key={visit} lesson={lesson} />;
};
