'use client';

import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MousePointerClick, RotateCcw } from 'lucide-react';
import {
  CaretStyle,
  QuoteLength,
  SecondSnapshot,
  SoundPack,
  TestMode,
  TestResult,
  TimeOption,
  WordOption,
} from '@/types';
import { getRandomQuote, getRandomWords } from '@/lib/constants/words';
import { ALL_CHARS } from '@/lib/course/curriculum';
import { KeyboardHands } from './course/KeyboardHands';
import { soundPlayer } from '@/lib/sound/soundPlayer';

interface TypingAreaProps {
  mode: TestMode;
  timeOption: TimeOption;
  wordOption: WordOption;
  quoteLength: QuoteLength;
  punctuation: boolean;
  numbers: boolean;
  soundPack: SoundPack;
  soundVolume: number;
  caretStyle: CaretStyle;
  /** Show the keyboard and hands under the words. */
  showGuide?: boolean;
  onFinishTest: (result: TestResult) => void;
  onTypingStateChange?: (isTyping: boolean) => void;
}

type LetterStatus = 'pending' | 'correct' | 'incorrect' | 'extra' | 'missed';

interface LetterInfo {
  char: string;
  status: LetterStatus;
}

interface WordInfo {
  original: string;
  letters: LetterInfo[];
}

const toWord = (w: string): WordInfo => ({
  original: w,
  letters: w.split('').map((c) => ({ char: c, status: 'pending' })),
});

const wordHasError = (w: WordInfo) =>
  w.letters.some((l) => l.status === 'incorrect' || l.status === 'extra' || l.status === 'missed');

// ─────────────────────────────────────────────────────────────
// Word: memoised so a keystroke only re-renders the active word.
// ─────────────────────────────────────────────────────────────
const LETTER_CLASS: Record<LetterStatus, string> = {
  pending: 'text-[var(--sub-color)]',
  correct: 'text-[var(--text-color)]',
  incorrect: 'letter-incorrect',
  extra: 'text-[var(--error-extra-color)]',
  missed: 'text-[var(--error-color)]/45',
};

const Word = memo(function Word({
  word,
  index,
  isPast,
}: {
  word: WordInfo;
  index: number;
  isPast: boolean;
}) {
  const hasError = isPast && wordHasError(word);
  return (
    <div
      data-w={index}
      className={`relative whitespace-nowrap transition-opacity duration-300 ${hasError ? 'word-error' : ''} ${
        isPast ? 'opacity-80' : ''
      }`}
    >
      {word.letters.map((l, i) => (
        <span key={i} className={`letter ${LETTER_CLASS[l.status]}`}>
          {l.char}
        </span>
      ))}
    </div>
  );
});

// ─────────────────────────────────────────────────────────────

const VISIBLE_LINES = 3;

