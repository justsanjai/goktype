'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Check, Share, Trophy } from 'lucide-react';
import { TestResult } from '@/types';
import { Figures } from './course/Figures';

interface ResultScreenProps {
  result: TestResult;
  onNextTest: () => void;
}

/** Eased count-up for headline numbers. */
function useCountUp(target: number, duration = 900, delay = 0) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now() + delay;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - t, 4);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, delay]);
  return value;
}

const Chart: React.FC<{ result: TestResult }> = ({ result }) => {
  const timeline = useMemo(() => result.timeline || [], [result.timeline]);
  const [hover, setHover] = useState<number | null>(null);
  const wpmRef = useRef<SVGPathElement>(null);
  const rawRef = useRef<SVGPathElement>(null);

  const W = 720;
  const H = 270;
  const padX = 36;
  const padY = 20;
  const max = Math.max(20, ...timeline.map((t) => Math.max(t.wpm, t.raw)));
  const niceMax = Math.ceil(max / 20) * 20;

  const toX = (i: number) => padX + (i / Math.max(1, timeline.length - 1)) * (W - padX * 2);
  const toY = (v: number) => H - padY - (v / niceMax) * (H - padY * 2);

  // Smooth curve through points (Catmull-Rom → Bézier).
  const curve = (vals: number[]) => {
    if (vals.length === 0) return '';
    const pts = vals.map((v, i) => [toX(i), toY(v)] as const);
    let d = `M ${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      // Clamp control points so the curve never dips below the axis or above the top.
      const clampY = (y: number) => Math.max(padY, Math.min(H - padY, y));
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = clampY(p1[1] + (p2[1] - p0[1]) / 6);
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = clampY(p2[1] - (p3[1] - p1[1]) / 6);
      d += ` C ${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
    }
    return d;
  };

  const wpmPath = curve(timeline.map((t) => t.wpm));
  const rawPath = curve(timeline.map((t) => t.raw));
  const areaPath = wpmPath ? `${wpmPath} L ${toX(timeline.length - 1)},${H - padY} L ${padX},${H - padY} Z` : '';

  useEffect(() => {
    for (const el of [wpmRef.current, rawRef.current]) {
      if (el) el.style.setProperty('--len', String(Math.ceil(el.getTotalLength())));
    }
  }, [wpmPath, rawPath]);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((x - padX) / (W - padX * 2)) * (timeline.length - 1));
    setHover(Math.max(0, Math.min(timeline.length - 1, i)));
  };

  const hp = hover !== null ? timeline[hover] : null;

  return (
    <div className="relative">
      <div className="flex items-center gap-5 text-sm text-[var(--sub-color)] mb-3">
        <span className="flex items-center gap-1.5">
          <span className="h-[3px] w-3 rounded-full bg-[var(--main-color)]" /> Speed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-[3px] w-3 rounded-full bg-[var(--sub-color)]" /> With mistakes
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--error-color)]" /> Mistakes
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto overflow-visible touch-none"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--main-color)', stopOpacity: 0.12 }} />
            <stop offset="1" style={{ stopColor: 'var(--main-color)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padY + f * (H - padY * 2);
          return (
            <g key={f}>
              <line x1={padX} x2={W - padX} y1={y} y2={y} style={{ stroke: 'var(--line)' }} />
              <text x={padX - 10} y={y + 3} textAnchor="end" style={{ fill: 'var(--sub-color)', fontSize: 12 }}>
                {Math.round(niceMax * (1 - f))}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#area-fill)" className="area-in" />
        <path
          ref={rawRef}
          d={rawPath}
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="draw-path"
          style={{ stroke: 'var(--sub-color)', strokeOpacity: 0.55 }}
        />
        <path
          ref={wpmRef}
          d={wpmPath}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          className="draw-path"
          style={{ stroke: 'var(--main-color)' }}
        />

        {timeline.map((pt, i) =>
          pt.errors > 0 ? (
            <circle
              key={i}
              cx={toX(i)}
              cy={toY(pt.raw)}
              r={Math.min(6, 2.5 + pt.errors * 0.6)}
              className="area-in"
              style={{ fill: 'var(--error-color)', stroke: 'var(--bg-color)', strokeWidth: 2 }}
            />
          ) : null
        )}

        {hp && hover !== null && (
          <g>
            <line x1={toX(hover)} x2={toX(hover)} y1={padY} y2={H - padY} style={{ stroke: 'var(--line-strong)' }} />
            <circle cx={toX(hover)} cy={toY(hp.wpm)} r="5" style={{ fill: 'var(--main-color)', stroke: 'var(--bg-color)', strokeWidth: 2.5 }} />
          </g>
        )}
      </svg>

      {hp && hover !== null && (
        <div
          className="pointer-events-none absolute top-6 -translate-x-1/2 whitespace-nowrap rounded-xl bg-[var(--text-color)] px-3 py-2 text-sm text-[var(--bg-color)]"
          style={{ left: `${(toX(hover) / W) * 100}%` }}
        >
          <strong className="font-semibold">{hp.wpm} wpm</strong>, {hp.raw} with mistakes
          <span className="block opacity-70">
            Second {hp.second}
            {hp.errors > 0 && `, ${hp.errors} wrong`}
          </span>
        </div>
      )}
    </div>
  );
};

export const ResultScreen: React.FC<ResultScreenProps> = ({ result, onNextTest }) => {
  const [copied, setCopied] = useState(false);
  const wpm = useCountUp(result.wpm);

  useEffect(() => {
    if (!result.isPb) return;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--main-color').trim();
    confetti({ particleCount: 110, spread: 80, origin: { y: 0.4 }, colors: ['#ffd21e', accent], disableForReducedMotion: true });
  }, [result.isPb]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const onControl = document.activeElement?.closest('a, button');
      if (e.key === 'Tab' || (e.key === 'Enter' && !onControl)) {
        e.preventDefault();
        onNextTest();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNextTest]);

  const copy = async () => {
    const text = `I typed ${result.wpm} words a minute with ${result.accuracy}% accuracy on Hexis.\nhttps://typing.gokgok.in`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  const c = result.characters;
  const wrong = c.incorrect + c.extra + c.missed;
  return (
    <div className="view-enter grid w-full select-none gap-4 lg:min-h-[64dvh] lg:grid-cols-[1fr_1.6fr]">
      <div className="flex flex-col items-center justify-center rounded-[28px] bg-[var(--main-soft)] p-8 text-center sm:p-10">
        {result.isPb && (
          <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-[var(--done)] px-4 py-2 font-medium">
            <Trophy className="h-[18px] w-[18px]" aria-hidden="true" />
            New personal best
          </p>
        )}
        <p className="figure text-[clamp(5rem,12vw,8rem)]">{wpm}</p>
        <p className="lead mt-2">words a minute</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <button onClick={onNextTest} className="btn-primary btn-lg">
            Next test
          </button>
          <button onClick={copy} className="btn-quiet btn-lg">
            {copied ? <Check className="h-5 w-5" aria-hidden="true" /> : <Share className="h-5 w-5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy result'}
          </button>
        </div>
        <p className="mt-5 text-sm text-[var(--sub-color)]">
          Or press <span className="kbd">Tab</span>
        </p>
      </div>

      <div className="card flex flex-col justify-center gap-9 p-6 sm:p-9">
        <Figures
          spread
          items={[
            [`${result.accuracy}%`, 'accuracy'],
            [String(result.rawWpm), 'with mistakes'],
            [`${result.consistency}%`, 'steadiness'],
            [String(wrong), wrong === 1 ? 'wrong key' : 'wrong keys'],
          ]}
        />
        {result.timeline.length > 1 && <Chart result={result} />}
      </div>
    </div>
  );
};
