'use client';

import React from 'react';
import { Clock, Type, Quote, Flame, AtSign, Hash } from 'lucide-react';
import { QuoteLength, TestMode, TimeOption, WordOption } from '@/types';
import { Segmented, SegmentedOption } from './ui/Segmented';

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

const MODE_OPTIONS: SegmentedOption<TestMode>[] = [
  { value: 'time', label: <><Clock className="w-3.5 h-3.5" />time</> },
  { value: 'words', label: <><Type className="w-3.5 h-3.5" />words</> },
  { value: 'quote', label: <><Quote className="w-3.5 h-3.5" />quote</> },
  { value: 'zen', label: <><Flame className="w-3.5 h-3.5" />zen</> },
];

const TIME_OPTIONS: SegmentedOption<TimeOption>[] = [15, 30, 60, 120].map((t) => ({
  value: t as TimeOption,
  label: t,
}));
const WORD_OPTIONS: SegmentedOption<WordOption>[] = [10, 25, 50, 100].map((w) => ({
  value: w as WordOption,
  label: w,
}));
const QUOTE_OPTIONS: SegmentedOption<QuoteLength>[] = (['short', 'medium', 'long'] as QuoteLength[]).map(
  (l) => ({ value: l, label: l })
);

const Toggle: React.FC<{
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}> = ({ active, onClick, label, children }) => (
  <button
    onClick={onClick}
    aria-pressed={active}
    title={label}
    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] text-[12px] font-medium transition-all duration-200 active:scale-[0.96] ${
      active
        ? 'text-[var(--main-color)] bg-[var(--main-soft)]'
        : 'text-[var(--sub-color)] hover:text-[var(--text-color)]'
    }`}
  >
    {children}
    <span className="hidden sm:inline">{label}</span>
  </button>
);

const Divider = () => <span className="w-px h-5 bg-[var(--line)] mx-1.5 shrink-0" />;

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  mode,
  onSelectMode,
  timeOption,
  onSelectTime,
  wordOption,
  onSelectWord,
  quoteLength,
  onSelectQuoteLength,
  punctuation,
  onTogglePunctuation,
  numbers,
  onToggleNumbers,
}) => {
  const showSub = mode !== 'zen';
  const canModify = mode === 'time' || mode === 'words' || mode === 'zen';

  return (
    <div className="chrome flex flex-wrap items-center justify-center gap-y-1 p-1.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] backdrop-blur-xl font-mono select-none shadow-[0_10px_40px_-20px_rgba(0,0,0,0.6)]">
      <div
        className={`flex items-center overflow-hidden transition-all duration-300 ease-[var(--ease-out)] ${
          canModify ? 'max-w-[260px] opacity-100' : 'max-w-0 opacity-0'
        }`}
      >
        <Toggle active={punctuation} onClick={onTogglePunctuation} label="punctuation">
          <AtSign className="w-3.5 h-3.5" />
        </Toggle>
        <Toggle active={numbers} onClick={onToggleNumbers} label="numbers">
          <Hash className="w-3.5 h-3.5" />
        </Toggle>
        <Divider />
      </div>

      <Segmented ariaLabel="Test mode" options={MODE_OPTIONS} value={mode} onChange={onSelectMode} />

      <div
        className={`flex items-center overflow-hidden transition-all duration-300 ease-[var(--ease-out)] ${
          showSub ? 'max-w-[320px] opacity-100' : 'max-w-0 opacity-0'
        }`}
      >
        <Divider />
        <div key={mode} className="fade-in">
          {mode === 'time' && (
            <Segmented size="sm" ariaLabel="Duration" options={TIME_OPTIONS} value={timeOption} onChange={onSelectTime} />
          )}
          {mode === 'words' && (
            <Segmented size="sm" ariaLabel="Word count" options={WORD_OPTIONS} value={wordOption} onChange={onSelectWord} />
          )}
          {mode === 'quote' && (
            <Segmented
              size="sm"
              ariaLabel="Quote length"
              options={QUOTE_OPTIONS}
              value={quoteLength}
              onChange={onSelectQuoteLength}
            />
          )}
        </div>
      </div>
    </div>
  );
};
