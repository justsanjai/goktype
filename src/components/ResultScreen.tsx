'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, ArrowRight, Copy, Check, Trophy } from 'lucide-react';
import { TestResult } from '@/types';

interface ResultScreenProps {
  result: TestResult;
  onNextTest: () => void;
  onRepeatTest: () => void;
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

const Stat: React.FC<{
  label: string;
  value: number;
  suffix?: string;
  hero?: boolean;
  delay: number;
}> = ({ label, value, suffix = '', hero = false, delay }) => {
  const v = useCountUp(value, hero ? 1100 : 900, delay);
  return (
    <div className="rise flex flex-col" style={{ animationDelay: `${delay}ms` }}>
      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--sub-color)] mb-2">{label}</span>
      <span
        className={`font-display font-bold tabular-nums leading-none tracking-[-0.04em] ${
          hero ? 'text-7xl sm:text-8xl text-[var(--main-color)]' : 'text-4xl sm:text-5xl text-[var(--text-color)]'
        }`}
      >
        {v}
        <span className={hero ? 'text-3xl sm:text-4xl ml-1 opacity-60' : 'text-2xl ml-0.5 opacity-50'}>{suffix}</span>
      </span>
    </div>
  );
};

const Chart: React.FC<{ result: TestResult }> = ({ result }) => {
  const timeline = useMemo(() => result.timeline || [], [result.timeline]);
  const [hover, setHover] = useState<number | null>(null);
  const wpmRef = useRef<SVGPathElement>(null);
  const rawRef = useRef<SVGPathElement>(null);

  const W = 720;
  const H = 200;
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
      <div className="flex items-center gap-5 font-mono text-[11px] text-[var(--sub-color)] mb-3">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-[3px] rounded-full bg-[var(--main-color)]" /> wpm
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-[3px] rounded-full bg-[var(--sub-color)]" /> raw
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--error-color)]" /> errors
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
            <stop offset="0" style={{ stopColor: 'var(--main-color)', stopOpacity: 0.28 }} />
            <stop offset="1" style={{ stopColor: 'var(--main-color)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padY + f * (H - padY * 2);
          return (
            <g key={f}>
              <line x1={padX} x2={W - padX} y1={y} y2={y} style={{ stroke: 'var(--line)' }} strokeDasharray={f === 1 ? undefined : '3 6'} />
              <text x={padX - 10} y={y + 3} textAnchor="end" className="font-mono" style={{ fill: 'var(--sub-color)', fontSize: 10 }}>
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
          strokeWidth="3"
          strokeLinecap="round"
          className="draw-path"
          style={{ stroke: 'var(--main-color)', filter: 'drop-shadow(0 4px 10px var(--glow))' }}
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
          className="pointer-events-none absolute top-8 -translate-x-1/2 rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] px-3 py-2 font-mono text-[11px] shadow-xl transition-[left] duration-100"
          style={{ left: `${(toX(hover) / W) * 100}%` }}
        >
          <div className="text-[var(--sub-color)] mb-1">second {hp.second}</div>
          <div className="flex gap-3 tabular-nums">
            <span className="text-[var(--main-color)] font-semibold">{hp.wpm} wpm</span>
            <span className="text-[var(--text-color)]/70">{hp.raw} raw</span>
            {hp.errors > 0 && <span className="text-[var(--error-color)]">{hp.errors} err</span>}
          </div>
        </div>
      )}
    </div>
  );
};

