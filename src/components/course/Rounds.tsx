'use client';

import React, { useState } from 'react';
import type { Lesson } from '@/lib/course/curriculum';
import { LessonPlayer, useOnLeave } from './LessonPlayer';

/**
 * A lesson built from saved progress, and built again for each round. It is fixed when a
 * round starts, because finishing a round changes the progress it was built from.
 */
export const Rounds: React.FC<{ make: () => Lesson }> = ({ make }) => {
  const [round, setRound] = useState(() => ({ n: 0, lesson: make() }));
  const advance = () => setRound((r) => ({ n: r.n + 1, lesson: make() }));
  useOnLeave(advance);
  return <LessonPlayer key={round.n} lesson={round.lesson} onRepeat={advance} />;
};
