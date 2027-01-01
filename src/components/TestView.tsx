'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Trophy, User } from 'lucide-react';
import { Header, NavButton } from '@/components/Header';
import { ModeSelector } from '@/components/ModeSelector';
import { TypingArea } from '@/components/TypingArea';
import { ResultScreen } from '@/components/ResultScreen';
import { ProfileView } from '@/components/ProfileView';
import { StatsModal } from '@/components/StatsModal';
import { LeaderboardModal } from '@/components/LeaderboardModal';
import { Footer } from '@/components/Footer';
import { SEOContent } from '@/components/SEOContent';
import {
  QuoteLength,
  TestMode,
  TestResult,
  TimeOption,
  UserProfile,
  WordOption,
} from '@/types';
import {
  DEFAULT_PROFILE,
  loadUserProfile,
  saveUserProfile,
  saveTestResult,
} from '@/lib/storage/localStorage';
import { useSettings } from '@/lib/storage/useSettings';

export function TestView() {
  const settings = useSettings();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [activeView, setActiveView] = useState<'test' | 'profile'>('test');
  const [isClientLoaded, setIsClientLoaded] = useState(false);

  // Test mode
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

  // Modals
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  // Load the profile from localStorage after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only storage read
    setProfile(loadUserProfile());
    setIsClientLoaded(true);
  }, []);

  const handleUpdateProfile = useCallback((updated: UserProfile) => {
    setProfile(updated);
    saveUserProfile(updated);
  }, []);

  const handleResetTest = useCallback(() => {
    setActiveView('test');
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

  const openProfile = useCallback(() => {
    setActiveView('profile');
    setIsTyping(false);
    setActiveResult(null);
  }, []);

  const resetWith = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    handleResetTest();
  };

  const viewKey = activeView === 'profile' ? 'profile' : activeResult ? `result-${activeResult.id}` : 'test';

  return (
    <main className="relative z-10 min-h-screen flex flex-col items-center" data-ready={isClientLoaded}>
      <Header>
        <NavButton label="Personal bests" onClick={() => setIsLeaderboardOpen(true)}>
          <Trophy className="w-[18px] h-[18px]" />
        </NavButton>
        <NavButton label="Statistics" onClick={() => setIsStatsOpen(true)}>
          <BarChart3 className="w-[18px] h-[18px]" />
        </NavButton>
        <NavButton label="Profile" active={activeView === 'profile'} onClick={openProfile}>
          <User className="w-[18px] h-[18px]" />
        </NavButton>
      </Header>

      <div className="w-full max-w-6xl flex flex-col items-center justify-center flex-1 px-5 sm:px-8 py-10 min-h-[70vh]">
        <div key={viewKey} className="w-full flex flex-col items-center view-enter">
          {activeView === 'profile' ? (
            <ProfileView
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onBackToTest={() => setActiveView('test')}
            />
          ) : activeResult ? (
            <ResultScreen result={activeResult} onNextTest={handleResetTest} onRepeatTest={handleResetTest} />
          ) : (
            <div className="w-full flex flex-col items-center gap-12">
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
      </div>

      {activeView === 'test' && !activeResult && (
        <div className="chrome chrome-down w-full flex justify-center">
          <SEOContent />
        </div>
      )}

      <div className="chrome chrome-down w-full flex justify-center">
        <Footer shortcuts />
      </div>

      <StatsModal isOpen={isStatsOpen} onClose={() => setIsStatsOpen(false)} />
      <LeaderboardModal isOpen={isLeaderboardOpen} onClose={() => setIsLeaderboardOpen(false)} />
    </main>
  );
}
