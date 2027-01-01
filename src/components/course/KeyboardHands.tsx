'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import type { FingerName } from '@/types';
import { KEYS, KEY_BY_CODE, isLetter, strokeFor, type Key } from '@/lib/course/keyboard';

/**
 * Keyboard with a pair of hands resting on it. The finger for the next key travels to
 * it, drawn on springs, and the palm drifts along on long reaches like a real hand does.
 *
 * Both hands share one left-hand model. The right hand is the same drawing mirrored
 * about MIRROR, with its targets mirrored to match.
 */

interface Vec {
  x: number;
  y: number;
}

export interface KeyPress {
  code: string;
  ok: boolean;
  /** Increases with every press so that repeats of the same key animate again. */
  n: number;
}

interface KeyboardHandsProps {
  /** Next character to type, or null when there is nothing to show. */
  target: string | null;
  /** Characters to label on the keyboard. */
  known: string;
  lastPress?: KeyPress | null;
  showKeyboard?: boolean;
  showHands?: boolean;
  /** Repeatedly reach from the home key to the target, to teach the movement. */
  demo?: boolean;
  className?: string;
}

const U = 60;
const MIRROR = 13.5;
const VIEW_H = 8.1;
const GAP = 0.05;

// Fingers in order: pinky, ring, middle, index, thumb.
const FINGERS = ['pinky', 'ring', 'middle', 'index', 'thumb'] as const;
const REST: Vec[] = [
  { x: 2.25, y: 2.72 },
  { x: 3.25, y: 2.62 },
  { x: 4.25, y: 2.6 },
  { x: 5.25, y: 2.68 },
  { x: 6.0, y: 4.62 },
];
const KNUCKLE: Vec[] = [
  { x: 1.55, y: 5.25 },
  { x: 2.45, y: 5.2 },
  { x: 3.45, y: 5.25 },
  { x: 4.5, y: 5.3 },
  { x: 5.05, y: 6.85 },
];
const BASE_W = [0.44, 0.46, 0.48, 0.5, 0.52];
const TIP_W = [0.34, 0.37, 0.38, 0.38, 0.4];

interface HandState {
  palm: Vec;
  tips: Vec[];
  /** 0 at rest, 1 while pressing: the fingertip squashes slightly. */
  squash: number[];
}

interface HandPaths {
  palmFill: string;
  palmLine: string;
  fingers: { fill: string; line: string }[];
}

const r = (n: number) => Math.round(n * U * 10) / 10;
const pt = (x: number, y: number) => `${r(x)} ${r(y)}`;

const restState = (): HandState => ({
  palm: { x: 0, y: 0 },
  tips: REST.map((t) => ({ ...t })),
  squash: REST.map(() => 0),
});

