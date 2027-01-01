'use client';

import React from 'react';
import type { QuoteLength, TestMode, TimeOption, WordOption } from '@/types';
import { Segmented } from './ui/Segmented';

interface ModeSelectorProps {
  mode: TestMode;
  onSelectMode: (mode: TestMode) => void;
  timeOption: TimeOption;
  onSelectTime: (t: TimeOption) => void;
  wordOption: WordOption;
  onSelectWord: (w: WordOption) => void;
  quoteLength: QuoteLength;
  onSelectQuoteLength: (l: QuoteLength) => void;
  punctuation: boolean;
  onTogglePunctuation: () => void;
  numbers: boolean;
  onToggleNumbers: () => void;
}

const MODES: { value: TestMode; label: string }[] = [
  { value: 'time', label: 'Time' },
  { value: 'words', label: 'Words' },
  { value: 'quote', label: 'Quote' },
  { value: 'code', label: 'Code' },
  { value: 'zen', label: 'Free' },
];
const numbers = <T extends number>(list: T[], unit = '') => list.map((value) => ({ value, label: `${value}${unit}` }));
const TIMES = numbers<TimeOption>([15, 30, 60, 120], 's');
const WORDS = numbers<WordOption>([10, 25, 50, 100]);
const QUOTES: { value: QuoteLength; label: string }[] = [
  { value: 'short', label: 'Short' },
  { value: 'medium', label: 'Medium' },
  { value: 'long', label: 'Long' },
];

const Chip: React.FC<{ on: boolean; onClick: () => void; children: string }> = ({ on, onClick, children }) => (
  <button
    onClick={onClick}
    aria-pressed={on}
    className="h-11 rounded-full px-4 text-[15px] font-medium text-[var(--sub-color)] transition-colors hover:text-[var(--text-color)] aria-pressed:bg-[var(--main-soft)] aria-pressed:text-[var(--main-color)]"
  >
    {children}
  </button>
);

export const ModeSelector: React.FC<ModeSelectorProps> = (p) => (
  <div className="chrome flex select-none flex-wrap items-center justify-center gap-x-3 gap-y-2">
    <Segmented label="Test" options={MODES} value={p.mode} onChange={p.onSelectMode} />
    {(p.mode === 'time' || p.mode === 'code') && <Segmented label="Length" options={TIMES} value={p.timeOption} onChange={p.onSelectTime} />}
    {p.mode === 'words' && <Segmented label="Number of words" options={WORDS} value={p.wordOption} onChange={p.onSelectWord} />}
    {p.mode === 'quote' && <Segmented label="Quote length" options={QUOTES} value={p.quoteLength} onChange={p.onSelectQuoteLength} />}
    {p.mode !== 'quote' && p.mode !== 'code' && (
      <div className="flex">
        <Chip on={p.punctuation} onClick={p.onTogglePunctuation}>
          Punctuation
        </Chip>
        <Chip on={p.numbers} onClick={p.onToggleNumbers}>
          Numbers
        </Chip>
      </div>
    )}
  </div>
);
