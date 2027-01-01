'use client';

import React, { useEffect, useReducer, useRef, useState } from 'react';
import Link from 'next/link';
import { Heart, Pause, Play, X } from 'lucide-react';
import { practiceChars, practicePace, progressNow, recordGame, useProgress, weakKeys } from '@/lib/course/progress';
import { LIVES, newRain, rain, rainWords, spawnDelay } from '@/lib/course/rain';
import { soundPlayer } from '@/lib/sound/soundPlayer';
import { useSettings } from '@/lib/storage/useSettings';
import { IconButton, SettingsButton } from '../Header';
import { Figures } from './Figures';
import { KeyMap } from './KeyMap';
import { useOnLeave } from './LessonPlayer';

const Game: React.FC<{ onAgain: () => void }> = ({ onAgain }) => {
  const settings = useSettings();
  const [game, send] = useReducer(rain, newRain);
  // Fixed for one game, because finishing it changes the progress these come from.
  const [{ pace, weak, known, best }] = useState(() => {
    const p = progressNow();
    return { pace: practicePace(p), weak: weakKeys(p), known: practiceChars(p), best: p.games.rain ?? 0 };
  });
  const input = useRef<HTMLInputElement>(null);
  /** Milliseconds played, without pauses. */
  const played = useRef(0);
  const { phase, drops, cleared, spawned, target } = game;
  const empty = drops.length === 0;

  useEffect(() => {
    if (phase !== 'playing') return;
    const t = setTimeout(
      () => send({ type: 'spawn', words: rainWords(weak, known, Math.random), x: Math.random() }),
      empty ? Math.min(400, spawnDelay(pace, cleared)) : spawnDelay(pace, cleared)
    );
    return () => clearTimeout(t);
    // Clearing a word must not restart the wait, so `cleared` is left out: it is read when the next wait starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, spawned, empty]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const from = performance.now();
    const leave = () => document.hidden && send({ type: 'pause' });
    document.addEventListener('visibilitychange', leave);
    return () => {
      played.current += performance.now() - from;
      document.removeEventListener('visibilitychange', leave);
    };
  }, [phase]);

  const [wpm, setWpm] = useState(0);
  useEffect(() => {
    if (phase !== 'over') return;
    const ms = played.current;
    setWpm(ms ? Math.round(game.chars / 5 / (ms / 60000)) : 0);
    recordGame('rain', cleared, game.keys, Math.round(ms / 1000));
    // Once per game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const type = (char: string) => {
    const right = target === null ? drops.some((d) => d.text[0] === char) : drops.some((d) => d.id === target && d.text[d.typed] === char);
    soundPlayer.playKey(settings.soundPack, settings.soundVolume, false, !right);
    send({ type: 'key', char });
  };
  const typeRef = useRef(type);
  useEffect(() => {
    typeRef.current = type;
  });

  useEffect(() => {
    if (phase === 'over') return;
    input.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      const onControl = document.activeElement?.closest('a, button');
      if (phase !== 'playing') {
        if (!onControl && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault();
          send({ type: 'start' });
        }
        return;
      }
      if (e.key === 'Escape') send({ type: 'pause' });
      else if (e.key === 'Backspace') send({ type: 'release' });
      else if (e.key.length === 1 && !e.repeat && !(onControl && e.key === ' ')) {
        e.preventDefault();
        typeRef.current(e.key.toLowerCase());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  return (
    <main className="flex h-dvh min-h-[30rem] flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 px-3 sm:px-5">
        <Link href="/practice" aria-label="Leave" title="Leave" className="icon-btn">
          <X className="h-5 w-5" />
        </Link>
        <p className="flex items-center gap-6 font-medium">
          <span className="tabular-nums">{cleared} cleared</span>
          <span className="flex gap-1" role="img" aria-label={`${game.lives} of ${LIVES} lives left`}>
            {Array.from({ length: LIVES }, (_, i) => (
              <Heart key={i} className={`h-5 w-5 ${i < game.lives ? 'fill-[var(--main-color)] text-[var(--main-color)]' : 'text-[var(--line-strong)]'}`} />
            ))}
          </span>
        </p>
        <div className="flex items-center">
          <IconButton label={phase === 'playing' ? 'Pause' : 'Play'} onClick={() => send({ type: phase === 'playing' ? 'pause' : 'start' })}>
            {phase === 'playing' ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </IconButton>
          <SettingsButton />
        </div>
      </header>

      <input
        ref={input}
        type="text"
        aria-label="Type the falling words"
        className="fixed left-0 top-0 h-px w-px opacity-0"
        onInput={(e) => {
          const { value } = e.currentTarget;
          e.currentTarget.value = '';
          for (const c of value) type(c.toLowerCase());
        }}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />

      {phase === 'over' ? (
        <section aria-live="polite" className="view-enter wrap grid flex-1 content-center gap-4 pb-10 pt-4 lg:grid-cols-[1fr_1.35fr] lg:grid-rows-[minmax(auto,62dvh)]">
          <div className="flex flex-col items-center justify-center gap-8 rounded-[28px] bg-[var(--main-soft)] p-8 text-center sm:p-10">
            <div>
              <h1 className="title-lg">{cleared > best && best > 0 ? 'New best' : 'Game over'}</h1>
              <p className="lead mt-3">Words come faster the longer you last.</p>
            </div>
            <Figures
              className="justify-center"
              items={[
                [String(cleared), cleared === 1 ? 'word cleared' : 'words cleared'],
                [String(wpm), 'words a minute'],
                ...(best ? [[String(best), cleared > best ? 'best before this' : 'your best'] as [string, string]] : []),
              ]}
            />
            <div className="flex flex-wrap justify-center gap-3">
              <button onClick={onAgain} className="btn-primary btn-lg">
                Play again
              </button>
              <Link href="/practice" className="btn-quiet btn-lg">
                More practice
              </Link>
            </div>
          </div>
          <div className="card flex flex-col justify-center p-6 sm:p-8">
            <h2 className="title-sm mb-4">Keys in this game</h2>
            <KeyMap keys={game.keys} />
          </div>
        </section>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col px-3 pb-4 sm:px-5" onClick={() => input.current?.focus()}>
          <div className="rain card relative flex-1 overflow-hidden" data-paused={phase !== 'playing' || undefined}>
            {drops.map((d) => (
              <span
                key={d.id}
                className="rain-drop font-mono"
                data-target={d.id === target || undefined}
                style={{ left: `calc(${d.x} * (100% - ${d.text.length + 2.5}ch - 2rem) + 1rem)`, ['--fall' as string]: `${d.seconds}s` }}
                onAnimationEnd={() => send({ type: 'land', id: d.id })}
              >
                <span className="opacity-35">{d.text.slice(0, d.typed)}</span>
                {d.text.slice(d.typed)}
              </span>
            ))}
            {phase === 'ready' &&
              SAMPLE.map(([text, left, top]) => (
                <span key={text} aria-hidden="true" className={`rain-drop font-mono ${top > 30 && top < 70 ? 'hidden lg:block' : ''}`} style={{ left: `calc(${left}% - ${(left / 100) * text.length}ch)`, top: `${top}%`, animation: 'none' }}>
                  {text}
                </span>
              ))}
            {phase !== 'playing' && (
              <div className="absolute inset-0 grid place-items-center bg-[color-mix(in_oklab,var(--surface)_55%,transparent)] p-6 text-center">
                <div>
                  <h1 className="title-lg">{phase === 'ready' ? 'Word rain' : 'Paused'}</h1>
                  <p className="lead mx-auto mt-3 max-w-md">
                    Type a word before it lands. The first letter picks the word, and <span className="kbd">⌫</span> lets it go. You have three lives.
                  </p>
                  <button onClick={() => send({ type: 'start' })} className="btn-primary btn-lg mt-7">
                    {phase === 'ready' ? 'Play' : 'Carry on'}
                  </button>
                  <p className="mt-4 hidden text-sm text-[var(--sub-color)] [@media(hover:hover)]:block">
                    Or press <span className="kbd">Space</span>. <span className="kbd">Esc</span> pauses.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
};

/** Words hanging behind the title before the first game. */
const SAMPLE: [text: string, left: number, top: number][] = [
  ['const', 7, 14],
  ['branch', 26, 6],
  ['return', 74, 9],
  ['async', 88, 24],
  ['merge', 14, 44],
  ['import', 80, 52],
  ['query', 5, 76],
  ['deploy', 24, 86],
  ['array', 67, 84],
  ['commit', 87, 80],
];

export const WordRain: React.FC = () => {
  const [n, setN] = useState(0);
  const again = () => setN((x) => x + 1);
  useOnLeave(again);
  return useProgress() ? <Game key={n} onAgain={again} /> : null;
};
