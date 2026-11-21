'use client';

import React, { useState } from 'react';
import { BarChart3, Download, Trash2 } from 'lucide-react';
import { TestResult } from '@/types';
import { clearHistory, loadTestResults } from '@/lib/storage/localStorage';
import { Modal } from './ui/Modal';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const formatTime = (secs: number) => {
  const s = Math.round(secs);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
};

const Trend: React.FC<{ results: TestResult[] }> = ({ results }) => {
  const pts = results.slice(0, 30).reverse();
  if (pts.length < 2) return null;
  const W = 600;
  const H = 80;
  const max = Math.max(...pts.map((p) => p.wpm), 10);
  const min = Math.min(...pts.map((p) => p.wpm));
  const span = Math.max(1, max - min);
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * W, H - 8 - ((p.wpm - min) / span) * (H - 16)]);
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'} ${x},${y}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20" preserveAspectRatio="none">
      <defs>
        <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--main-color)', stopOpacity: 0.25 }} />
          <stop offset="1" style={{ stopColor: 'var(--main-color)', stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <path d={`${d} L ${W},${H} L 0,${H} Z`} fill="url(#trend-fill)" className="area-in" />
      <path
        d={d}
        fill="none"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="draw-path"
        style={{ stroke: 'var(--main-color)', ['--len' as string]: 1400 }}
      />
    </svg>
  );
};

export const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose }) => {
  const [results, setResults] = useState<TestResult[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  // Refresh from storage each time the dialog opens.
  const [wasOpen, setWasOpen] = useState(false);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setResults(loadTestResults());
      setConfirmClear(false);
    }
  }

  const total = results.length;
  const totalTime = results.reduce((a, r) => a + (r.duration || 0), 0);
  const best = total ? Math.max(...results.map((r) => r.wpm)) : 0;
  const avg = total ? Math.round(results.reduce((a, r) => a + r.wpm, 0) / total) : 0;
  const avgAcc = total ? Math.round(results.reduce((a, r) => a + r.accuracy, 0) / total) : 0;
  const last10 = results.slice(0, 10);
  const avg10 = last10.length ? Math.round(last10.reduce((a, r) => a + r.wpm, 0) / last10.length) : 0;

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearHistory();
    setResults([]);
    setConfirmClear(false);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(results, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `goktype_stats_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    { label: 'best', value: best, accent: true },
    { label: 'average', value: avg },
    { label: 'last 10', value: avg10 },
    { label: 'accuracy', value: `${avgAcc}%` },
    { label: 'tests', value: total },
    { label: 'time typing', value: formatTime(totalTime) },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title="Statistics"
      subtitle="Everything stays in your browser"
      icon={<BarChart3 className="w-5 h-5" />}
      footer={
        <>
          <button
            onClick={handleClear}
            disabled={!total}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 disabled:opacity-40 ${
              confirmClear
                ? 'bg-[var(--error-color)] text-[var(--bg-color)]'
                : 'text-[var(--sub-color)] hover:text-[var(--error-color)]'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {confirmClear ? 'Click again to erase everything' : 'Clear history'}
          </button>
          <button
            onClick={handleExport}
            disabled={!total}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--line)] px-3.5 py-2 text-xs font-medium text-[var(--text-color)] transition-all duration-200 hover:border-[var(--line-strong)] disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {cards.map((c, i) => (
          <div
            key={c.label}
            className="rise rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--sub-color)]">{c.label}</div>
            <div
              className={`mt-1.5 font-display text-3xl font-bold tabular-nums tracking-tight ${
                c.accent ? 'text-[var(--main-color)]' : 'text-[var(--text-color)]'
              }`}
            >
              {c.value}
            </div>
          </div>
        ))}
      </div>

      {total > 1 && (
        <div className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
          <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--sub-color)]">
            wpm trend · last {Math.min(30, total)}
          </div>
          <Trend results={results} />
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--line)]">
        {total === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--sub-color)]">
            No tests yet. Finish a run and your numbers will show up here.
          </div>
        ) : (
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="sticky top-0 bg-[var(--surface-strong)] text-[var(--sub-color)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">wpm</th>
                  <th className="px-4 py-2.5 font-medium">raw</th>
                  <th className="px-4 py-2.5 font-medium">acc</th>
                  <th className="px-4 py-2.5 font-medium">mode</th>
                  <th className="px-4 py-2.5 font-medium text-right">date</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.id} className="border-t border-[var(--line)] transition-colors hover:bg-[var(--surface)]">
                    <td className="px-4 py-2.5 font-semibold text-[var(--main-color)] tabular-nums">
                      {r.wpm}
                      {r.isPb && <span className="ml-1.5 text-[9px] text-[var(--sub-color)]">pb</span>}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--sub-color)] tabular-nums">{r.rawWpm}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.accuracy}%</td>
                    <td className="px-4 py-2.5 text-[var(--sub-color)]">
                      {r.mode} {r.modeConfig}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[var(--sub-color)]">
                      {new Date(r.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
};
