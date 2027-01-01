'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ALL_CHARS } from '@/lib/course/curriculum';
import { charName, fingerLabel, fingerOf, reachOf, strokeFor } from '@/lib/course/keyboard';
import { useProgress } from '@/lib/course/progress';
import { soundPlayer } from '@/lib/sound/soundPlayer';
import { useSettings } from '@/lib/storage/useSettings';
import { PageTitle, Shell } from '../Shell';
import { KeyboardHands } from './KeyboardHands';

const HABITS: [title: string, text: string][] = [
  ['Hands', 'Rest your fingers on A S D F and J K L ; and curve them, as if you were holding a ball. Find the bumps on F and J without looking.'],
  ['Wrists and arms', 'Keep your wrists straight and off the edge of the desk. Your elbows belong close to your body, at about the height of the keys.'],
  ['Eyes', 'Look at the screen, not at the keys. Going slowly and not looking teaches more than going fast and peeking.'],
];

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Press or click any key, and the hands show which finger takes it and how far it moves. */
export const FingerGuide: React.FC = () => {
  const settings = useSettings();
  const progress = useProgress();
  const [char, setChar] = useState('{');
  const stroke = strokeFor(char)!;
  const stat = progress?.keys[char];
  const total = stat ? stat.hits + stat.misses : 0;

  const pick = (next: string) => {
    if (!strokeFor(next)) return;
    setChar(next);
    soundPlayer.playKey(settings.soundPack, settings.soundVolume, next === ' ', false);
  };
  const pickRef = useRef(pick);
  useEffect(() => {
    pickRef.current = pick;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.repeat || document.querySelector('[role="dialog"]')) return;
      const next = e.key === 'Enter' ? '\n' : e.key;
      if (next.length !== 1) return;
      // Space and Enter still work the links and buttons.
      if (/\s/.test(next) && document.activeElement?.closest('a, button')) return;
      e.preventDefault();
      pickRef.current(next);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Shell>
      <div className="wrap">
        <PageTitle title="Which finger?" lead="Press any key, or click one in the picture, and watch the hand that takes it." />
        <div className="grid gap-4 lg:grid-cols-[20rem_1fr] xl:grid-cols-[24rem_1fr]">
          <section aria-live="polite" className="flex flex-col justify-center gap-6 rounded-[28px] bg-[var(--main-soft)] p-7 sm:p-9">
            <div className="flex items-center gap-3">
              {stroke.shift && <span className="cap !h-20 !w-auto px-5 !text-xl">Shift</span>}
              <span className={`cap !h-20 !text-3xl ${charName(char).length > 1 ? '!w-auto px-5' : '!w-20'}`}>{charName(char)}</span>
            </div>
            <div>
              <h2 className="title-md">{capital(fingerLabel(stroke.key.finger))}</h2>
              <p className="lead mt-2">{reachOf(stroke.key)}</p>
              {stroke.shift && <p className="lead mt-2">Hold Shift with your {fingerLabel(stroke.shift.finger)}.</p>}
            </div>
            <p className="min-h-12 text-[var(--sub-color)]">
              {total >= 5 ? `You get it right ${Math.round((stat!.hits / total) * 100)}% of the time.` : total ? 'You have only typed it a few times so far.' : 'You have not practised it yet.'}
            </p>
          </section>
          <div className="stage card overflow-hidden px-3 pt-5 sm:px-8 sm:pt-8">
            <KeyboardHands
              target={char}
              known={ALL_CHARS}
              soft={fingerOf(stroke.key.finger)}
              demo
              onPick={pick}
              maxHeight="min(62dvh, 36rem)"
              className="w-full"
            />
          </div>
        </div>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {HABITS.map(([title, text]) => (
            <li key={title} className="card p-6">
              <h2 className="title-sm">{title}</h2>
              <p className="mt-1.5 leading-relaxed text-[var(--sub-color)]">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
};