function drawHand(state: HandState): HandPaths {
  const { palm } = state;
  const fingers = state.tips.map((tip, i) => {
    const kx = KNUCKLE[i].x + palm.x;
    const ky = KNUCKLE[i].y + palm.y;
    const len = Math.hypot(tip.x - kx, tip.y - ky) || 1;
    const dx = (tip.x - kx) / len;
    const dy = (tip.y - ky) / len;
    // Unit normal pointing to the finger's right-hand side.
    const nx = -dy;
    const ny = dx;
    const tw = TIP_W[i] * (1 + 0.1 * state.squash[i]);
    const bw = BASE_W[i];
    // A finger reaching for a near key is curled, so its middle joint sits wider.
    const joint = bw * (0.9 + 0.12 * Math.max(0, 2.6 - len));
    const jx = tip.x - dx * len * 0.42;
    const jy = tip.y - dy * len * 0.42;
    const line =
      `M${pt(kx - bw * nx, ky - bw * ny)}` +
      `Q${pt(jx - joint * nx, jy - joint * ny)} ${pt(tip.x - tw * nx, tip.y - tw * ny)}` +
      `C${pt(tip.x - tw * nx + dx * tw * 1.25, tip.y - tw * ny + dy * tw * 1.25)} ` +
      `${pt(tip.x + tw * nx + dx * tw * 1.25, tip.y + tw * ny + dy * tw * 1.25)} ` +
      `${pt(tip.x + tw * nx, tip.y + tw * ny)}` +
      `Q${pt(jx + joint * nx, jy + joint * ny)} ${pt(kx + bw * nx, ky + bw * ny)}`;
    const edge = (side: 1 | -1): Vec => ({ x: kx + side * bw * nx, y: ky + side * bw * ny });
    return { line, fill: `${line}Z`, outer: edge(-1), inner: edge(1) };
  });

  const p = (x: number, y: number) => pt(x + palm.x, y + palm.y);
  // The wrist stays put while the palm moves, so the arm appears to pivot.
  const w = (x: number, y: number) => pt(x + palm.x * 0.3, y);
  const outer = `C${p(0.98, 5.8)} ${p(0.82, 6.5)} ${p(0.9, 7.1)}S${w(0.95, 8.2)} ${w(0.6, 9.4)}`;
  // The palm outline starts and ends exactly where the finger outlines do.
  const at = (v: Vec) => pt(v.x, v.y);
  const start = at(fingers[0].outer);
  const webTop = at(fingers[3].inner);
  const webEnd = at(fingers[4].outer);
  const heelTop = at(fingers[4].inner);
  const web = `C${p(5.0, 5.8)} ${p(4.74, 6.15)} ${webEnd}`;
  const heel = `C${p(5.42, 7.4)} ${p(5.1, 7.75)} ${p(4.85, 8.05)}S${w(4.2, 8.9)} ${w(3.9, 9.4)}`;
  return {
    palmFill:
      `M${heelTop}${heel}L${w(0.6, 9.4)}` +
      `C${w(0.95, 8.2)} ${p(0.98, 7.7)} ${p(0.9, 7.1)}S${p(0.98, 5.8)} ${start}` +
      // Follow every finger base, so no gap opens between them when one reaches away.
      fingers.slice(0, 4).map((f) => `L${at(f.outer)}L${at(f.inner)}`).join('') +
      `${web}Z`,
    palmLine: `M${start}${outer}M${webTop}${web}M${heelTop}${heel}`,
    fingers,
  };
}

const REST_PATHS = drawHand(restState());

const fingerIndex = (f: FingerName) => FINGERS.indexOf(f.split('-')[1] as (typeof FINGERS)[number]);
const isRight = (f: FingerName) => f.startsWith('right');

/** Where the fingertip lands on a key, in the mirrored space of its own hand. */
function landing(key: Key): Vec {
  let x = key.x + key.w / 2;
  // Wide keys are pressed at the end nearest the hand.
  if (key.code === 'ShiftLeft') x = key.x + key.w - 0.7;
  if (key.code === 'ShiftRight' || key.code === 'Enter') x = key.x + 0.7;
  if (key.code === 'Space') return { ...REST[4], y: 4.5 };
  return { x: isRight(key.finger) ? MIRROR - x : x, y: key.row + 0.64 };
}

interface Goal {
  palm: Vec;
  tips: Vec[];
}

function goals(keys: Key[], right: boolean): Goal {
  const goal: Goal = { palm: { x: 0, y: 0 }, tips: REST.map((t) => ({ ...t })) };
  for (const key of keys) {
    if (isRight(key.finger) !== right) continue;
    const i = fingerIndex(key.finger);
    const to = landing(key);
    if (i !== 4) goal.palm = { x: (to.x - REST[i].x) * 0.3, y: (to.y - REST[i].y) * 0.3 };
    goal.tips = REST.map((t) => ({ x: t.x + goal.palm.x * 0.45, y: t.y + goal.palm.y * 0.45 }));
    goal.tips[i] = to;
  }
  return goal;
}

const STIFFNESS = 480;
const DAMPING = 36;

