'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ModeSelector } from '@/components/ModeSelector';
import { ResultScreen } from '@/components/ResultScreen';
import { Shell } from '@/components/Shell';
import { TestStats } from '@/components/TestStats';
import { TypingArea } from '@/components/TypingArea';
import { useProgress } from '@/lib/course/progress';
import { saveTestResult } from '@/lib/storage/localStorage';
import { useSettings } from '@/lib/storage/useSettings';
import type { QuoteLength, TestMode, TestResult, TimeOption, WordOption } from '@/types';

const ABOUT: [title: string, text: React.ReactNode][] = [
  [
    'How speed is worked out',
    'A word counts as five characters, spaces included. Words a minute is the correct characters divided by five, for each minute of typing. Raw speed counts the wrong ones too.',
  ],
  [
    'Useful keys',
    <>
      <span className="kbd">Tab</span> starts a new test and <span className="kbd">Esc</span> resets this one. <span className="whitespace-nowrap">
        <span className="kbd">Ctrl</span> <span className="kbd">⌫</span>
      </span>{' '}
      deletes a word.
    </>,
  ],
  ['Where results are kept', 'Your results stay in this browser and show up under Progress. There is no account and nothing is uploaded.'],
];

export function TestView() {
  const settings = useSettings();
  const progress = useProgress();
  const [mode, setMode] = useState<TestMode>('time');
  const [timeOption, setTimeOption] = useState<TimeOption>(30);
  const [wordOption, setWordOption] = useState<WordOption>(25);
  const [quoteLength, setQuoteLength] = useState<QuoteLength>('medium');
  const [punctuation, setPunctuation] = useState(false);
  const [numbers, setNumbers] = useState(false);

  // Active typing state
  const [activeResult, setActiveResult] = useState<TestResult | null>(null);
  const [testKey, setTestKey] = useState(0);
  const [isTyping, setIsTyping] = useState(false);

  const handleResetTest = useCallback(() => {
    setActiveResult(null);
    setIsTyping(false);
    setTestKey((k) => k + 1);
  }, []);

  const handleFinishTest = useCallback((result: TestResult) => {
    const { isPb } = saveTestResult(result);
    result.isPb = isPb;
    setIsTyping(false);
    setActiveResult(result);
  }, []);

  const handleTypingStateChange = useCallback((typing: boolean) => {
    setIsTyping(typing);
  }, []);

  // Focus mode: CSS fades the surrounding chrome while typing.
  useEffect(() => {
    document.body.dataset.typing = String(isTyping);
    return () => {
      delete document.body.dataset.typing;
    };
  }, [isTyping]);

  // Showing the cursor again ends focus mode (as in a native editor).
  useEffect(() => {
    if (!isTyping) return;
    const onMove = (e: MouseEvent) => {
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) document.body.dataset.typing = 'false';
    };
    const onKey = () => {
      document.body.dataset.typing = 'true';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [isTyping]);

  const resetWith = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    handleResetTest();
  };

  return (
    <Shell>
      <h1 className="sr-only">Typing speed test</h1>
      <div className="wrap flex flex-1 flex-col items-center justify-center py-8">
        {activeResult ? (
          <ResultScreen key={activeResult.id} result={activeResult} onNextTest={handleResetTest} />
        ) : (
            <div className="flex w-full flex-col items-center gap-6">
              <ModeSelector
                mode={mode}
                onSelectMode={resetWith(setMode)}
                timeOption={timeOption}
                onSelectTime={resetWith(setTimeOption)}
                wordOption={wordOption}
                onSelectWord={resetWith(setWordOption)}
                quoteLength={quoteLength}
                onSelectQuoteLength={resetWith(setQuoteLength)}
                punctuation={punctuation}
                onTogglePunctuation={() => {
                  setPunctuation((p) => !p);
                  handleResetTest();
                }}
                numbers={numbers}
                onToggleNumbers={() => {
                  setNumbers((n) => !n);
                  handleResetTest();
                }}
              />

              <TypingArea
                key={testKey}
                mode={mode}
                timeOption={timeOption}
                wordOption={wordOption}
                quoteLength={quoteLength}
                punctuation={punctuation}
                numbers={numbers}
                soundPack={settings.soundPack}
                soundVolume={settings.soundVolume}
                caretStyle={settings.caretStyle}
                showGuide={settings.testGuide}
                onFinishTest={handleFinishTest}
                onTypingStateChange={handleTypingStateChange}
              />
            </div>
        )}
      </div>

      {!activeResult && progress && <TestStats key={testKey} />}
      {!activeResult && (
        <section aria-label="About the test" className="chrome wrap grid gap-4 md:grid-cols-3">
          {ABOUT.map(([title, text]) => (
            <div key={title} className="card p-6">
              <h2 className="title-sm">{title}</h2>
              <p className="mt-1.5 leading-relaxed text-[var(--sub-color)]">{text}</p>
            </div>
          ))}
        </section>
      )}
    </Shell>
  );
}
