'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { RotateCcw, X } from 'lucide-react';
import { progressNow, recordKeys, recordLesson, useProgress } from '@/lib/course/progress';
import {
  SHORTCUT_SETS,
  matches,
  nameOf,
  shortcutKey,
  shortcutSet,
  shuffled,
  starsForRecall,
  strokesOf,
  type KeyStroke,
  type ShortcutSet,
} from '@/lib/course/shortcuts';
import { soundPlayer } from '@/lib/sound/soundPlayer';
import { useSettings } from '@/lib/storage/useSettings';
import { IconButton, SettingsButton } from '../Header';
import { useOnLeave } from './LessonPlayer';
import { Stars } from './Stars';

const SYMBOL: Record<string, string> = { Up: '↑', Down: '↓', Left: '←', Right: '→', Backspace: '⌫', Enter: '↵ Enter' };
const MAC_SYMBOL: Record<string, string> = { ...SYMBOL, Cmd: '⌘', Alt: '⌥', Shift: '⇧', Ctrl: '⌃' };

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);
const never = () => () => {};
const useMac = () => useSyncExternalStore(never, isMac, () => false);

/** Time the keys stay lit after the right answer, before the next question. */
const PAUSE_MS = 380;

const HOW = { single: 'Press the key.', chord: 'Hold them down together, the last one last.', sequence: 'Press them one after another.' };

const Caps: React.FC<{ strokes: KeyStroke[]; done: number; hidden?: boolean; mac: boolean }> = ({ strokes, done, hidden, mac }) => (
  <span className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
    {strokes.map(({ mods, key }, i) => (
      <span key={i} className="flex items-center gap-2">
        {[...mods, key].map((name) => (
          <span key={name} className="cap !h-16 !w-auto !min-w-16 !px-5 !text-xl" data-state={i < done ? 'done' : hidden ? 'locked' : undefined}>
            {hidden && i >= done ? '?' : ((mac ? MAC_SYMBOL : SYMBOL)[name] ?? (name.length === 1 && mods.length ? name.toUpperCase() : name))}
          </span>
        ))}
      </span>
    ))}
  </span>
);

interface Question {
  at: number;
  /** From memory: the keys stay hidden until you miss. */
  recall: boolean;
}

