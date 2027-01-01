'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { ArrowLeft, Hand, Keyboard, RotateCcw } from 'lucide-react';
import { lessonText, nextLesson, type Lesson } from '@/lib/course/curriculum';
import { isDone, keyStats, press, scoreRun, startRun, type KeyStat, type Run, type Score } from '@/lib/course/engine';
import { charName, fingerLabel, strokeFor } from '@/lib/course/keyboard';
import { recordLesson } from '@/lib/course/progress';
import { soundPlayer } from '@/lib/sound/soundPlayer';
import { updateSettings, useSettings } from '@/lib/storage/useSettings';
import { NavButton, SettingsButton, SoundButton } from '../Header';
import { KeyboardHands, type KeyPress } from './KeyboardHands';
import { LessonResult } from './LessonResult';
import { LessonText } from './LessonText';

/** Phone keyboards insert curly quotes and dashes that no lesson asks for. */
const PLAIN: Record<string, string> = { '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '\u00a0': ' ' };

const HowTo: React.FC<{ char: string }> = ({ char }) => {
  const stroke = strokeFor(char);
  if (!stroke) return null;
  const finger = fingerLabel(stroke.key.finger);
  return (
    <p className="flex items-center justify-center gap-2 text-sm">
      <span className="kbd !text-sm">{charName(char)}</span>
      {stroke.shift ? `${finger}, with Shift held by your ${fingerLabel(stroke.shift.finger)}` : finger}
    </p>
  );
};

interface LessonPlayerProps {
  lesson: Lesson;
  /** Overrides "Try again", for lessons built outside the course. */
  onRepeat?: () => void;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({ lesson, onRepeat }) => {
  const settings = useSettings();
  const [attempt, setAttempt] = useState(0);
  const text = useMemo(() => lessonText(lesson, attempt), [lesson, attempt]);
  const [run, setRun] = useState<Run>(() => startRun(text));
  const [lastPress, setLastPress] = useState<KeyPress | null>(null);
  const [wrong, setWrong] = useState(0);
  const [capsLock, setCapsLock] = useState(false);
  const [result, setResult] = useState<{ score: Score; keys: Record<string, KeyStat> } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  // Two keys can arrive before React renders, so the live run is kept in a ref as well.
  const runRef = useRef(run);

  const restart = useCallback(() => {
    if (onRepeat && result) return onRepeat();
    const next = result ? attempt + 1 : attempt;
    const fresh = startRun(lessonText(lesson, next));
    runRef.current = fresh;
    setAttempt(next);
    setRun(fresh);
    setLastPress(null);
    setWrong(0);
    setResult(null);
    inputRef.current?.focus();
  }, [attempt, lesson, onRepeat, result]);

  const type = (char: string) => {
    const before = runRef.current;
    if (isDone(before)) return;
    const after = press(before, char, performance.now());
    const ok = after.pos > before.pos;
    runRef.current = after;
    setRun(after);
    soundPlayer.playKey(settings.soundPack, settings.soundVolume, char === ' ', !ok);
    const stroke = strokeFor(char);
    if (stroke) setLastPress((p) => ({ code: stroke.key.code, ok, n: (p?.n ?? 0) + 1 }));
    setWrong((w) => (ok ? 0 : w + 1));
    if (!isDone(after)) return;

    const score = scoreRun(after, lesson.goalWpm);
    const keys = keyStats(after);
    recordLesson(lesson, score, keys);
    setResult({ score, keys });
    if (settings.soundPack === 'typewriter') soundPlayer.playBell(settings.soundVolume);
    if (score.stars === 3 || (lesson.kind === 'check' && score.stars > 0)) {
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.45 }, disableForReducedMotion: true });
    }
  };

  const typeRef = useRef(type);
  useEffect(() => {
    typeRef.current = type;
  });

  // Listen on the whole page, so typing works wherever the last click was.
  useEffect(() => {
    if (result) return;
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
  }, [result]);

  const target = result ? null : (run.text[run.pos] ?? null);
  const showKeyboard = settings.lessonKeyboard;
  const showHands = settings.lessonHands;
  const done = result ? 1 : run.pos / run.text.length;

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

      {result ? (
        <LessonResult
          lesson={lesson}
          score={result.score}
          keys={result.keys}
          next={lesson.number > 0 ? nextLesson(lesson) : undefined}
          onRepeat={restart}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center px-3 sm:px-6" onClick={() => inputRef.current?.focus()}>
          <div className="flex min-h-[11rem] w-full flex-1 flex-col items-center justify-center gap-4 py-3">
            <p className="max-w-2xl text-center text-sm text-[var(--sub-color)] sm:text-[15px]">
              {capsLock && target !== target?.toUpperCase() ? (
                <strong className="text-[var(--error-color)]">Caps Lock is on. Turn it off to continue.</strong>
              ) : (
                lesson.tip
              )}
            </p>
            <div className="w-full">
              <LessonText lesson={lesson} run={run} wrong={wrong} />
            </div>
            {target && <HowTo char={target} />}
          </div>
          {(showKeyboard || showHands) && (
            <KeyboardHands
              target={target}
              known={lesson.known}
              lastPress={lastPress}
              showKeyboard={showKeyboard}
              showHands={showHands}
              demo={lesson.kind === 'intro' && run.lastAt === null}
              maxHeight={`min(${text.includes('\n') ? '46dvh' : '56dvh'}, 30.5rem)`}
              className="w-full shrink-0"
            />
          )}
        </div>
      )}

      <footer className="flex h-12 shrink-0 items-center justify-center border-t border-[var(--line)] bg-[var(--sub-alt-color)] px-6">
        <div
          role="progressbar"
          aria-label="Lesson progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(done * 100)}
          className="h-2.5 w-full max-w-xl overflow-hidden rounded-full bg-[var(--line)]"
        >
          <div
            className="h-full rounded-full bg-[var(--good)] transition-[width] duration-200"
            style={{ width: `${done * 100}%` }}
          />
        </div>
      </footer>
    </main>
  );
};