function useHandAnimation(
  target: string | null,
  lastPress: KeyPress | null | undefined,
  demo: boolean,
  enabled: boolean
) {
  const svgRef = useRef<SVGSVGElement>(null);
  // Kept across effect runs so that a new target bends the movement instead of restarting it.
  const sim = useRef<{ pos: HandState; vel: HandState; goal: Goal; press: number[] }[] | null>(null);
  const kick = useRef<() => void>(() => {});
  const squash = useRef<(side: number, finger: number) => void>(() => {});

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !enabled) return;
    const zero = (): HandState => ({
      palm: { x: 0, y: 0 },
      tips: REST.map(() => ({ x: 0, y: 0 })),
      squash: REST.map(() => 0),
    });
    const hands = (sim.current ??= [false, true].map((right) => ({
      pos: restState(),
      vel: zero(),
      goal: goals([], right),
      press: REST.map(() => 0),
    })));
    const nodes = ['left', 'right'].map((side) => {
      const g = svg.querySelector(`[data-hand="${side}"]`)!;
      const all = (sel: string) => [...g.querySelectorAll<SVGPathElement>(sel)];
      return {
        palmFill: all('[data-part="palm-fill"]')[0],
        palmLine: all('[data-part="palm-line"]')[0],
        fills: all('[data-part="finger-fill"]'),
        lines: all('[data-part="finger-line"]'),
      };
    });
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = 0;

    const spring = (pos: Vec, vel: Vec, goal: Vec, dt: number) => {
      if (still) {
        pos.x = goal.x;
        pos.y = goal.y;
        return 0;
      }
      vel.x += ((goal.x - pos.x) * STIFFNESS - vel.x * DAMPING) * dt;
      vel.y += ((goal.y - pos.y) * STIFFNESS - vel.y * DAMPING) * dt;
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;
      return Math.abs(goal.x - pos.x) + Math.abs(goal.y - pos.y) + (Math.abs(vel.x) + Math.abs(vel.y)) * 0.05;
    };

    const frame = (now: number) => {
      const elapsed = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      let moving = 0;
      // Fixed small steps keep the springs stable on slow frames.
      const steps = Math.max(1, Math.ceil(elapsed / 0.008));
      for (let s = 0; s < steps; s++) {
        moving = 0;
        for (const h of hands) {
          moving += spring(h.pos.palm, h.vel.palm, h.goal.palm, elapsed / steps);
          h.pos.tips.forEach((t, i) => (moving += spring(t, h.vel.tips[i], h.goal.tips[i], elapsed / steps)));
        }
      }
      hands.forEach((h, side) => {
        h.press.forEach((until, i) => {
          const goal = now < until ? 1 : 0;
          h.pos.squash[i] += (goal - h.pos.squash[i]) * 0.45;
          if (goal || h.pos.squash[i] > 0.02) moving += 1;
        });
        const d = drawHand(h.pos);
        const n = nodes[side];
        n.palmFill.setAttribute('d', d.palmFill);
        n.palmLine.setAttribute('d', d.palmLine);
        d.fingers.forEach((f, i) => {
          n.fills[i].setAttribute('d', f.fill);
          n.lines[i].setAttribute('d', f.line);
        });
      });
      if (moving > 0.004) raf = requestAnimationFrame(frame);
      else {
        raf = 0;
        last = 0;
      }
    };
    kick.current = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    squash.current = (side, finger) => {
      hands[side].press[finger] = performance.now() + 70;
      kick.current();
    };
    kick.current();
    return () => {
      cancelAnimationFrame(raf);
      kick.current = () => {};
      squash.current = () => {};
    };
  }, [enabled]);

  useEffect(() => {
    const stroke = target ? strokeFor(target) : null;
    const keys = stroke ? [stroke.key, ...(stroke.shift ? [stroke.shift] : [])] : [];
    const aim = (list: Key[]) => {
      sim.current?.forEach((h, side) => (h.goal = goals(list, side === 1)));
      kick.current();
    };
    aim(keys);
    if (!demo || !keys.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Teach the movement: reach, tap, come home, repeat.
    let out = true;
    const timer = setInterval(() => {
      out = !out;
      aim(out ? keys : []);
    }, 850);
    return () => clearInterval(timer);
  }, [target, demo, enabled]);

  useEffect(() => {
    if (!lastPress?.ok) return;
    const key = KEY_BY_CODE.get(lastPress.code);
    if (key) squash.current(isRight(key.finger) ? 1 : 0, fingerIndex(key.finger));
  }, [lastPress]);

  return svgRef;
}

const keyRect = (k: Key) => ({
  x: (k.x + GAP) * U,
  y: (k.row + GAP) * U,
  width: (k.w - 2 * GAP) * U,
  height: (1 - 2 * GAP) * U,
  rx: 7,
});

