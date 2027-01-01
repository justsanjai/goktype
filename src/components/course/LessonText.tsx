'use client';

import React, { memo, useMemo, useSyncExternalStore } from 'react';
import type { Run } from '@/lib/course/engine';
import { layoutText, TILES } from '@/lib/course/parts';
import { useSettings } from '@/lib/storage/useSettings';

/** Width of one character of the code font, in em. */
const CHAR = 0.61;
const SCALE = { small: 0.84, medium: 1, large: 1.18 };

type State = 'done' | 'missed' | 'now' | 'next';

interface LineProps {
  text: string;
  /** Position of the line's first character. */
  start: number;
  /** Cursor position, clamped to the line so that other lines do not redraw on every key. */
  pos: number;
  missed: ReadonlySet<number>;
  /** Marker position inside this line, or -1. */
  pace: number;
  wrong: boolean;
}

const stateAt = (i: number, pos: number, missed: ReadonlySet<number>): State =>
  i === pos ? 'now' : i > pos ? 'next' : missed.has(i) ? 'missed' : 'done';

const Glyphs: React.FC<LineProps> = memo(function Glyphs({ text, start, pos, missed, pace, wrong }) {
  return [...text].map((c, i) => {
    const state = stateAt(start + i, pos, missed);
    return (
      <span
        key={i}
        className="glyph"
        data-state={state}
        data-space={c === ' ' || undefined}
        data-wrong={(state === 'now' && wrong) || undefined}
        data-pace={start + i === pace || undefined}
      >
        {c === '\n' ? (state === 'now' ? '↵' : ' ') : c}
      </span>
    );
  });
});

const Tiles: React.FC<LineProps> = ({ text, start, pos, missed, wrong }) => (
  <div className="flex justify-center gap-1.5 sm:gap-2">
    {/* Short last screens are padded, so every group starts in the same place. */}
    {[...text.padEnd(TILES, '\0')].map((c, i) =>
      c === '\0' ? (
        <span key={i} className="tile invisible" data-space aria-hidden="true" />
      ) : (
        <span
          key={i}
          className="tile"
          data-state={stateAt(start + i, pos, missed)}
          data-space={c === ' ' || undefined}
          data-wrong={(start + i === pos && wrong) || undefined}
        >
          {c === ' ' ? '␣' : c}
        </span>
      )
    )}
  </div>
);

const PHONE = '(max-width: 640px)';
const onPhoneChange = (fn: () => void) => {
  const query = matchMedia(PHONE);
  query.addEventListener('change', fn);
  return () => query.removeEventListener('change', fn);
};

interface LessonTextProps {
  tiles: boolean;
  run: Run;
  /** Position of the marker that moves at the goal speed. */
  pace: number | null;
  /** The last key was wrong, so the cursor turns red until the right one. */
  wrong: boolean;
}

/** What to type: big tiles for key drills, centred lines for words, a code block for code. */
export const LessonText: React.FC<LessonTextProps> = ({ tiles, run, pace, wrong }) => {
  const isCode = run.text.includes('\n');
  const scale = SCALE[useSettings().textSize];
  const phone = useSyncExternalStore(onPhoneChange, () => matchMedia(PHONE).matches, () => false);
  const lineLength = phone ? 24 : 38;
  const ranges = useMemo(() => layoutText(run.text, tiles ? TILES : lineLength, !tiles), [run.text, tiles, lineLength]);
  const active = ranges.findIndex(([, end]) => run.pos < end);
  const at = active < 0 ? ranges.length - 1 : active;
  const line = ([start, end]: [number, number]): LineProps => ({
    text: run.text.slice(start, end),
    start,
    pos: Math.min(end, Math.max(start - 1, run.pos)),
    missed: run.missed,
    pace: pace !== null && pace >= start && pace < end ? pace : -1,
    wrong: wrong && run.pos >= start && run.pos < end,
  });

  if (tiles)
    return (
      <div style={{ ['--scale' as string]: scale }}>
        <Tiles {...line(ranges[at])} />
      </div>
    );

  const visible = Math.min(ranges.length, isCode ? 4 : 3);
  const offset = Math.min(Math.max(0, at - 1), ranges.length - visible);
  // Widths in em: one character of the font, plus the padding that globals.css gives letters and spaces.
  const widest = Math.max(
    ...ranges.map(([a, b]) => {
      const line = run.text.slice(a, b);
      if (isCode) return (line.length + 4) * CHAR;
      const spaces = line.split(' ').length - 1 + (line.endsWith(' ') ? 1 : 0);
      return line.replaceAll(' ', '').length * (CHAR + 0.09) + spaces * (CHAR + 0.32);
    })
  );
  const lineHeight = isCode ? 1.7 : 2;
  return (
    <div
      className={`lesson-lines mx-auto w-fit max-w-full overflow-hidden font-mono ${
        isCode ? 'rounded-3xl bg-[var(--surface)] px-6 py-3' : ''
      }`}
      data-code={isCode || undefined}
      style={{
        lineHeight,
        fontSize: isCode
          ? `min(${1.9 * scale}rem, calc(var(--code-max) * ${scale}), calc((100cqw - 3rem) / ${widest}))`
          : `min(${2.6 * scale}rem, calc(var(--line-max) * ${scale}), calc(100cqw / ${Math.max(widest, phone ? 16 : 22)}))`,
      }}
    >
      <div className="overflow-hidden" style={{ height: `${visible * lineHeight}em` }}>
        <div
          className="transition-transform duration-150 ease-out motion-reduce:transition-none"
          style={{ transform: `translateY(-${offset * lineHeight}em)` }}
        >
          {ranges.map((range, i) => (
            <div key={range[0]} className={`flex ${isCode ? '' : 'justify-center'}`} style={{ height: `${lineHeight}em` }}>
              {isCode && (
                <span className="w-[4ch] shrink-0 select-none text-[var(--sub-color)] opacity-60" aria-hidden="true">
                  {i + 1}
                </span>
              )}
              {/* Balances the space that ends the line, which would pull the words off centre. */}
              {!isCode && run.text[range[1] - 1] === ' ' && <span className="glyph" data-space aria-hidden="true">{' '}</span>}
              <span>
                <Glyphs {...line(range)} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
