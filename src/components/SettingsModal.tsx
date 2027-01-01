'use client';

import React, { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { THEMES } from '@/lib/constants/themes';
import { SKIN_TONES } from '@/lib/hands/tones';
import { soundPlayer } from '@/lib/sound/soundPlayer';
import { downloadBackup, restoreBackup } from '@/lib/storage/backup';
import { updateSettings, useSettings } from '@/lib/storage/useSettings';
import type { CaretStyle, SkinTone, SoundPack, TextSize, ThemeId, UserSettings } from '@/types';
import { Modal } from './ui/Modal';
import { Segmented } from './ui/Segmented';

const SOUNDS: { value: SoundPack; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'typewriter', label: 'Typewriter' },
  { value: 'mechanical', label: 'Clicky' },
  { value: 'tactile', label: 'Tactile' },
  { value: 'thock', label: 'Deep' },
  { value: 'pop', label: 'Pop' },
  { value: 'beep', label: 'Retro' },
];

const CARETS: { value: CaretStyle; label: string }[] = [
  { value: 'line', label: 'Line' },
  { value: 'block', label: 'Block' },
  { value: 'underline', label: 'Underline' },
  { value: 'box', label: 'Box' },
  { value: 'off', label: 'None' },
];

const set = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => updateSettings((p) => ({ ...p, [key]: value }));

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mt-7 first:mt-1">
    <h3 className="mb-2.5 px-1 text-[15px] font-semibold text-[var(--sub-color)]">{title}</h3>
    <div className="rows">{children}</div>
  </section>
);

const Row: React.FC<{ label: string; hint?: string; stack?: boolean; children: React.ReactNode }> = ({ label, hint, stack, children }) => (
  <div className={`flex gap-x-6 gap-y-3 px-5 py-3.5 ${stack ? 'flex-col' : 'min-h-16 items-center justify-between'}`}>
    <span className="min-w-0">
      <span className="block font-medium">{label}</span>
      {hint && <span className="block text-sm text-[var(--sub-color)]">{hint}</span>}
    </span>
    {children}
  </div>
);

const Toggle: React.FC<{ label: string; hint?: string; setting: 'lessonKeyboard' | 'lessonHands' | 'hideKnown' | 'testGuide' }> = ({ label, hint, setting }) => {
  const on = useSettings()[setting];
  return (
    <label className="block cursor-pointer">
      <Row label={label} hint={hint}>
        <input type="checkbox" role="switch" className="switch" checked={on} onChange={(e) => set(setting, e.target.checked)} />
      </Row>
    </label>
  );
};

const Select = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) => (
  <span className="relative shrink-0">
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-10 cursor-pointer appearance-none rounded-full bg-[var(--surface-strong)] pl-4 pr-10 text-[15px] font-medium"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-[var(--bg-color)] text-[var(--text-color)]">
          {o.label}
        </option>
      ))}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
  </span>
);

