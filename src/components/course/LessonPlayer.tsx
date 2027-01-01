'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { ArrowLeft, Hand, Keyboard, RotateCcw } from 'lucide-react';
import type { Lesson } from '@/lib/course/curriculum';
import { isDone, keyStats, press, scoreRuns, startRun, type KeyStat, type Run, type Score } from '@/lib/course/engine';
import { charName, fingerLabel, strokeFor } from '@/lib/course/keyboard';
import { fixPart, lessonParts, type Part } from '@/lib/course/parts';
import { actionAfter, planStepFor, type Action } from '@/lib/course/plan';
import { progressNow, recordKeys, recordLesson, recordPractice, type CourseProgress } from '@/lib/course/progress';
import { soundPlayer } from '@/lib/sound/soundPlayer';
import { updateSettings, useSettings } from '@/lib/storage/useSettings';
import { NavButton, SettingsButton, SoundButton } from '../Header';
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
    <p className="grid w-56 grid-cols-[3.75rem_auto] items-center gap-3 whitespace-nowrap sm:text-[15px]">
      <span className="kbd !text-sm justify-self-end">{charName(char)}</span>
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
    className="flex h-2.5 w-full max-w-xl gap-1.5"
  >
    {parts.map((p, i) => (
      <div key={i} className="overflow-hidden rounded-full bg-[var(--line)]" style={{ flex: `${Math.max(20, p.text.length)} 1 0` }}>
        <div
          className="h-full rounded-full bg-[var(--good)] transition-[width] duration-200"
          style={{ width: `${i < index ? 100 : i > index ? 0 : done * 100}%` }}
        />
      </div>
    ))}
  </div>
);

export interface LessonOutcome {
  score: Score;
  keys: Record<string, KeyStat>;
  next: Action;
  before: CourseProgress;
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
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({ lesson, onRepeat }) => {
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
  const [outcome, setOutcome] = useState<LessonOutcome | null>(null);
  const [finished, setFinished] = useState(false);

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
    begin(lessonParts(lesson, next)[0].text);
    inputRef.current?.focus();
  }, [attempt, begin, finished, lesson, onRepeat]);

  const finishPart = () => {
    const current = runRef.current;
    recordKeys(keyStats(current), Math.round(current.activeMs / 1000));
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
    if (lesson.number) recordLesson(lesson, score);
    // A check always counts. Other practice has to be accurate enough to be worth anything.
    else recordPractice(lesson, score, score.stars || lesson.seconds ? planStepFor(before, lesson.id) : null);
    setOutcome({ score, keys: keyStats(...runs), next: actionAfter(before, progressNow(), lesson), before });

    const repair = lesson.seconds || !lesson.known.includes(' ') ? null : fixPart(parts, runs);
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
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.45 }, disableForReducedMotion: true });
    }
    // Once per finish: later changes to sound settings should not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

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
  const showKeyboard = settings.lessonKeyboard;
  const showHands = settings.lessonHands;
  const secondsLeft = lesson.seconds ? Math.ceil(lesson.seconds - elapsed / 1000) : 0;
  const steps = fix ? [...parts, fix] : parts;
  const step = fix ? parts.length : index;
  const done = finished ? 1 : lesson.seconds ? elapsed / 1000 / lesson.seconds : run.pos / run.text.length;

  return (
    <main className="relative z-10 flex h-dvh min-h-[30rem] flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--line)] bg-[var(--sub-alt-color)] px-2 sm:px-5">
        <Link
          href="/"
          aria-label="Back to all lessons"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[var(--sub-color)] hover:bg-[var(--main-soft)] hover:text-[var(--text-color)]"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-[15px] font-medium sm:text-base">
          {lesson.number > 0 && `${lesson.number}. `}
          {lesson.title}
          {lesson.lang && lesson.lang !== lesson.title && (
            <span className="ml-2 hidden text-sm text-[var(--sub-color)] sm:inline">{lesson.lang}</span>
          )}
        </h1>
        <div className="flex items-center">
          <NavButton label="Restart" onClick={restart}>
            <RotateCcw className="h-[18px] w-[18px]" />
          </NavButton>
          <NavButton
            label={showKeyboard ? 'Hide keyboard' : 'Show keyboard'}
            active={showKeyboard}
            pressed={showKeyboard}
            onClick={() => updateSettings((p) => ({ ...p, lessonKeyboard: !p.lessonKeyboard }))}
          >
            <Keyboard className="h-[18px] w-[18px]" />
          </NavButton>
          <NavButton
            label={showHands ? 'Hide hands' : 'Show hands'}
            active={showHands}
            pressed={showHands}
            onClick={() => updateSettings((p) => ({ ...p, lessonHands: !p.lessonHands }))}
          >
            <Hand className="h-[18px] w-[18px]" />
          </NavButton>
          <SoundButton />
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
        <div className="flex min-h-0 flex-1 flex-col items-center px-3 sm:px-6" onClick={() => inputRef.current?.focus()}>
          {/* Heading, text and hint each keep their place from step to step. */}
          <div className="flex min-h-[11rem] w-full flex-1 flex-col items-center pb-4 pt-4">
            <div className="flex min-h-[4.25rem] flex-col items-center gap-1 text-center">
              {lesson.seconds ? (
                <p className="text-2xl font-semibold tabular-nums" role="timer">
                  0:{String(Math.min(59, secondsLeft)).padStart(2, '0')}
                </p>
              ) : (
                steps.length > 1 && (
                  <p className="text-lg font-semibold" aria-live="polite">
                    <span className="font-normal text-[var(--sub-color)]">
                      Step {step + 1} of {steps.length}
                    </span>{' '}
                    {part.title}
                  </p>
                )
              )}
              <p className="max-w-2xl text-sm text-[var(--sub-color)] sm:text-[15px]">
                {capsLock && target !== target?.toUpperCase() ? (
                  <strong className="text-[var(--error-color)]">Caps Lock is on. Turn it off to continue.</strong>
                ) : (
                  (part.tip ?? lesson.tip)
                )}
              </p>
            </div>
            <div className="grid w-full min-h-0 flex-1 items-center">
              <LessonText
                tiles={!!part.tiles}
                run={run}
                wrong={wrong}
                pace={paced && started ? Math.floor((lesson.goalWpm * 5 * elapsed) / 60000) : null}
              />
            </div>
            <div className="flex h-8 w-full shrink-0 items-center justify-center">{target && <HowTo char={target} />}</div>
          </div>
          {(showKeyboard || showHands) && (
            <KeyboardHands
              target={target}
              known={lesson.known}
              lastPress={lastPress}
              showKeyboard={showKeyboard}
              showHands={showHands}
              demo={lesson.kind === 'intro' && step === 0 && !started}
              maxHeight={`min(48dvh, 30.5rem)`}
              className="w-full shrink-0"
            />
          )}
        </div>
      )}

      <footer className="flex h-12 shrink-0 items-center justify-center border-t border-[var(--line)] bg-[var(--sub-alt-color)] px-6">
        <StepBar parts={steps} index={step} done={done} />
      </footer>
    </main>
  );
};

/** A course lesson that starts again each time it is opened. */
export const CourseLesson: React.FC<{ lesson: Lesson }> = ({ lesson }) => {
  const [visit, setVisit] = useState(0);
  useOnLeave(() => setVisit((n) => n + 1));
  return <LessonPlayer key={visit} lesson={lesson} />;
};
