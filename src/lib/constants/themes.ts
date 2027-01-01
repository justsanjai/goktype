import { Theme, ThemeId } from '@/types';

export const THEMES: Theme[] = [
  {
    id: 'daylight',
    name: 'Goktype',
    scheme: 'light',
    bg: '#ffffff',
    mainColor: '#1f4bff',
    caretColor: '#1f4bff',
    subColor: '#5e5c52',
    subAltColor: '#ffffff',
    textColor: '#17160f',
    errorColor: '#d3263c',
    errorExtraColor: '#9c1c2d',
    field: '#ffd21e',
    fieldInk: '#17160f',
    fieldKey: '#fffdf4',
  },
  {
    id: 'gok',
    name: 'Goktype Night',
    bg: '#141310',
    mainColor: '#7f9bff',
    caretColor: '#7f9bff',
    subColor: '#a19e90',
    subAltColor: '#211f1a',
    textColor: '#f4f1e4',
    errorColor: '#ff6b78',
    errorExtraColor: '#b53a47',
    field: '#211f1a',
    fieldInk: '#ffd21e',
  },
  {
    id: 'serika_dark',
    name: 'Serika Dark (Monkeytype)',
    bg: '#323437',
    mainColor: '#e2b714',
    caretColor: '#e2b714',
    subColor: '#646669',
    subAltColor: '#2c2e31',
    textColor: '#d1d0c5',
    errorColor: '#ca4754',
    errorExtraColor: '#7e2a33',
  },
  {
    id: 'typewriter_vintage',
    name: 'Vintage Typewriter Desk',
    bg: '#1c1917',
    mainColor: '#d97706',
    caretColor: '#d97706',
    subColor: '#78716c',
    subAltColor: '#292524',
    textColor: '#f5f5f4',
    errorColor: '#dc2626',
    errorExtraColor: '#7f1d1d',
  },
  {
    id: 'catppuccin',
    name: 'Catppuccin Mocha',
    bg: '#1e1e2e',
    mainColor: '#cba6f7',
    caretColor: '#f5e0dc',
    subColor: '#6c7086',
    subAltColor: '#181825',
    textColor: '#cdd6f4',
    errorColor: '#f38ba8',
    errorExtraColor: '#eba0ac',
  },
  {
    id: 'tokyo_night',
    name: 'Tokyo Night Storm',
    bg: '#1a1b26',
    mainColor: '#7aa2f7',
    caretColor: '#bb9af7',
    subColor: '#565f89',
    subAltColor: '#16161e',
    textColor: '#c0caf5',
    errorColor: '#f7768e',
    errorExtraColor: '#db4b4b',
  },
  {
    id: 'dracula',
    name: 'Dracula Slate',
    bg: '#282a36',
    mainColor: '#bd93f9',
    caretColor: '#ff79c6',
    subColor: '#6272a4',
    subAltColor: '#21222c',
    textColor: '#f8f8f2',
    errorColor: '#ff5555',
    errorExtraColor: '#9e2222',
  },
  {
    id: 'nord',
    name: 'Nord Arctic Frost',
    bg: '#242933',
    mainColor: '#88c0d0',
    caretColor: '#88c0d0',
    subColor: '#4c566a',
    subAltColor: '#1e222b',
    textColor: '#d8dee9',
    errorColor: '#bf616a',
    errorExtraColor: '#73373d',
  },
  {
    id: 'carbon',
    name: 'Carbon Industrial Orange',
    bg: '#181b1d',
    mainColor: '#f66e0d',
    caretColor: '#f66e0d',
    subColor: '#535b60',
    subAltColor: '#121415',
    textColor: '#e4e4e4',
    errorColor: '#e04040',
    errorExtraColor: '#8a1f1f',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon 2077',
    bg: '#100b22',
    mainColor: '#00f0ff',
    caretColor: '#ffe600',
    subColor: '#734b99',
    subAltColor: '#1b1433',
    textColor: '#ffe600',
    errorColor: '#ff0055',
    errorExtraColor: '#990033',
  },
  {
    id: 'matrix',
    name: 'Matrix Hacker Terminal',
    bg: '#080d08',
    mainColor: '#00ff41',
    caretColor: '#00ff41',
    subColor: '#1c4722',
    subAltColor: '#0f1a10',
    textColor: '#57c768',
    errorColor: '#ff2a2a',
    errorExtraColor: '#8a0000',
  },
  {
    id: 'gruvbox',
    name: 'Gruvbox Retro Warm',
    bg: '#282828',
    mainColor: '#fabd2f',
    caretColor: '#fe8019',
    subColor: '#7c6f64',
    subAltColor: '#1d2021',
    textColor: '#ebdbb2',
    errorColor: '#fb4934',
    errorExtraColor: '#cc241d',
  },
  {
    id: 'botanical',
    name: 'Botanical Matcha Forest',
    bg: '#131e18',
    mainColor: '#7ea988',
    caretColor: '#7ea988',
    subColor: '#45594b',
    subAltColor: '#0e1612',
    textColor: '#e1e9e3',
    errorColor: '#e06c75',
    errorExtraColor: '#7f3037',
  },
  {
    id: 'chalk',
    name: 'Chalk Studio Minimal',
    bg: '#1b1d24',
    mainColor: '#f4d06f',
    caretColor: '#f4d06f',
    subColor: '#585e72',
    subAltColor: '#14161b',
    textColor: '#f5f5f5',
    errorColor: '#ff6b6b',
    errorExtraColor: '#9c2424',
  },
  {
    id: '8008',
    name: 'GMK 8008 Slate Pink',
    bg: '#333a45',
    mainColor: '#f44c7f',
    caretColor: '#f44c7f',
    subColor: '#939eae',
    subAltColor: '#2b313b',
    textColor: '#e9ecf0',
    errorColor: '#ff2d55',
    errorExtraColor: '#800f24',
  },
  {
    id: 'monochrome',
    name: 'OLED Pure Minimalist',
    bg: '#000000',
    mainColor: '#ffffff',
    caretColor: '#ffffff',
    subColor: '#52525b',
    subAltColor: '#121215',
    textColor: '#ffffff',
    errorColor: '#ef4444',
    errorExtraColor: '#7f1d1d',
  },
];