function KeyLabel({ k, known, held, active }: { k: Key; known: string; held: boolean; active: boolean }) {
  const cx = (k.x + k.w / 2) * U;
  const cy = (k.row + 0.47) * U;
  if (k.base.length !== 1) {
    // Name keys like Shift and Enter only while they are needed.
    return active ? (
      <text x={cx} y={cy} className="kb-label kb-label-small" data-active>
        {k.base}
      </text>
    ) : null;
  }
  const hasBase = known.includes(k.base);
  const hasShift = !!k.shift && known.includes(k.shift);
  if (k.base === ' ' || (!hasBase && !hasShift)) return null;
  if (isLetter(k.base)) {
    return (
      <text x={cx} y={cy} className="kb-label" data-active={active || undefined}>
        {held && hasShift ? k.shift : k.base}
      </text>
    );
  }
  if (hasBase && hasShift) {
    return (
      <>
        <text x={cx} y={cy - 12} className="kb-label kb-label-half" data-active={active || undefined} opacity={active && !held ? 0.5 : 1}>
          {k.shift}
        </text>
        <text x={cx} y={cy + 13} className="kb-label kb-label-half" data-active={active || undefined} opacity={active && held ? 0.5 : 1}>
          {k.base}
        </text>
      </>
    );
  }
  return (
    <text x={cx} y={cy} className="kb-label" data-active={active || undefined}>
      {hasBase ? k.base : k.shift}
    </text>
  );
}

export const KeyboardHands: React.FC<KeyboardHandsProps> = ({
  target,
  known,
  lastPress,
  showKeyboard = true,
  showHands = true,
  demo = false,
  className = '',
}) => {
  const svgRef = useHandAnimation(target, lastPress, demo, showHands);
  const stroke = target ? strokeFor(target) : null;
  const activeKeys = stroke ? [stroke.key, ...(stroke.shift ? [stroke.shift] : [])] : [];
  const activeCodes = new Set(activeKeys.map((k) => k.code));
  const activeFingers = new Set(activeKeys.map((k) => k.finger));
  const pressed = lastPress ? KEY_BY_CODE.get(lastPress.code) : undefined;

  // Restart the flash on every press without remounting the key.
  const flashRef = useRef<SVGRectElement>(null);
  useLayoutEffect(() => {
    flashRef.current?.getAnimations?.().forEach((a) => {
      a.cancel();
      a.play();
    });
  }, [lastPress]);

  const height = showHands ? VIEW_H * U : 5 * U + 20;
  return (
    <svg
      ref={svgRef}
      viewBox={`-20 -20 ${15 * U + 40} ${height + 20}`}
      className={`kb ${className}`}
      aria-hidden="true"
    >
      {showKeyboard && (
        <g>
          <rect x={-18} y={-18} width={15 * U + 36} height={5 * U + 36} rx={18} className="kb-case" />
          {KEYS.map((k) => (
            <rect key={k.code} {...keyRect(k)} className="kb-key" data-active={activeCodes.has(k.code) || undefined} />
          ))}
          {activeKeys.map((k) => (
            <rect key={`halo-${k.code}`} {...keyRect(k)} className="kb-halo" />
          ))}
          {pressed && <rect ref={flashRef} {...keyRect(pressed)} className="kb-flash" data-ok={lastPress!.ok} />}
          {/* Bumps on F and J */}
          {[5.25, 8.25].map((x) => (
            <rect key={x} x={(x - 0.14) * U} y={2.82 * U} width={0.28 * U} height={3} rx={1.5} className="kb-bump" />
          ))}
          {KEYS.filter((k) => !activeCodes.has(k.code)).map((k) => (
            <KeyLabel key={k.code} k={k} known={known} held={!!stroke?.shift} active={false} />
          ))}
        </g>
      )}
      {showHands &&
        (['left', 'right'] as const).map((side) => (
          <g
            key={side}
            data-hand={side}
            transform={side === 'right' ? `translate(${MIRROR * U} 0) scale(-1 1)` : undefined}
          >
            <g className="hand-fill">
              <path data-part="palm-fill" d={REST_PATHS.palmFill} />
              {REST_PATHS.fingers.map((f, i) => (
                <path
                  key={i}
                  data-part="finger-fill"
                  d={f.fill}
                  data-active={activeFingers.has(`${side}-${FINGERS[i]}` as FingerName) || undefined}
                />
              ))}
            </g>
            <path data-part="palm-line" d={REST_PATHS.palmLine} className="hand-line" />
            {REST_PATHS.fingers.map((f, i) => (
              <path
                key={i}
                data-part="finger-line"
                d={f.line}
                className="hand-line"
                data-active={activeFingers.has(`${side}-${FINGERS[i]}` as FingerName) || undefined}
              />
            ))}
          </g>
        ))}
      {/* Above the hands, so the key to press is never hidden by a finger. */}
      {showKeyboard &&
        activeKeys.map((k) => <KeyLabel key={k.code} k={k} known={known} held={!!stroke?.shift} active />)}
    </svg>
  );
};
