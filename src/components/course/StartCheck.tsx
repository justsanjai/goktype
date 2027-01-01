'use client';

import React, { useState } from 'react';
import { placement, placementLesson, verdict } from '@/lib/course/placement';
import { openStage, useProgress } from '@/lib/course/progress';
import { LessonPlayer, useOnLeave } from './LessonPlayer';

/** Four short texts that find the first stage worth taking, and open it. */
export const StartCheck: React.FC = () => {
  const [n, setN] = useState(0);
  const again = () => setN((x) => x + 1);
  useOnLeave(again);
  if (!useProgress()) return null;
  return (
    <LessonPlayer
      key={n}
      lesson={placementLesson}
      onRepeat={again}
      judge={(runs) => {
        const stageId = placement(runs);
        openStage(stageId);
        return verdict(stageId);
      }}
    />
  );
};
