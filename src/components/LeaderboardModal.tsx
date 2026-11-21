'use client';

import React from 'react';
import { Trophy } from 'lucide-react';
import { loadPersonalBests } from '@/lib/storage/localStorage';
import { TestResult } from '@/types';
import { Modal } from './ui/Modal';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GROUPS = [
  {
    title: 'time',
    items: [
      { label: '15', unit: 's', key: 'time_15s_norm_norm' },
      { label: '30', unit: 's', key: 'time_30s_norm_norm' },
      { label: '60', unit: 's', key: 'time_60s_norm_norm' },
      { label: '120', unit: 's', key: 'time_120s_norm_norm' },
    ],
  },
  {
    title: 'words',
    items: [
      { label: '10', unit: 'w', key: 'words_10w_norm_norm' },
      { label: '25', unit: 'w', key: 'words_25w_norm_norm' },
      { label: '50', unit: 'w', key: 'words_50w_norm_norm' },
      { label: '100', unit: 'w', key: 'words_100w_norm_norm' },
    ],
  },
];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ isOpen, onClose }) => {
  const [pbs, setPbs] = React.useState<Record<string, TestResult>>({});

  const [wasOpen, setWasOpen] = React.useState(false);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setPbs(loadPersonalBests());
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Personal bests"
      subtitle="Your fastest runs per mode, kept on this device"
      icon={<Trophy className="w-5 h-5" />}
    >
      <div className="flex flex-col gap-6">
        {GROUPS.map((g, gi) => (
          <div key={g.title}>
            <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--sub-color)]">{g.title}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {g.items.map((item, i) => {
                const pb = pbs[item.key];
                return (
                  <div
                    key={item.key}
                    className={`rise relative overflow-hidden rounded-2xl border p-4 ${
                      pb ? 'border-[var(--main-color)]/25 bg-[var(--main-soft)]' : 'border-[var(--line)] bg-[var(--surface)]'
                    }`}
                    style={{ animationDelay: `${(gi * 4 + i) * 40}ms` }}
                  >
                    <div className="font-mono text-xs text-[var(--sub-color)]">
                      {item.label}
                      {item.unit}
                    </div>
                    <div className="mt-2 font-display text-3xl font-bold tabular-nums tracking-tight">
                      {pb ? (
                        <span className="text-[var(--main-color)]">{pb.wpm}</span>
                      ) : (
                        <span className="text-[var(--sub-color)]/50">—</span>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-[var(--sub-color)]">
                      {pb ? `${pb.accuracy}% acc · ${new Date(pb.timestamp).toLocaleDateString()}` : 'no run yet'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
};
