'use client';

import React, { useEffect, useState } from 'react';
import { ALL_CHARS } from '@/lib/course/curriculum';
import { strokeFor } from '@/lib/course/keyboard';
import { KeyboardHands } from './KeyboardHands';

const LINES = ['const ready = true;', 'if (a && b) { run(); }', 'git commit -m "Hello"'];

/** The lesson keyboard typing a line of code by itself. */
export const HeroDemo: React.FC = () => {
  const [line, setLine] = useState(0);
  const [pos, setPos] = useState(0);
  const text = LINES[line];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const end = pos >= text.length;
    const shifted = !end && !!strokeFor(text[pos])?.shift;
    const t = setTimeout(
      () => {
        if (end) {
          setLine((line + 1) % LINES.length);
          setPos(0);
        } else setPos(pos + 1);
      },
      end ? 1600 : shifted ? 420 : 250
    );
    return () => clearTimeout(t);
  }, [line, pos, text]);

  const typed = pos > 0 ? strokeFor(text[pos - 1]) : null;
  return (
    <div aria-hidden="true">
      <p className="mb-4 whitespace-pre text-center font-mono text-[clamp(1rem,4.4vw,1.5rem)]">
        {text.slice(0, pos)}
        <span className="inline-block h-[1.2em] w-[3px] translate-y-[0.25em] rounded-full bg-[var(--main-color)]" />
        <span className="text-[var(--sub-color)] opacity-60">{text.slice(pos)}</span>
      </p>
      <KeyboardHands
        target={text[pos] ?? null}
        known={ALL_CHARS}
        lastPress={typed ? { code: typed.key.code, ok: true, n: pos } : null}
        className="w-full"
      />
    </div>
  );
};
