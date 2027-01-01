'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface SpeedPoint {
  /** When it was, as read out and shown in the tooltip. */
  when: string;
  wpm: number;
  accuracy?: number;
}

const H = 240;
const PAD = { top: 16, right: 52, bottom: 30, left: 40 };

/** Speed over time as one line. `goal` adds a dashed reference line. */
export const SpeedChart: React.FC<{ points: SpeedPoint[]; label: string; goal?: number }> = ({ points, label, goal }) => {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [at, setAt] = useState<number | null>(null);

  // Drawn at the size it is shown, so text and lines keep their weight on every screen.
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, e.contentRect.width)));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const max = Math.ceil(Math.max(20, goal ?? 0, ...points.map((p) => p.wpm)) / 20) * 20;
  const ticks = Array.from({ length: max / 20 + 1 }, (_, i) => i * 20).filter((v) => max <= 100 || v % 40 === 0);
  const inner = width - PAD.left - PAD.right;
  const x = (i: number) => PAD.left + (points.length > 1 ? (i / (points.length - 1)) * inner : inner / 2);
  const y = (v: number) => H - PAD.bottom - (v / max) * (H - PAD.top - PAD.bottom);
  const last = points.length - 1;
  const shown = at === null ? null : points[at];

  return (
    <div ref={box} className="relative">
      <svg
        width={width}
        height={H}
        role="img"
        aria-label={label}
        className="block max-w-full touch-pan-y"
        onPointerMove={(e) => {
          const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
          setAt(Math.max(0, Math.min(last, Math.round(((px - PAD.left) / inner) * last))));
        }}
        onPointerLeave={() => setAt(null)}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text x={PAD.left - 10} y={y(v)} textAnchor="end" dominantBaseline="central" fontSize={13} fill="var(--sub-color)" className="tabular-nums">
              {v}
            </text>
          </g>
        ))}
        {goal && (
          <g>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(goal)} y2={y(goal)} stroke="var(--sub-color)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={width - PAD.right + 6} y={y(goal)} dominantBaseline="central" fontSize={13} fill="var(--sub-color)">
              Goal
            </text>
          </g>
        )}
        {at !== null && <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--line-strong)" />}
        <path
          d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.wpm)}`).join('')}
          fill="none"
          stroke="var(--main-color)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {[...new Set([last, at ?? last])].map((i) => (
          <circle key={i} cx={x(i)} cy={y(points[i].wpm)} r={5} fill="var(--main-color)" stroke="var(--surface)" strokeWidth={2} />
        ))}
        <text x={x(last) + 12} y={y(points[last].wpm) + (goal && Math.abs(y(goal) - y(points[last].wpm)) < 16 ? 16 : 0)} dominantBaseline="central" fontSize={15} fontWeight={600} fill="var(--text-color)">
          {points[last].wpm}
        </text>
        <text x={x(0)} y={H - 6} fontSize={13} fill="var(--sub-color)" textAnchor={points.length > 1 ? 'start' : 'middle'}>
          {points[0].when}
        </text>
        {points.length > 1 && (
          <text x={x(last)} y={H - 6} fontSize={13} fill="var(--sub-color)" textAnchor="end">
            {points[last].when}
          </text>
        )}
      </svg>
      {shown && at !== null && (
        <div
          className="pointer-events-none absolute top-0 whitespace-nowrap rounded-xl bg-[var(--text-color)] px-3 py-2 text-sm text-[var(--bg-color)]"
          style={{ left: Math.min(Math.max(x(at), 80), width - 80), transform: 'translateX(-50%)' }}
        >
          <strong className="font-semibold">{shown.wpm} wpm</strong>
          {shown.accuracy !== undefined && `, ${shown.accuracy}% accurate`}
          <span className="block opacity-70">{shown.when}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {points.map((p, i) => (
            <tr key={i}>
              <th scope="row">{p.when}</th>
              <td>{p.wpm} words a minute</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