export const ResultScreen: React.FC<ResultScreenProps> = ({ result, onNextTest, onRepeatTest }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!result.isPb) return;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--main-color').trim() || '#ffb020';
    const colors = [accent, '#ffffff'];
    const end = Date.now() + 1600;
    let raf = 0;
    const frame = () => {
      confetti({ particleCount: 3, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors, disableForReducedMotion: true });
      confetti({ particleCount: 3, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors, disableForReducedMotion: true });
      if (Date.now() < end) raf = requestAnimationFrame(frame);
    };
    frame();
    return () => cancelAnimationFrame(raf);
  }, [result.isPb]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        onNextTest();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNextTest]);

  const handleCopy = async () => {
    const text = `goktype · ${result.mode} ${result.modeConfig}\n${result.wpm} wpm · ${result.accuracy}% acc · ${result.rawWpm} raw\nhttps://typing.gokgok.in`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  const c = result.characters;
  const timeline = result.timeline || [];

  return (
    <div className="view-enter w-full max-w-4xl flex flex-col select-none py-6">
      {result.isPb && (
        <div className="rise self-start mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--main-color)]/30 bg-[var(--main-soft)] px-3.5 py-1.5 text-xs font-semibold">
          <Trophy className="w-3.5 h-3.5 text-[var(--main-color)]" />
          <span className="shimmer-text">new personal best</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-10 md:gap-14 items-start">
        <div className="flex md:flex-col gap-10 md:gap-8">
          <Stat label="wpm" value={result.wpm} hero delay={60} />
          <Stat label="accuracy" value={result.accuracy} suffix="%" hero delay={140} />
        </div>

        <div className="rise min-w-0 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6" style={{ animationDelay: '200ms' }}>
          {timeline.length > 1 ? (
            <Chart result={result} />
          ) : (
            <div className="h-40 grid place-items-center text-sm text-[var(--sub-color)]">Test was too short to chart.</div>
          )}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-6">
        <Stat label="raw" value={result.rawWpm} delay={260} />
        <Stat label="consistency" value={result.consistency} suffix="%" delay={320} />
        <div className="rise flex flex-col" style={{ animationDelay: '380ms' }}>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--sub-color)] mb-2">characters</span>
          <span className="font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight" title="correct / incorrect / extra / missed">
            <span className="text-[var(--text-color)]">{c.correct}</span>
            <span className="text-[var(--sub-color)]">/</span>
            <span className="text-[var(--error-color)]">{c.incorrect}</span>
            <span className="text-[var(--sub-color)]">/</span>
            <span className="text-[var(--error-extra-color)]">{c.extra}</span>
            <span className="text-[var(--sub-color)]">/</span>
            <span className="text-[var(--sub-color)]">{c.missed}</span>
          </span>
        </div>
        <div className="rise flex flex-col" style={{ animationDelay: '440ms' }}>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--sub-color)] mb-2">test</span>
          <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-color)]">
            {result.mode} <span className="text-[var(--main-color)]">{result.modeConfig}</span>
          </span>
          <span className="font-mono text-[11px] text-[var(--sub-color)] mt-1">
            {result.duration}s{result.punctuation ? ' · punctuation' : ''}
            {result.numbers ? ' · numbers' : ''}
          </span>
        </div>
      </div>

      <div className="rise mt-12 flex flex-wrap items-center justify-center gap-2.5" style={{ animationDelay: '520ms' }}>
        <button
          onClick={onNextTest}
          className="group flex items-center gap-2 rounded-2xl bg-[var(--main-color)] px-6 py-3 text-sm font-semibold text-[var(--bg-color)] shadow-[0_10px_30px_-10px_var(--main-color)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-12px_var(--main-color)] active:translate-y-0 active:scale-[0.97]"
        >
          Next test
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
        <button
          onClick={onRepeatTest}
          className="group flex items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 py-3 text-sm font-medium text-[var(--text-color)] transition-all duration-200 hover:border-[var(--line-strong)] active:scale-[0.97]"
        >
          <RotateCcw className="w-4 h-4 transition-transform duration-500 group-hover:-rotate-180" />
          Restart
        </button>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 py-3 text-sm font-medium text-[var(--text-color)] transition-all duration-200 hover:border-[var(--line-strong)] active:scale-[0.97]"
        >
          <span className="relative w-4 h-4">
            <Copy className={`absolute inset-0 w-4 h-4 transition-all duration-200 ${copied ? 'opacity-0 scale-50' : 'opacity-100'}`} />
            <Check className={`absolute inset-0 w-4 h-4 text-[var(--main-color)] transition-all duration-200 ${copied ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`} />
          </span>
          {copied ? 'Copied' : 'Share'}
        </button>
      </div>

      <p className="rise mt-5 text-center font-mono text-[11px] text-[var(--sub-color)]" style={{ animationDelay: '600ms' }}>
        <span className="kbd">tab</span> or <span className="kbd">enter</span> next test
      </p>
    </div>
  );
};
