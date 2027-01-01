import { strokeFor } from './keyboard.ts';
import { sample, seeded } from './parts.ts';

export interface Shortcut {
  /** What it does, as an instruction. */
  does: string;
  /** Strokes separated by spaces: "Ctrl+Shift+K", or "d d" for one key after another. */
  keys: string;
  /** On a Mac, when it is more than Cmd in place of Ctrl. */
  mac?: string;
}

export interface ShortcutSet {
  id: string;
  title: string;
  text: string;
  /** These use the Ctrl key on a Mac too. */
  ctrlOnMac?: boolean;
  list: Shortcut[];
}

const s = (does: string, keys: string, mac?: string): Shortcut => ({ does, keys, mac });

/**
 * Shortcuts a web page can practise. Ctrl+W, Ctrl+T and Ctrl+N are left out on purpose:
 * the browser acts on them before the page can.
 */
export const SHORTCUT_SETS: ShortcutSet[] = [
  {
    id: 'text',
    title: 'Any text box',
    text: 'Move, select and delete by word and by line. They work almost everywhere.',
    list: [
      s('Jump back one word', 'Ctrl+Left', 'Alt+Left'),
      s('Jump forward one word', 'Ctrl+Right', 'Alt+Right'),
      s('Go to the start of the line', 'Home', 'Cmd+Left'),
      s('Go to the end of the line', 'End', 'Cmd+Right'),
      s('Select the word before', 'Ctrl+Shift+Left', 'Alt+Shift+Left'),
      s('Select to the end of the line', 'Shift+End', 'Cmd+Shift+Right'),
      s('Delete the word before', 'Ctrl+Backspace', 'Alt+Backspace'),
      s('Go to the top of the text', 'Ctrl+Home', 'Cmd+Up'),
      s('Go to the end of the text', 'Ctrl+End', 'Cmd+Down'),
      s('Select everything', 'Ctrl+A'),
      s('Undo', 'Ctrl+Z'),
      s('Redo', 'Ctrl+Y', 'Cmd+Shift+Z'),
    ],
  },
  {
    id: 'vscode-edit',
    title: 'VS Code editing',
    text: 'Move lines, edit in several places at once and rename safely.',
    list: [
      s('Save the file', 'Ctrl+S'),
      s('Comment the line in or out', 'Ctrl+/'),
      s('Move the line up', 'Alt+Up'),
      s('Move the line down', 'Alt+Down'),
      s('Copy the line down', 'Shift+Alt+Down'),
      s('Delete the line', 'Ctrl+Shift+K'),
      s('Add a line below', 'Ctrl+Enter'),
      s('Select the next match as well', 'Ctrl+D'),
      s('Select every match', 'Ctrl+Shift+L'),
      s('Indent the line', 'Ctrl+]'),
      s('Format the file', 'Shift+Alt+F'),
      s('Rename everywhere', 'F2'),
      s('Show quick fixes', 'Ctrl+.'),
    ],
  },
  {
    id: 'vscode-move',
    title: 'VS Code navigation',
    text: 'Open any file, symbol or panel without the mouse.',
    list: [
      s('Open a file by name', 'Ctrl+P'),
      s('Open the command palette', 'Ctrl+Shift+P'),
      s('Find in this file', 'Ctrl+F'),
      s('Search in every file', 'Ctrl+Shift+F'),
      s('Go to a line', 'Ctrl+G', 'Ctrl+G'),
      s('Go to a symbol in this file', 'Ctrl+Shift+O'),
      s('Go to the definition', 'F12'),
      s('Show every use of it', 'Shift+F12'),
      s('Jump to the next problem', 'F8'),
      s('Jump to the matching bracket', 'Ctrl+Shift+\\'),
      s('Show or hide the terminal', 'Ctrl+`', 'Ctrl+`'),
      s('Show or hide the side bar', 'Ctrl+B'),
      s('Split the editor', 'Ctrl+\\'),
    ],
  },
  {
    id: 'terminal',
    title: 'Terminal',
    text: 'Fix a long command without holding an arrow key.',
    ctrlOnMac: true,
    list: [
      s('Stop the running command', 'Ctrl+C'),
      s('Bring back the last command', 'Up'),
      s('Finish the name for me', 'Tab'),
      s('Search earlier commands', 'Ctrl+R'),
      s('Go to the start of the line', 'Ctrl+A'),
      s('Go to the end of the line', 'Ctrl+E'),
      s('Jump back one word', 'Alt+B'),
      s('Jump forward one word', 'Alt+F'),
      s('Delete back to the start', 'Ctrl+U'),
      s('Delete to the end', 'Ctrl+K'),
      s('Paste what you just deleted', 'Ctrl+Y'),
      s('Clear the screen', 'Ctrl+L'),
      s('Close the shell', 'Ctrl+D'),
    ],
  },
  {
    id: 'vim-move',
    title: 'Vim movement',
    text: 'Getting around in normal mode, one key at a time.',
    ctrlOnMac: true,
    list: [
      s('Move down a line', 'j'),
      s('Move up a line', 'k'),
      s('Go to the next word', 'w'),
      s('Go back a word', 'b'),
      s('Go to the end of the word', 'e'),
      s('Go to the start of the line', '0'),
      s('Go to the end of the line', '$'),
      s('Go to the top of the file', 'g g'),
      s('Go to the bottom of the file', 'G'),
      s('Jump to the matching bracket', '%'),
      s('Jump to the next blank line', '}'),
      s('Move to the next comma on the line', 'f ,'),
      s('Move half a page down', 'Ctrl+D'),
      s('Start a search', '/'),
      s('Go to the next match', 'n'),
    ],
  },
  {
    id: 'vim-edit',
    title: 'Vim editing',
    text: 'Change, copy and delete whole words, lines and blocks.',
    ctrlOnMac: true,
    list: [
      s('Type before the cursor', 'i'),
      s('Type on a new line below', 'o'),
      s('Go back to normal mode', 'Esc'),
      s('Delete the line', 'd d'),
      s('Copy the line', 'y y'),
      s('Paste after the cursor', 'p'),
      s('Undo', 'u'),
      s('Redo', 'Ctrl+R'),
      s('Repeat the last change', '.'),
      s('Change the word under the cursor', 'c i w'),
      s('Change what is inside the quotes', 'c i "'),
      s('Delete what is inside the brackets', 'd i ('),
      s('Select whole lines', 'V'),
      s('Save and quit', ': w q Enter'),
      s('Quit without saving', ': q ! Enter'),
    ],
  },
  {
    id: 'tmux',
    title: 'tmux',
    text: 'Several terminals in one window, still running after you leave.',
    ctrlOnMac: true,
    list: [
      s('Open a new window', 'Ctrl+B c'),
      s('Go to the next window', 'Ctrl+B n'),
      s('Go to the window before', 'Ctrl+B p'),
      s('Go to window 2', 'Ctrl+B 2'),
      s('Rename the window', 'Ctrl+B ,'),
      s('Split left and right', 'Ctrl+B %'),
      s('Split top and bottom', 'Ctrl+B "'),
      s('Move to the next pane', 'Ctrl+B o'),
      s('Make the pane fill the window', 'Ctrl+B z'),
      s('Close the pane', 'Ctrl+B x'),
      s('Scroll back', 'Ctrl+B ['),
      s('Choose a session', 'Ctrl+B s'),
      s('Leave, and keep it all running', 'Ctrl+B d'),
    ],
  },
  {
    id: 'devtools',
    title: 'Browser DevTools',
    text: 'Step through code and find your way around the panels in Chrome, Edge or Brave.',
    list: [
      s('Open the command menu', 'Ctrl+Shift+P'),
      s('Open a file', 'Ctrl+P'),
      s('Search in every file', 'Ctrl+Shift+F', 'Cmd+Alt+F'),
      s('Go to the next panel', 'Ctrl+]'),
      s('Go to the panel before', 'Ctrl+['),
      s('Show or hide the drawer', 'Esc'),
      s('Switch to a phone screen', 'Ctrl+Shift+M'),
      s('Clear the console', 'Ctrl+L', 'Cmd+K'),
      s('Hide the selected element', 'h'),
      s('Add or remove a breakpoint', 'Ctrl+B'),
      s('Pause or carry on', 'F8'),
      s('Step over', 'F10'),
      s('Step into', 'Ctrl+;'),
      s('Step out', 'Ctrl+Shift+;'),
    ],
  },
  {
    id: 'github',
    title: 'GitHub',
    text: 'Move around a repository and write comments without the mouse.',
    list: [
      s('Go to the code', 'g c'),
      s('Go to the issues', 'g i'),
      s('Go to the pull requests', 'g p'),
      s('Go to the actions', 'g a'),
      s('Go to your notifications', 'g n'),
      s('Search', '/'),
      s('Find a file by name', 't'),
      s('Jump to a line', 'l'),
      s('Switch branch', 'w'),
      s('See who changed each line', 'b'),
      s('Get a permanent link', 'y'),
      s('Make the text bold', 'Ctrl+B'),
      s('Make the text code', 'Ctrl+E'),
      s('Add a link', 'Ctrl+K'),
      s('Send the comment', 'Ctrl+Enter'),
    ],
  },
];

