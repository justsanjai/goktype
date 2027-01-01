'use client';

import React from 'react';
import { practiceLesson, type PracticeId } from '@/lib/course/practice';
import { practiceChars, practicePace, progressNow, slowPairs, useProgress, weakKeys } from '@/lib/course/progress';
import { Rounds } from './Rounds';

/** Build the next round from progress as it is now. */
function nextRound(id: PracticeId) {
  const p = progressNow();
  const known = practiceChars(p);
  const weak = weakKeys(p, Infinity).filter((c) => known.includes(c)).slice(0, 5);
  return practiceLesson(id, { round: p.rounds[id] ?? 0, pace: practicePace(p), goal: p.goal, weak, pairs: slowPairs(p, 8), known });
}

export const PracticePlayer: React.FC<{ id: PracticeId }> = ({ id }) => (useProgress() ? <Rounds make={() => nextRound(id)} /> : null);