export const TypingArea: React.FC<TypingAreaProps> = ({
  mode,
  timeOption,
  wordOption,
  quoteLength,
  punctuation,
  numbers,
  soundPack,
  soundVolume,
  caretStyle,
  showGuide = false,
  onFinishTest,
  onTypingStateChange,
}) => {
  const [words, setWords] = useState<WordInfo[]>([]);
  const [quoteSource, setQuoteSource] = useState('');
  const [wordIdx, setWordIdx] = useState(0);
  const [letterIdx, setLetterIdx] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [isFocused, setIsFocused] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveWpm, setLiveWpm] = useState(0);
  const [liveAcc, setLiveAcc] = useState(100);
  const [generation, setGeneration] = useState(0);
  const [isIdle, setIsIdle] = useState(true);
  const [shakeIdx, setShakeIdx] = useState(-1);

  const [caret, setCaret] = useState({ x: 0, y: 0, w: 14, h: 32 });
  const [lineH, setLineH] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const [layoutTick, setLayoutTick] = useState(0);

  const innerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const finishedRef = useRef(false);

  const stats = useRef({ correct: 0, incorrect: 0, extra: 0, missed: 0, keystrokes: 0 });
  const secondBucket = useRef({ chars: 0, errors: 0 });
  const timelineRef = useRef<SecondSnapshot[]>([]);

  // ── Setup / restart ──
  const initTest = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    finishedRef.current = false;
    stats.current = { correct: 0, incorrect: 0, extra: 0, missed: 0, keystrokes: 0 };
    secondBucket.current = { chars: 0, errors: 0 };
    timelineRef.current = [];
    if (progressRef.current) progressRef.current.style.transform = 'scaleX(0)';

    let list: string[];
    let source = '';
    if (mode === 'words') list = getRandomWords(wordOption, punctuation, numbers);
    else if (mode === 'quote') {
      const q = getRandomQuote(quoteLength);
      list = q.text.split(' ');
      source = q.source;
    } else list = getRandomWords(200, punctuation, numbers);

    setWords(list.map(toWord));
    setQuoteSource(source);
    setWordIdx(0);
    setLetterIdx(0);
    setHasStarted(false);
    setElapsedSec(0);
    setLiveWpm(0);
    setLiveAcc(100);
    setScrollY(0);
    setIsIdle(true);
    setGeneration((g) => g + 1);
    onTypingStateChange?.(false);

    requestAnimationFrame(() => inputRef.current?.focus());
  }, [mode, wordOption, quoteLength, punctuation, numbers, onTypingStateChange]);

  // Words are random, so they are generated after hydration to avoid a server/client mismatch.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
    initTest();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [initTest]);

  // ── Finish ──
  const finishTest = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    onTypingStateChange?.(false);
    if (soundPack === 'typewriter') soundPlayer.playBell(soundVolume);

    const elapsedMs = startTimeRef.current ? performance.now() - startTimeRef.current : 0;
    const duration =
      mode === 'time' ? timeOption : Math.max(1, Math.round((elapsedMs / 1000) * 10) / 10);
    const s = stats.current;
    const totalChars = s.correct + s.incorrect + s.extra;
    const minutes = Math.max(1 / 60, duration / 60);
    const wpm = Math.round(s.correct / 5 / minutes);
    const rawWpm = Math.round(totalChars / 5 / minutes);
    const accuracy = totalChars > 0 ? Math.round((s.correct / totalChars) * 100) : 0;

    // Consistency from per-second raw speed (coefficient of variation).
    let consistency = 100;
    const raws = timelineRef.current.map((t) => t.raw);
    if (raws.length > 1) {
      const avg = raws.reduce((a, b) => a + b, 0) / raws.length;
      const sd = Math.sqrt(raws.reduce((a, b) => a + (b - avg) ** 2, 0) / raws.length);
      consistency = Math.max(0, Math.min(100, Math.round(100 - (sd / Math.max(1, avg)) * 100)));
    }

    const modeConfig =
      mode === 'time' ? `${timeOption}s` : mode === 'words' ? `${wordOption}w` : mode === 'quote' ? quoteLength : 'zen';

    onFinishTest({
      id: `test_${Date.now()}`,
      timestamp: Date.now(),
      wpm,
      rawWpm,
      accuracy,
      consistency,
      characters: { correct: s.correct, incorrect: s.incorrect, extra: s.extra, missed: s.missed },
      mode,
      modeConfig,
      punctuation,
      numbers,
      duration,
      timeline: [...timelineRef.current],
    });
  }, [mode, timeOption, wordOption, quoteLength, punctuation, numbers, soundPack, soundVolume, onFinishTest, onTypingStateChange]);

  const finishRef = useRef(finishTest);
  useEffect(() => {
    finishRef.current = finishTest;
  }, [finishTest]);

  // ── Clock: a single rAF loop drives the progress bar and per-second snapshots ──
  const startClock = useCallback(() => {
    startTimeRef.current = performance.now();
    let lastSecond = 0;
    const tick = () => {
      const ms = performance.now() - startTimeRef.current;
      const sec = Math.floor(ms / 1000);

      if (progressRef.current && mode === 'time') {
        progressRef.current.style.transform = `scaleX(${Math.min(1, ms / (timeOption * 1000))})`;
      }

      if (sec > lastSecond) {
        for (let k = lastSecond + 1; k <= sec; k++) {
          const st = stats.current;
          const minutes = k / 60;
          timelineRef.current.push({
            second: k,
            wpm: Math.round(st.correct / 5 / minutes),
            raw: Math.round((secondBucket.current.chars / 5) * 60),
            errors: secondBucket.current.errors,
          });
          secondBucket.current = { chars: 0, errors: 0 };
        }
        lastSecond = sec;
        setElapsedSec(sec);
        const st = stats.current;
        setLiveWpm(Math.round(st.correct / 5 / (ms / 60000)));
      }

      if (mode === 'time' && ms >= timeOption * 1000) {
        finishRef.current();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [mode, timeOption]);

  // ── Caret & line scrolling (measured from layout, not from transforms) ──
  useLayoutEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const wordEl = inner.querySelector<HTMLElement>(`[data-w="${wordIdx}"]`);
    if (!wordEl) return;

    const firstWord = inner.querySelector<HTMLElement>('[data-w]');
    const lh = wordEl.offsetHeight;
    if (lh && lh !== lineH) setLineH(lh);

    const letters = wordEl.children;
    let x = wordEl.offsetLeft;
    let w = 14;
    let h = lh * 0.72;
    if (letters.length > 0) {
      const atEnd = letterIdx >= letters.length;
      const ref = letters[Math.min(letterIdx, letters.length - 1)] as HTMLElement;
      x = wordEl.offsetLeft + ref.offsetLeft + (atEnd ? ref.offsetWidth : 0);
      w = ref.offsetWidth;
      h = ref.offsetHeight * 0.92;
    }
    const y = wordEl.offsetTop + (lh - h) / 2;
    setCaret((c) => (c.x === x && c.y === y && c.w === w && c.h === h ? c : { x, y, w, h }));

    // Keep the active line as the second visible line once we're past line one.
    const top = wordEl.offsetTop - (firstWord?.offsetTop ?? 0);
    const line = lh ? Math.round(top / lh) : 0;
    const target = line >= 2 ? (line - 1) * lh : 0;
    setScrollY((prev) => (prev === target ? prev : target));
  }, [wordIdx, letterIdx, words, generation, lineH, layoutTick]);

  // Re-measure when the container reflows (window resize, web font swap, etc).
  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    let lastW = inner.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (inner.offsetWidth !== lastW) {
        lastW = inner.offsetWidth;
        setLayoutTick((t) => t + 1);
      }
    });
    ro.observe(inner);
    document.fonts?.ready.then(() => setLayoutTick((t) => t + 1));
    return () => ro.disconnect();
  }, [generation]);

  const markActive = () => {
    setIsIdle(false);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIsIdle(true), 900);
  };

  // ── Input ──
  const handleKey = (key: string, ctrlKey: boolean): boolean => {
    if (key === 'Tab') {
      initTest();
      return true;
    }
    if (key === 'Escape') {
      if (mode === 'zen' && hasStarted) finishTest();
      else initTest();
      return true;
    }
    if (finishedRef.current) return false;

    const cur = words[wordIdx];
    if (!cur) return false;
    const isChar = key.length === 1;
    if (!isChar && key !== 'Backspace') return false;

    if (!hasStarted && isChar && key !== ' ') {
      setHasStarted(true);
      onTypingStateChange?.(true);
      startClock();
    }
    if (!hasStarted && !isChar) return true;
    if (!hasStarted && key === ' ') return true;

    markActive();

    const replaceWord = (idx: number, next: WordInfo, extra?: WordInfo[]) => {
      setWords((prev) => {
        const copy = prev.slice();
        copy[idx] = next;
        return extra ? copy.concat(extra) : copy;
      });
    };

    const updateAcc = () => {
      const s = stats.current;
      const total = s.correct + s.incorrect + s.extra;
      setLiveAcc(total ? Math.round((s.correct / total) * 100) : 100);
    };

    // SPACE → commit word
    if (key === ' ') {
      if (letterIdx === 0) return true;
      soundPlayer.playKey(soundPack, soundVolume, true);
      let missed = 0;
      const letters = cur.letters.map((l) => {
        if (l.status === 'pending') {
          missed++;
          return { ...l, status: 'missed' as const };
        }
        return l;
      });
      stats.current.missed += missed;
      stats.current.incorrect += missed;
      secondBucket.current.chars++;
      if (missed) {
        secondBucket.current.errors += missed;
        setShakeIdx(wordIdx);
      } else {
        stats.current.correct++; // the space itself counts as a correct char
      }
      updateAcc();

      const isLast = wordIdx >= words.length - 1;
      const needsMore = (mode === 'time' || mode === 'zen') && wordIdx > words.length - 40;
      replaceWord(
        wordIdx,
        { ...cur, letters },
        needsMore ? getRandomWords(80, punctuation, numbers).map(toWord) : undefined
      );
      if (isLast) {
        finishTest();
        return true;
      }
      setWordIdx(wordIdx + 1);
      setLetterIdx(0);
      return true;
    }

    // BACKSPACE
    if (key === 'Backspace') {
      soundPlayer.playKey(soundPack, soundVolume);
      if (letterIdx > 0) {
        if (ctrlKey) {
          const letters = cur.letters
            .filter((l) => l.status !== 'extra')
            .map((l) => ({ ...l, status: 'pending' as const }));
          replaceWord(wordIdx, { ...cur, letters });
          setLetterIdx(0);
          return true;
        }
        const last = cur.letters[letterIdx - 1];
        const letters =
          last.status === 'extra'
            ? cur.letters.filter((_, i) => i !== letterIdx - 1)
            : cur.letters.map((l, i) => (i === letterIdx - 1 ? { ...l, status: 'pending' as const } : l));
        replaceWord(wordIdx, { ...cur, letters });
        setLetterIdx(letterIdx - 1);
      } else if (wordIdx > 0) {
        const prev = words[wordIdx - 1];
        if (wordHasError(prev)) {
          // Re-open the previous word; missed letters become pending again.
          const letters = prev.letters.map((l) => (l.status === 'missed' ? { ...l, status: 'pending' as const } : l));
          replaceWord(wordIdx - 1, { ...prev, letters });
          const typed = letters.findIndex((l) => l.status === 'pending');
          setWordIdx(wordIdx - 1);
          setLetterIdx(typed === -1 ? letters.length : typed);
        }
      }
      return true;
    }

    // CHARACTER
    stats.current.keystrokes++;
    secondBucket.current.chars++;
    const expected = cur.letters[letterIdx];
    const isMatch = !!expected && expected.status === 'pending' && expected.char === key;

    if (isMatch) {
      soundPlayer.playKey(soundPack, soundVolume, false, false);
      stats.current.correct++;
      replaceWord(wordIdx, {
        ...cur,
        letters: cur.letters.map((l, i) => (i === letterIdx ? { ...l, status: 'correct' } : l)),
      });
      setLetterIdx(letterIdx + 1);
      const ms = startTimeRef.current ? performance.now() - startTimeRef.current : 0;
      if (ms > 1500) setLiveWpm(Math.round(stats.current.correct / 5 / (ms / 60000)));

      const finishedLastWord =
        (mode === 'words' || mode === 'quote') &&
        wordIdx === words.length - 1 &&
        letterIdx + 1 >= cur.letters.length;
      if (finishedLastWord) finishTest();
    } else {
      soundPlayer.playKey(soundPack, soundVolume, false, true);
      stats.current.incorrect++;
      secondBucket.current.errors++;
      if (expected) {
        replaceWord(wordIdx, {
          ...cur,
          letters: cur.letters.map((l, i) => (i === letterIdx ? { ...l, status: 'incorrect' } : l)),
        });
      } else {
        if (cur.letters.length - cur.original.length >= 12) return true; // cap runaway extras
        stats.current.extra++;
        replaceWord(wordIdx, { ...cur, letters: [...cur.letters, { char: key, status: 'extra' }] });
      }
      setLetterIdx(letterIdx + 1);
    }
    updateAcc();
    return true;
  };

  const handleKeyRef = useRef(handleKey);
  useLayoutEffect(() => {
    handleKeyRef.current = handleKey;
  });

  // Typing anywhere on the page refocuses the test (unless a dialog or field has focus).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      if (active === inputRef.current) return;
      if (document.querySelector('[role="dialog"]')) return;
      const tag = active?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active?.isContentEditable) return;
      if (e.key.length !== 1 && e.key !== 'Tab') return;
      if (e.key === ' ' && (tag === 'BUTTON' || tag === 'A')) return;
      e.preventDefault();
      inputRef.current?.focus();
      handleKeyRef.current(e.key, e.ctrlKey);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (shakeIdx < 0) return;
    const t = setTimeout(() => setShakeIdx(-1), 240);
    return () => clearTimeout(t);
  }, [shakeIdx]);

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.metaKey || e.altKey) return;
    if (e.ctrlKey && e.key !== 'Backspace') return;
    if (handleKeyRef.current(e.key, e.ctrlKey)) e.preventDefault();
  };

  // ── Derived display ──
  const timeLeft = Math.max(0, timeOption - elapsedSec);
  const counter =
    mode === 'time'
      ? String(timeLeft)
      : mode === 'words' || mode === 'quote'
      ? `${Math.min(wordIdx, words.length)}/${words.length}`
      : `${elapsedSec}s`;

  const windowH = lineH ? lineH * VISIBLE_LINES : undefined;
  const caretClass =
    caretStyle === 'line'
      ? 'caret-line'
      : caretStyle === 'block'
      ? 'caret-block'
      : caretStyle === 'underline'
      ? 'caret-underline'
      : 'caret-box';
  const caretWidth = caretStyle === 'line' ? 3 : caret.w;
  const caretX = caretStyle === 'line' ? caret.x - 1.5 : caret.x;

  return (
    <div className="relative w-full max-w-5xl flex flex-col items-center select-none">
      {/* Test progress (time mode) */}
      <div className="progress-track" aria-hidden="true">
        <div
          ref={progressRef}
          className="progress-fill"
          style={{ transform: 'scaleX(0)', opacity: hasStarted && mode === 'time' ? 1 : 0, transition: 'opacity .4s ease' }}
        />
      </div>

      <input
        ref={inputRef}
        type="text"
        aria-label="Typing input"
        className="fixed -top-[9999px] left-0 w-px h-px opacity-0"
        onKeyDown={onInputKeyDown}
        onChange={() => {}}
        value=""
        onFocus={() => {
          setIsFocused(true);
          if (hasStarted && !finishedRef.current) onTypingStateChange?.(true);
        }}
        onBlur={() => {
          setIsFocused(false);
          onTypingStateChange?.(false); // bring the chrome back while paused
        }}
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />

      {/* Live stats */}
      <div className="w-full flex items-end justify-between mb-5 px-1 h-12 font-mono">
        <div className="flex items-baseline gap-5">
          <span
            className={`text-[2.6rem] leading-none font-bold tabular-nums tracking-tight transition-colors duration-300 ${
              hasStarted ? 'text-[var(--main-color)]' : 'text-[var(--main-color)]/50'
            }`}
          >
            {counter}
          </span>
          <div
            className={`flex items-baseline gap-4 text-sm tabular-nums transition-all duration-500 ease-[var(--ease-out)] ${
              hasStarted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
            }`}
          >
            <span className="text-[var(--text-color)]/80">
              <span className="font-semibold">{liveWpm}</span>
              <span className="ml-1 text-[var(--sub-color)]">wpm</span>
            </span>
            <span className="text-[var(--text-color)]/80">
              <span className="font-semibold">{liveAcc}%</span>
              <span className="ml-1 text-[var(--sub-color)]">acc</span>
            </span>
          </div>
        </div>
        {mode === 'quote' && quoteSource && (
          <span className="chrome text-xs text-[var(--sub-color)] italic truncate max-w-[50%]">— {quoteSource}</span>
        )}
      </div>

      {/* Words */}
      <div
        className="relative w-full cursor-text"
        onMouseDown={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <div
          className="words-mask relative w-full overflow-hidden"
          style={{ height: windowH, minHeight: windowH ? undefined : '9rem' }}
        >
          <div key={generation} className="rise">
          <div
            ref={innerRef}
            className={`relative flex flex-wrap content-start gap-x-[0.6em] font-mono leading-[1.65] transition-[transform,filter,opacity] duration-300 ease-[var(--ease-out)] ${
              isFocused ? '' : 'words-blur'
            }`}
            style={{
              fontSize: 'clamp(1.25rem, 2.3vw, 1.85rem)',
              transform: `translate3d(0, ${-scrollY}px, 0)`,
            }}
          >
            {caretStyle !== 'off' && (
              <div
                className={`caret ${caretClass} ${isIdle ? 'caret-idle' : ''}`}
                style={{
                  transform: `translate3d(${caretX}px, ${caret.y}px, 0)`,
                  width: caretWidth,
                  height: caret.h,
                  opacity: isFocused ? 1 : 0,
                }}
              />
            )}
            {words.map((w, i) => (
              <div key={i} className={i === shakeIdx ? 'word-shake' : undefined}>
                <Word word={w} index={i} isPast={i < wordIdx} />
              </div>
            ))}
          </div>
          </div>
        </div>

        {/* Focus prompt */}
        <div
          className={`absolute inset-0 grid place-items-center transition-all duration-300 ease-[var(--ease-out)] ${
            isFocused ? 'opacity-0 pointer-events-none scale-[0.98]' : 'opacity-100 scale-100'
          }`}
        >
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)]/90 backdrop-blur-xl text-sm text-[var(--text-color)] shadow-2xl">
            <MousePointerClick className="w-4 h-4 text-[var(--main-color)]" />
            Click or press any key to focus
          </div>
        </div>
      </div>

      {showGuide && words[wordIdx] && (
        <KeyboardHands
          target={words[wordIdx].letters[letterIdx]?.char ?? ' '}
          known={ALL_CHARS}
          className="mt-8 w-full max-w-2xl"
        />
      )}

      {/* Restart */}
      <div className="chrome chrome-down mt-10 flex flex-col items-center gap-3">
        <button
          onClick={() => initTest()}
          aria-label="Restart test"
          className="group grid place-items-center w-12 h-12 rounded-2xl text-[var(--sub-color)] hover:text-[var(--text-color)] hover:bg-[var(--surface)] transition-all duration-200 active:scale-90"
        >
          <RotateCcw className="w-5 h-5 transition-transform duration-500 ease-[var(--ease-out)] group-hover:-rotate-180" />
        </button>
      </div>
    </div>
  );
};