export const getThemeById = (id: ThemeId): Theme => {
  return THEMES.find((t) => t.id === id) || THEMES[0];
};

const THEME_VARS: [keyof Theme, string][] = [
  ['field', '--field'],
  ['fieldInk', '--field-ink'],
  ['fieldKey', '--field-key'],
  ['bg', '--bg-color'],
  ['mainColor', '--main-color'],
  ['caretColor', '--caret-color'],
  ['subColor', '--sub-color'],
  ['subAltColor', '--sub-alt-color'],
  ['textColor', '--text-color'],
  ['errorColor', '--error-color'],
  ['errorExtraColor', '--error-extra-color'],
];

const withField = (t: Theme): Theme => ({
  field: t.subAltColor,
  fieldInk: t.textColor,
  fieldKey: t.field ?? t.subAltColor,
  ...t,
});

export const applyThemeToDom = (theme: Theme) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const values = withField(theme);
  for (const [key, cssVar] of THEME_VARS) {
    root.style.setProperty(cssVar, values[key] as string);
  }
  root.style.colorScheme = theme.scheme ?? 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', values.field!);
};

/**
 * Inline script run before first paint (see layout.tsx) so a returning
 * visitor never sees a flash of the default theme.
 */
export const getThemeBootScript = (storageKey: string): string => {
  const map: Record<string, Record<string, string>> = {};
  for (const t of THEMES) {
    map[t.id] = Object.fromEntries(THEME_VARS.map(([k, v]) => [v, withField(t)[k] as string]));
    map[t.id]['color-scheme'] = t.scheme ?? 'dark';
  }
  return `(function(){try{var m=${JSON.stringify(map)};var s=JSON.parse(localStorage.getItem(${JSON.stringify(
    storageKey
  )})||'{}');var t=m[s.theme];if(!t)return;var r=document.documentElement.style;for(var k in t)r.setProperty(k,t[k]);}catch(e){}})();`;
};