const Themes: React.FC = () => {
  const { theme } = useSettings();
  const basic = theme === 'auto' || theme === 'daylight' || theme === 'gok';
  const [more, setMore] = useState(!basic);
  return (
    <>
      <Row label="Theme">
        <Segmented<ThemeId>
          label="Theme"
          value={theme}
          onChange={(v) => set('theme', v)}
          options={[
            { value: 'auto', label: 'Auto' },
            { value: 'daylight', label: 'Light' },
            { value: 'gok', label: 'Dark' },
          ]}
        />
      </Row>
      <div>
        <button onClick={() => setMore(!more)} aria-expanded={more} className="row-link flex min-h-16 w-full items-center justify-between px-5 text-left font-medium">
          Colour themes
          <ChevronDown className={`h-5 w-5 text-[var(--sub-color)] transition-transform ${more ? 'rotate-180' : ''}`} />
        </button>
        {more && (
          <div className="grid grid-cols-2 gap-2.5 px-5 pb-5 sm:grid-cols-3">
            {THEMES.slice(2).map((t) => (
              <button
                key={t.id}
                onClick={() => set('theme', t.id)}
                aria-pressed={theme === t.id}
                className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-left text-sm font-medium aria-pressed:ring-2 aria-pressed:ring-[var(--main-color)] aria-pressed:ring-offset-2 aria-pressed:ring-offset-[var(--bg-color)]"
                style={{ background: t.bg, color: t.textColor }}
              >
                <span className="truncate">{t.name}</span>
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full" style={{ background: t.mainColor, color: t.bg }}>
                  {theme === t.id && <Check className="h-3 w-3" strokeWidth={3.5} />}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

/** Everything is kept in this browser, so moving to another one goes through a file. */
const YourData: React.FC = () => {
  const [note, setNote] = useState('');
  const restore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (restoreBackup(await file.text())) location.reload();
    else setNote('That file is not a Hexis backup. Nothing was changed.');
  };
  return (
    <Group title="Your data">
      <Row label="Back up" hint="Saves your progress and settings to a file">
        <button className="btn-quiet shrink-0" onClick={downloadBackup}>
          Download
        </button>
      </Row>
      <Row label="Restore" hint={note || 'Replaces what is in this browser'}>
        <label className="btn-quiet shrink-0 cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--main-color)]">
          Choose file
          <input type="file" accept="application/json,.json" className="sr-only" onChange={restore} />
        </label>
      </Row>
    </Group>
  );
};

export const SettingsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const settings = useSettings();
  const play = (pack: SoundPack, volume = settings.soundVolume) => soundPlayer.playKey(pack, volume, false);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Settings" className="sm:max-w-2xl">
      <Group title="Appearance">
        <Themes />
        <Row label="Lesson text size">
          <Segmented<TextSize>
            label="Lesson text size"
            value={settings.textSize}
            onChange={(v) => set('textSize', v)}
            options={[
              { value: 'small', label: <span className="text-sm">A</span> },
              { value: 'medium', label: <span className="text-lg">A</span> },
              { value: 'large', label: <span className="text-2xl">A</span> },
            ]}
          />
        </Row>
      </Group>

      <Group title="Lessons">
        <Toggle setting="lessonKeyboard" label="Keyboard" hint="Shows the key to press next" />
        <Toggle setting="hideKnown" label="Blank the keys I know" hint="Hides a letter once you type it right 95% of the time" />
        <Toggle setting="lessonHands" label="Hands" hint="Shows the finger that reaches for it" />
        <Row label="Skin tone">
          <div role="group" aria-label="Skin tone" className="flex gap-2.5">
            {(Object.keys(SKIN_TONES) as SkinTone[]).map((tone) => (
              <button
                key={tone}
                aria-label={tone}
                aria-pressed={settings.skinTone === tone}
                onClick={() => set('skinTone', tone)}
                className="h-8 w-8 rounded-full aria-pressed:ring-2 aria-pressed:ring-[var(--main-color)] aria-pressed:ring-offset-2 aria-pressed:ring-offset-[var(--surface)]"
                style={{ background: SKIN_TONES[tone] }}
              />
            ))}
          </div>
        </Row>
        <Row label="Minutes a day">
          <Segmented<number>
            label="Daily goal in minutes"
            value={settings.dailyMinutes}
            onChange={(v) => set('dailyMinutes', v)}
            options={[10, 15, 30, 45].map((n) => ({ value: n, label: n }))}
          />
        </Row>
      </Group>

      <Group title="Sound">
        <Row label="Key sound">
          <Select
            label="Key sound"
            value={settings.soundPack}
            options={SOUNDS}
            onChange={(v) => {
              set('soundPack', v);
              if (v !== 'off') play(v);
            }}
          />
        </Row>
        {settings.soundPack !== 'off' && (
          <Row label="Volume">
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={settings.soundVolume}
              aria-label="Volume"
              style={{ ['--fill' as string]: `${((settings.soundVolume - 0.1) / 0.9) * 100}%` }}
              onChange={(e) => {
                const volume = Number(e.target.value);
                set('soundVolume', volume);
                play(settings.soundPack, volume);
              }}
              className="w-full max-w-60"
            />
          </Row>
        )}
      </Group>

      <Group title="Typing test">
        <Row label="Cursor">
          <Select label="Cursor" value={settings.caretStyle} options={CARETS} onChange={(v) => set('caretStyle', v)} />
        </Row>
        <Toggle setting="testGuide" label="Keyboard and hands" hint="Shows them under the test too" />
      </Group>

      <YourData />
    </Modal>
  );
};
