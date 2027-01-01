'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { KEYS, KEY_BY_CODE, isLetter, strokeFor, type Key } from '@/lib/course/keyboard';
import type { Hands } from '@/lib/hands/scene';
import { useSettings } from '@/lib/storage/useSettings';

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
  /** Hands that hide the keys under them, for showing rather than teaching. */
  solid?: boolean;
  /** Codes of keys to tint, as a group that belongs together. */
  soft?: ReadonlySet<string>;
  /** Makes the keys clickable. */
  onPick?: (char: string) => void;
  /** Largest height to take, as a CSS length. */
  maxHeight?: string;
  className?: string;
}

/** The key to press, plus Shift when it has to be held. */
const keysFor = (target: string | null): Key[] => {
  const stroke = target ? strokeFor(target) : null;
  return stroke ? [stroke.key, ...(stroke.shift ? [stroke.shift] : [])] : [];
};

const U = 60;
const GAP = 0.05;
/** Empty space around the keys, in key units. */
const EDGE = 1 / 3;
const HANDS_BOTTOM = 8.1;
const KEYS_BOTTOM = 5 + EDGE;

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

/** The two hands, drawn in 3D on a clear canvas that lines up with the keys underneath. */
const HandsLayer: React.FC<{ target: string | null; lastPress?: KeyPress | null; demo: boolean; solid: boolean }> = ({
  target,
  lastPress,
  demo,
  solid,
}) => {
  const { theme, skinTone } = useSettings();
  const hostRef = useRef<HTMLDivElement>(null);
  const [hands, setHands] = useState<Hands | null>(null);

  useEffect(() => {
    const host = hostRef.current!;
    let stop = () => {};
    let retry: ReturnType<typeof setTimeout> | undefined;
    let triesLeft = 3;

    const start = () => {
      // A new canvas each time. Next.js keeps left pages in memory and shows them again, and a canvas
      // whose graphics context was released can never draw again: the browser shows a broken picture.
      const canvas = document.createElement('canvas');
      canvas.className = 'hands absolute inset-0 h-full w-full';
      host.append(canvas);
      let made: Hands | undefined;
      let gone = false;
      const sizer = new ResizeObserver(() => made?.resize());
      // The browser can take the context away, for example after a graphics driver reset.
      const onLost = () => {
        stop();
        if (triesLeft-- > 0) retry = setTimeout(start, 800);
      };
      canvas.addEventListener('webglcontextlost', onLost);
      stop = () => {
        gone = true;
        canvas.removeEventListener('webglcontextlost', onLost);
        sizer.disconnect();
        made?.dispose();
        canvas.remove();
      };
      // 3D code is large, so it loads after the page is usable.
      import('@/lib/hands/scene')
        .then(({ createHands }) =>
          gone ? undefined : createHands(canvas, { left: -EDGE, right: 15 + EDGE, top: EDGE, bottom: -HANDS_BOTTOM })
        )
        .then((h) => {
          if (!h) return;
          if (gone) return h.dispose();
          made = h;
          sizer.observe(canvas);
          setHands(h);
        })
        // Without WebGL the highlighted keys and the finger names still teach the lesson.
        .catch((e) => {
          canvas.remove();
          console.warn('Hands could not be drawn', e);
        });
    };

    start();
    return () => {
      clearTimeout(retry);
      stop();
    };
  }, []);

  useEffect(() => {
    hands?.style(getComputedStyle(document.documentElement).getPropertyValue('--main-color').trim(), skinTone, solid);
  }, [hands, theme, skinTone, solid]);

  // Before the next aim, so that a finger pushes its key down before it moves on.
  useEffect(() => {
    if (lastPress?.ok) hands?.press(lastPress.code);
  }, [hands, lastPress]);

  useEffect(() => {
    if (!hands) return;
    const keys = keysFor(target);
    hands.aim(keys);
    if (!demo || !keys.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Teach the movement: reach, press, come home, repeat.
    let step = 0;
    const timer = setInterval(() => {
      step = (step + 1) % 3;
      if (step === 1) hands.press(keys[0].code);
      else hands.aim(step === 2 ? [] : keys, keys);
    }, 520);
    return () => clearInterval(timer);
  }, [hands, target, demo]);

  return <div ref={hostRef} className="absolute inset-0" aria-hidden="true" />;
};

export const KeyboardHands: React.FC<KeyboardHandsProps> = ({
  target,
  known,
  lastPress,
  showKeyboard = true,
  showHands = true,
  demo = false,
  solid = false,
  soft,
  onPick,
  maxHeight,
  className = '',
}) => {
  const held = !!(target && strokeFor(target)?.shift);
  const activeKeys = keysFor(target);
  const activeCodes = new Set(activeKeys.map((k) => k.code));
  const pressed = lastPress ? KEY_BY_CODE.get(lastPress.code) : undefined;

  // Restart the flash on every press without remounting the key.
  const flashRef = useRef<SVGRectElement>(null);
  useLayoutEffect(() => {
    flashRef.current?.getAnimations?.().forEach((a) => {
      a.cancel();
      a.play();
    });
  }, [lastPress]);

  const width = 15 + 2 * EDGE;
  const height = EDGE + (showHands ? HANDS_BOTTOM : KEYS_BOTTOM);
  const svg = {
    viewBox: `${-EDGE * U} ${-EDGE * U} ${width * U} ${height * U}`,
    className: 'kb absolute inset-0 h-full w-full',
    'aria-hidden': true,
  } as const;
  return (
    <div
      className={`relative mx-auto ${className}`}
      style={{ aspectRatio: `${width} / ${height}`, maxWidth: maxHeight && `calc(${maxHeight} * ${width / height})` }}
    >
      {showKeyboard && (
        <svg {...svg}>
          <rect x={-18} y={-18} width={15 * U + 36} height={5 * U + 36} rx={18} className="kb-case" />
          {KEYS.map((k) => (
            <rect key={k.code} {...keyRect(k)} className="kb-key" data-soft={soft?.has(k.code) || undefined} data-active={activeCodes.has(k.code) || undefined} />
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
            <KeyLabel key={k.code} k={k} known={known} held={held} active={false} />
          ))}
        </svg>
      )}
      {showHands && <HandsLayer target={target} lastPress={lastPress} demo={demo} solid={solid} />}
      {/* Above the hands, so the key to press is never hidden by a finger. */}
      {showKeyboard && (
        <svg {...svg}>
          {activeKeys.map((k) => (
            <KeyLabel key={k.code} k={k} known={known} held={held} active />
          ))}
          {/* On top of the hands, so that every key can be reached. */}
          {onPick &&
            KEYS.filter((k) => k.base.length === 1 || k.code === 'Enter').map((k) => (
              <rect key={`pick-${k.code}`} {...keyRect(k)} fill="transparent" className="cursor-pointer" onClick={() => onPick(k.code === 'Enter' ? '\n' : k.base)} />
            ))}
        </svg>
      )}
    </div>
  );
};
