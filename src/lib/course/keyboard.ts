import type { FingerName } from '../../types';

/** One physical key. Positions and widths are in key units (1 = one letter key). */
export interface Key {
  code: string;
  base: string;
  shift?: string;
  finger: FingerName;
  x: number;
  row: number;
  w: number;
}

export interface Stroke {
  key: Key;
  /** The Shift key to hold: always on the opposite hand to the key being pressed. */
  shift: Key | null;
}

type Spec = [code: string, base: string, shift: string, finger: FingerName, w?: number];

const LP = 'left-pinky';
const LR = 'left-ring';
const LM = 'left-middle';
const LI = 'left-index';
const LT = 'left-thumb';
const RT = 'right-thumb';
const RI = 'right-index';
const RM = 'right-middle';
const RR = 'right-ring';
const RP = 'right-pinky';

const ROWS: Spec[][] = [
  [
    ['Backquote', '`', '~', LP],
    ['Digit1', '1', '!', LP],
    ['Digit2', '2', '@', LR],
    ['Digit3', '3', '#', LM],
    ['Digit4', '4', '$', LI],
    ['Digit5', '5', '%', LI],
    ['Digit6', '6', '^', RI],
    ['Digit7', '7', '&', RI],
    ['Digit8', '8', '*', RM],
    ['Digit9', '9', '(', RR],
    ['Digit0', '0', ')', RP],
    ['Minus', '-', '_', RP],
    ['Equal', '=', '+', RP],
    ['Backspace', 'delete', '', RP, 2],
  ],
  [
    ['Tab', 'tab', '', LP, 1.5],
    ['KeyQ', 'q', 'Q', LP],
    ['KeyW', 'w', 'W', LR],
    ['KeyE', 'e', 'E', LM],
    ['KeyR', 'r', 'R', LI],
    ['KeyT', 't', 'T', LI],
    ['KeyY', 'y', 'Y', RI],
    ['KeyU', 'u', 'U', RI],
    ['KeyI', 'i', 'I', RM],
    ['KeyO', 'o', 'O', RR],
    ['KeyP', 'p', 'P', RP],
    ['BracketLeft', '[', '{', RP],
    ['BracketRight', ']', '}', RP],
    ['Backslash', '\\', '|', RP, 1.5],
  ],
  [
    ['CapsLock', 'caps', '', LP, 1.75],
    ['KeyA', 'a', 'A', LP],
    ['KeyS', 's', 'S', LR],
    ['KeyD', 'd', 'D', LM],
    ['KeyF', 'f', 'F', LI],
    ['KeyG', 'g', 'G', LI],
    ['KeyH', 'h', 'H', RI],
    ['KeyJ', 'j', 'J', RI],
    ['KeyK', 'k', 'K', RM],
    ['KeyL', 'l', 'L', RR],
    ['Semicolon', ';', ':', RP],
    ['Quote', "'", '"', RP],
    ['Enter', 'enter', '', RP, 2.25],
  ],
  [
    ['ShiftLeft', 'shift', '', LP, 2.25],
    ['KeyZ', 'z', 'Z', LP],
    ['KeyX', 'x', 'X', LR],
    ['KeyC', 'c', 'C', LM],
    ['KeyV', 'v', 'V', LI],
    ['KeyB', 'b', 'B', LI],
    ['KeyN', 'n', 'N', RI],
    ['KeyM', 'm', 'M', RI],
    ['Comma', ',', '<', RM],
    ['Period', '.', '>', RR],
    ['Slash', '/', '?', RP],
    ['ShiftRight', 'shift', '', RP, 2.75],
  ],
  [
    ['ControlLeft', 'ctrl', '', LP, 1.25],
    ['MetaLeft', '', '', LP, 1.25],
    ['AltLeft', 'alt', '', LT, 1.25],
    ['Space', ' ', '', RT, 6.25],
    ['AltRight', 'alt', '', RT, 1.25],
    ['MetaRight', '', '', RP, 1.25],
    ['ContextMenu', '', '', RP, 1.25],
    ['ControlRight', 'ctrl', '', RP, 1.25],
  ],
];

export const KEYS: Key[] = ROWS.flatMap((specs, row) => {
  let x = 0;
  return specs.map(([code, base, shift, finger, w = 1]) => {
    const key: Key = { code, base, shift: shift || undefined, finger, x, row, w };
    x += w;
    return key;
  });
});

export const KEY_BY_CODE = new Map(KEYS.map((k) => [k.code, k]));

const STROKES = new Map<string, Stroke>();
const LEFT_SHIFT = KEY_BY_CODE.get('ShiftLeft')!;
const RIGHT_SHIFT = KEY_BY_CODE.get('ShiftRight')!;
for (const key of KEYS) {
  if (key.base.length === 1) STROKES.set(key.base, { key, shift: null });
  if (key.shift) {
    STROKES.set(key.shift, { key, shift: key.finger.startsWith('left') ? RIGHT_SHIFT : LEFT_SHIFT });
  }
}
STROKES.set('\n', { key: KEY_BY_CODE.get('Enter')!, shift: null });

/** How to type a character on a US QWERTY keyboard. */
export const strokeFor = (char: string): Stroke | null => STROKES.get(char) ?? null;

/** "left-pinky" becomes "left little finger", and "right-thumb" becomes "right thumb". */
export const fingerLabel = (finger: FingerName): string => {
  const [hand, name] = finger.split('-');
  return name === 'thumb' ? `${hand} thumb` : `${hand} ${name === 'pinky' ? 'little' : name} finger`;
};

const HOME_ROW: Partial<Record<FingerName, string>> = {
  'left-pinky': 'KeyA', 'left-ring': 'KeyS', 'left-middle': 'KeyD', 'left-index': 'KeyF',
  'right-index': 'KeyJ', 'right-middle': 'KeyK', 'right-ring': 'KeyL', 'right-pinky': 'Semicolon',
};

/** Every key one finger takes. */
export const fingerOf = (finger: FingerName): ReadonlySet<string> => new Set(KEYS.filter((k) => k.finger === finger).map((k) => k.code));

/** How the finger gets to a key from where it rests, in a sentence. */
export function reachOf(key: Key): string {
  const home = KEY_BY_CODE.get(HOME_ROW[key.finger] ?? '');
  if (!home) return 'It rests on this key.';
  if (home === key) return 'This is where it rests.';
  const from = home.base === ';' ? 'the semicolon' : home.base.toUpperCase();
  const rows = home.row - key.row;
  if (rows === 0) {
    const outwards = key.finger.startsWith('left') ? key.x < home.x : key.x > home.x;
    return `Reach sideways from ${from}, ${outwards ? 'away from' : 'towards'} the middle.`;
  }
  return `Reach ${Math.abs(rows) === 2 ? 'two rows' : 'one row'} ${rows > 0 ? 'up' : 'down'} from ${from}, then come back.`;
}

export const charName = (char: string): string =>
  char === ' ' ? 'Space' : char === '\n' ? 'Enter' : char;

export const isLetter = (char: string): boolean => /^[a-z]$/i.test(char);