export const shortcutSet = (id: string): ShortcutSet | undefined => SHORTCUT_SETS.find((x) => x.id === id);

/** The key a set's best result is saved under, next to the lessons. */
export const shortcutKey = (id: string): string => `keys/${id}`;

// ── Strokes ────────────────────────────────────────────────────

const MODS = ['Ctrl', 'Cmd', 'Alt', 'Shift'] as const;
type Mod = (typeof MODS)[number];

export interface KeyStroke {
  mods: Mod[];
  key: string;
}

/** Names used above for keys whose own name is longer. */
const NAMED: Record<string, string> = { Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft', Right: 'ArrowRight', Esc: 'Escape' };

export function strokesOf(shortcut: Shortcut, set: ShortcutSet, mac: boolean): KeyStroke[] {
  const keys = mac ? (shortcut.mac ?? (set.ctrlOnMac ? shortcut.keys : shortcut.keys.replace('Ctrl', 'Cmd'))) : shortcut.keys;
  return keys.split(' ').map((stroke) => {
    const parts = stroke.split('+');
    return { key: parts.at(-1)!, mods: parts.slice(0, -1) as Mod[] };
  });
}

/** The parts of a keydown event that matter here. */
export interface Press {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/** The keys to light up on a picture of the keyboard. */
export function codesOf({ mods, key }: KeyStroke): string[] {
  const held = mods.map((m) => ({ Ctrl: 'ControlLeft', Cmd: 'MetaLeft', Alt: 'AltLeft', Shift: 'ShiftLeft' })[m]);
  if (key.length > 1) return [...held, NAMED[key] ?? key];
  const stroke = strokeFor(mods.length ? key.toLowerCase() : key);
  return [...held, ...(stroke?.shift ? [stroke.shift.code] : []), ...(stroke ? [stroke.key.code] : [])];
}

export function matches({ mods, key }: KeyStroke, e: Press): boolean {
  const held: Record<Mod, boolean> = { Ctrl: e.ctrlKey, Cmd: e.metaKey, Alt: e.altKey, Shift: e.shiftKey };
  // A plain character already says whether Shift was needed: "G" or "$".
  if (!mods.length && key.length === 1) return e.key === key && !e.ctrlKey && !e.metaKey && !e.altKey;
  if (MODS.some((m) => held[m] !== mods.includes(m))) return false;
  if (key.length > 1) return e.key === (NAMED[key] ?? key);
  // Shift and Alt change the character a key gives, so the key itself is compared.
  return e.code === strokeFor(key.toLowerCase())?.key.code;
}

/** What was pressed, in the same words as the shortcuts. */
export function nameOf(e: Press): KeyStroke {
  const plain = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
  const short = Object.entries(NAMED).find(([, long]) => long === e.key)?.[0];
  return {
    mods: plain ? [] : MODS.filter((m) => ({ Ctrl: e.ctrlKey, Cmd: e.metaKey, Alt: e.altKey, Shift: e.shiftKey })[m]),
    key: short ?? (e.key === ' ' ? 'Space' : e.key.length === 1 && !plain ? e.key.toUpperCase() : e.key),
  };
}

/** The order for the round from memory, different each time. */
export const shuffled = (set: ShortcutSet, round: number): number[] => {
  const rnd = seeded(`${set.id}:${round}`);
  return sample(set.list.map((_, i) => i), set.list.length, rnd);
};

export const starsForRecall = (right: number, total: number): 0 | 1 | 2 | 3 =>
  right === total ? 3 : right >= total * 0.8 ? 2 : right >= total * 0.5 ? 1 : 0;