const Trainer: React.FC<{ set: ShortcutSet; onRepeat: () => void }> = ({ set, onRepeat }) => {
  const settings = useSettings();
  const mac = useMac();
  const total = set.list.length;
  // Once through with the keys showing, then shuffled from memory. Missed ones come back at the end.
  const [queue, setQueue] = useState<Question[]>(() => [
    ...set.list.map((_, at) => ({ at, recall: false })),
    ...shuffled(set, progressNow().lessons[shortcutKey(set.id)]?.attempts ?? 0).map((at) => ({ at, recall: true })),
  ]);
  const [n, setN] = useState(0);
  const [stroke, setStroke] = useState(0);
  const [shown, setShown] = useState(false);
  const [wrong, setWrong] = useState<KeyStroke | null>(null);
  const [missed, setMissed] = useState<number[]>([]);
  const startedAt = useRef(0);
  const busy = useRef(false);

  const question = queue[n];
  const shortcut = question && set.list[question.at];
  const strokes = shortcut ? strokesOf(shortcut, set, mac) : [];
  const hidden = !!question?.recall && !shown;

  const miss = () => {
    setShown(true);
    if (!question.recall) return;
    if (!missed.includes(question.at)) setMissed([...missed, question.at]);
    // Once more at the end, unless it is waiting there already.
    if (!queue.slice(n + 1).some((q) => q.at === question.at)) setQueue([...queue, question]);
  };

  const finish = () => {
    const right = total - missed.length;
    const stars = starsForRecall(right, total);
    recordKeys({}, Math.round((performance.now() - startedAt.current) / 1000));
    recordLesson({ id: shortcutKey(set.id) }, { accuracy: Math.round((right / total) * 100), wpm: 0, stars, seconds: 0 });
    if (stars === 3) confetti({ particleCount: 90, spread: 75, origin: { y: 0.45 }, colors: ['#ffd21e', '#1a5cff', '#8ab0ff'], disableForReducedMotion: true });
  };

  const onKey = (e: KeyboardEvent) => {
    if (!question || document.querySelector('[role="dialog"]')) return;
    if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock'].includes(e.key)) {
      // Alt on its own opens the browser's menu on Windows.
      if (e.key === 'Alt') e.preventDefault();
      return;
    }
    // Buttons still work from the keyboard.
    if (document.activeElement?.closest('a, button') && ['Enter', ' ', 'Tab'].includes(e.key)) return;
    e.preventDefault();
    if (e.repeat || busy.current) return;
    startedAt.current ||= performance.now();
    if (e.key === ' ' && hidden) return miss();
    const ok = matches(strokes[stroke], e);
    soundPlayer.playKey(settings.soundPack, settings.soundVolume, false, !ok);
    if (!ok) {
      setWrong(nameOf(e));
      setStroke(0);
      return miss();
    }
    setWrong(null);
    setStroke(stroke + 1);
    if (stroke + 1 < strokes.length) return;
    busy.current = true;
    setTimeout(() => {
      busy.current = false;
      setN(n + 1);
      setStroke(0);
      setShown(false);
    }, PAUSE_MS);
    if (n + 1 === queue.length) finish();
  };
  const onKeyRef = useRef(onKey);
  useEffect(() => {
    onKeyRef.current = onKey;
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKeyRef.current(e);
    window.addEventListener('keydown', listen, true);
    return () => {
      window.removeEventListener('keydown', listen, true);
      void confetti.reset();
    };
  }, []);

  const next = SHORTCUT_SETS[SHORTCUT_SETS.indexOf(set) + 1];
  const right = total - missed.length;
  const pressed = wrong && [...wrong.mods, wrong.key].map((k) => (mac ? MAC_SYMBOL : SYMBOL)[k] ?? k).join(' + ');

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 px-3 sm:gap-6 sm:px-5">
        <Link href="/practice#shortcuts" aria-label="Leave" title="Leave" className="icon-btn">
          <X className="h-5 w-5" />
        </Link>
        <div className="flex flex-1 justify-center">
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={0}
            aria-valuemax={queue.length}
            aria-valuenow={n}
            className="h-2 w-full max-w-2xl overflow-hidden rounded-full bg-[var(--surface-strong)]"
          >
            <div className="h-full rounded-full bg-[var(--main-color)] transition-[width] duration-200" style={{ width: `${(n / queue.length) * 100}%` }} />
          </div>
        </div>
        <div className="flex items-center">
          <IconButton label="Start again" onClick={onRepeat}>
            <RotateCcw className="h-5 w-5" />
          </IconButton>
          <SettingsButton />
        </div>
      </header>

      {question ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-10 px-5 pb-24 text-center">
          <div>
            <p className="text-[var(--sub-color)]">
              {set.title}, {question.recall ? 'from memory' : 'with the keys showing'}
            </p>
            <h1 className="title-lg mt-3" aria-live="polite">
              {shortcut.does}
            </h1>
          </div>
          <Caps strokes={strokes} done={stroke} hidden={hidden} mac={mac} />
          <p className="min-h-7 text-[var(--sub-color)]" aria-live="polite">
            {wrong ? (
              <>
                You pressed <strong className="font-semibold text-[var(--error-color)]">{pressed}</strong>. Press the keys above.
              </>
            ) : hidden ? (
              <>
                Not sure? Press <span className="kbd">Space</span> to see it.
              </>
            ) : question.recall ? (
              'Press it now, and it comes back once more at the end.'
            ) : (
              HOW[strokes.length > 1 ? 'sequence' : strokes[0].mods.length ? 'chord' : 'single']
            )}
          </p>
          <p className="hidden text-[var(--sub-color)] [@media(hover:none)]:block">You need a keyboard connected for this one.</p>
        </div>
      ) : (
        <section aria-live="polite" className="view-enter flex flex-1 flex-col items-center justify-center gap-9 px-6 pb-16 text-center">
          <Stars count={starsForRecall(right, total)} size="w-16 h-16" animate />
          <div>
            <h2 className="title-xl">{right === total ? 'All from memory' : `${right} of ${total} from memory`}</h2>
            <p className="lead mt-3">{right === total ? 'Now use them for real today.' : 'Run it again tomorrow. Shortcuts stick when you come back to them.'}</p>
          </div>
          {missed.length > 0 && (
            <ul className="rows w-full max-w-md text-left">
              {missed.slice(0, 5).map((at) => (
                <li key={at} className="flex items-center justify-between gap-4 px-5 py-3">
                  {set.list[at].does}
                  <span className="flex shrink-0 gap-1">
                    {strokesOf(set.list[at], set, mac).map(({ mods, key }, i) => (
                      <span key={i} className="kbd">
                        {[...mods, key].map((k) => (mac ? MAC_SYMBOL : SYMBOL)[k] ?? k).join(mac ? '' : ' + ')}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            {next && (
              <Link href={`/shortcuts/${next.id}`} className="btn-primary btn-lg">
                Next: {next.title}
              </Link>
            )}
            <button onClick={onRepeat} className={`btn-lg ${next ? 'btn-quiet' : 'btn-primary'}`}>
              Again
            </button>
          </div>
        </section>
      )}
    </main>
  );
};

export const ShortcutTrainer: React.FC<{ id: string }> = ({ id }) => {
  const [round, setRound] = useState(0);
  const again = () => setRound((r) => r + 1);
  useOnLeave(again);
  return useProgress() ? <Trainer key={round} set={shortcutSet(id)!} onRepeat={again} /> : null;
};
