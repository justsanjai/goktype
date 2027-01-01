import React from 'react';
import { KEYS, type Key } from '@/lib/course/keyboard';

const U = 60;
const ROW = U;

type Extra = [code: string, label: string, x: number, y: number];

/** The function row, and the keys to the right of the letters. Only shortcuts use them. */
const EXTRA: Extra[] = [
  ['Escape', 'esc', 0, 0],
  ...Array.from({ length: 12 }, (_, i): Extra => [`F${i + 1}`, `F${i + 1}`, 2 + i + Math.floor(i / 4) * 0.5, 0]),
  ['Insert', 'ins', 15.4, 1.25],
  ['Home', 'home', 16.4, 1.25],
  ['PageUp', 'pg up', 17.4, 1.25],
  ['Delete', 'del', 15.4, 2.25],
  ['End', 'end', 16.4, 2.25],
  ['PageDown', 'pg dn', 17.4, 2.25],
  ['ArrowUp', '↑', 16.4, 4.25],
  ['ArrowLeft', '←', 15.4, 5.25],
  ['ArrowDown', '↓', 16.4, 5.25],
  ['ArrowRight', '→', 17.4, 5.25],
];

const NAMES: Record<string, string> = { Backspace: 'backspace', MetaLeft: 'win', MetaRight: 'win', Space: '', ContextMenu: '' };
const MAC_NAMES: Record<string, string> = { Backspace: 'delete', MetaLeft: 'cmd', MetaRight: 'cmd', AltLeft: 'option', AltRight: 'option' };

const Cap: React.FC<{ x: number; y: number; w: number; lit: boolean; label: string }> = ({ x, y, w, lit, label }) => (
  <g>
    <rect x={x * U + 3} y={y * ROW + 3} width={w * U - 6} height={U - 6} rx={11} className="board-key" data-lit={lit || undefined} />
    {label && (
      <text x={(x + w / 2) * U} y={(y + 0.5) * ROW} className={`board-label ${label.length > 1 ? 'board-label-small' : ''}`} data-lit={lit || undefined}>
        {label}
      </text>
    )}
  </g>
);

interface BoardProps {
  /** Codes of the keys to light up. */
  lit: ReadonlySet<string>;
  /** Adds the function row, arrows, Home and End. */
  full?: boolean;
  mac?: boolean;
  className?: string;
}

/** A still picture of the keyboard with some keys lit. */
export const Board: React.FC<BoardProps> = ({ lit, full, mac, className = '' }) => {
  const top = full ? 1.25 : 0;
  const label = (k: Key) => (k.base.length === 1 && k.base !== ' ' ? k.base : ((mac && MAC_NAMES[k.code]) || (NAMES[k.code] ?? k.base)));
  return (
    <svg viewBox={`0 0 ${(full ? 18.4 : 15) * U} ${(5 + top) * ROW}`} className={`block w-full ${className}`} aria-hidden="true">
      {KEYS.map((k) => (
        <Cap key={k.code} x={k.x} y={k.row + top} w={k.w} lit={lit.has(k.code)} label={label(k)} />
      ))}
      {full && EXTRA.map(([code, name, x, y]) => <Cap key={code} x={x} y={y} w={1} lit={lit.has(code)} label={name} />)}
    </svg>
  );
};
