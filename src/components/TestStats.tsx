'use client';

import React, { useState } from 'react';
import { loadTestResults } from '@/lib/storage/localStorage';
import { Figures } from './course/Figures';

const average = (list: number[]) => Math.round(list.reduce((a, b) => a + b, 0) / list.length);

/** How the last tests went. Only drawn in the browser, and only once there are some. */
export const TestStats: React.FC = () => {
  const [results] = useState(loadTestResults);
  if (!results.length) return null;
  const last = results.slice(0, 10);
  return (
    <section aria-label="Your tests" className="chrome wrap mb-4">
      <div className="card px-6 py-6 sm:px-10">
        <Figures
          spread
          items={[
            [String(results[0].wpm), 'last test'],
            [String(average(last.map((r) => r.wpm))), last.length > 1 ? `average of the last ${last.length}` : 'average'],
            [String(Math.max(...results.map((r) => r.wpm))), 'best words a minute'],
            [`${average(last.map((r) => r.accuracy))}%`, 'accuracy'],
          ]}
        />
      </div>
    </section>
  );
};
