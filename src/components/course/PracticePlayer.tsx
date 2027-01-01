'use client';

import React, { useState } from 'react';
import { practiceLesson, type PracticeId } from '@/lib/course/practice';
import { practiceChars, practicePace, progressNow, useProgress, weakKeys } from '@/lib/course/progress';
import { LessonPlayer, useOnLeave } from './LessonPlayer';

/** Build the next round from progress as it is now. */
function nextRound(id: PracticeId) {
  const p = progressNow();
  const known = practiceChars(p);
  const weak = weakKeys(p, Infinity).filter((c) => known.includes(c)).slice(0, 5);
  return practiceLesson(id, { round: p.rounds[id] ?? 0, pace: practicePace(p), weak, known });
}

// The lesson is fixed when a round starts: finishing it changes the progress it was built from.
const Rounds: React.FC<{ id: PracticeId }> = ({ id }) => {
  const [round, setRound] = useState(() => ({ n: 0, lesson: nextRound(id) }));
  const advance = () => setRound((r) => ({ n: r.n + 1, lesson: nextRound(id) }));
  useOnLeave(advance);
  return <LessonPlayer key={round.n} lesson={round.lesson} onRepeat={advance} />;
};

export const PracticePlayer: React.FC<{ id: PracticeId }> = ({ id }) => (useProgress() ? <Rounds id={id} /> : null);
