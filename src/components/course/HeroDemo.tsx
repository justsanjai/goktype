'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ALL_CHARS } from '@/lib/course/curriculum';
import { isDone, press, scoreRuns, startRun, type Run } from '@/lib/course/engine';
import { strokeFor } from '@/lib/course/keyboard';
import { KeyboardHands, type KeyPress } from './KeyboardHands';

const LINES = ['const ready = true;', 'if (a && b) { run(); }', 'git commit -m "Hello"', 'return items.map(save);'];
/** With no key pressed for this long, the demo types by itself again. */
const IDLE_MS = 6000;

/** The lesson keyboard typing code by itself, until the visitor starts typing along. */
export const HeroDemo: React.FC = () => {
  const [line, setLine] = useState(0);
  const [run, setRun] = useState<Run>(() => startRun(LINES[0]));
  const [yours, setYours] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [last, setLast] = useState<KeyPress | null>(null);
  const done = isDone(run);

  const type = (from: Run, char: string) => {
    const next = press(from, char, performance.now());
    const ok = next.pos > from.pos;
    setRun(next);
    setWrong(!ok);
    const stroke = strokeFor(char);
    if (stroke) setLast((p) => ({ code: stroke.key.code, ok, n: (p?.n ?? 0) + 1 }));
  };

  // Types by itself, moves on after a finished line, and takes over again when the visitor stops.
  useEffect(() => {
    if (!yours && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const shifted = !done && !!strokeFor(run.text[run.pos])?.shift;
    const wait = done ? (yours ? 3000 : 1600) : yours ? IDLE_MS : shifted ? 420 : 250;
    const t = setTimeout(() => {
      if (done) {
        const next = (line + 1) % LINES.length;
        setLine(next);
        setRun(startRun(LINES[next]));
      } else if (yours) {
        setYours(false);
        setWrong(false);
      } else type(run, run.text[run.pos]);
    }, wait);
    return () => clearTimeout(t);
  }, [done, line, run, yours]);

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.repeat || e.key.length !== 1 || document.querySelector('[role="dialog"]')) return;
    if ((e.ctrlKey || e.metaKey || e.altKey) && !e.getModifierState('AltGraph')) return;
    if (yours) {
      if (e.key === ' ' && document.activeElement?.closest('a, button')) return;
      e.preventDefault();
      if (!done) type(run, e.key);
      return;
    }
    // Only the line's first letter starts it, so Space still scrolls and browser shortcuts still work.
    if (e.key !== run.text[0]) return;
    e.preventDefault();
    setYours(true);
    type(startRun(run.text), e.key);
  };
  const onKeyRef = useRef(onKey);
  useEffect(() => {
    onKeyRef.current = onKey;
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKeyRef.current(e);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  const { text, pos } = run;
  const score = yours && done ? scoreRuns([run], 0) : null;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-1">
        <p className="whitespace-pre font-mono text-[clamp(1.15rem,5vw,2rem)] font-medium leading-tight" aria-hidden="true">
          {text.slice(0, pos)}
          <span className={`rounded-[4px] ${done ? '' : wrong ? 'bg-[var(--error-color)] text-white' : 'bg-[var(--main-color)] text-[var(--on-main)]'}`}>
            {text[pos]}
          </span>
          <span className="opacity-50">{text.slice(pos + 1)}</span>
        </p>
        <p className="hidden font-semibold [@media(hover:hover)]:block" aria-live="polite">
          {score
            ? `${score.wpm} words a minute, ${score.accuracy}% right first time`
            : yours
              ? 'Keep going. Eyes on the screen.'
              : `Press ${text[0]} to type along`}
        </p>
      </div>
      <KeyboardHands target={text[pos] ?? null} known={ALL_CHARS} lastPress={last} solid className="w-full" />
    </div>
  );
};
