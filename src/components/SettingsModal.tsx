'use client';

import React from 'react';
import { Check, Hand, Palette, Sliders, TextCursor, Volume2 } from 'lucide-react';
import { CaretStyle, SkinTone, SoundPack, UserSettings } from '@/types';
import { THEMES } from '@/lib/constants/themes';
import { SKIN_TONES } from '@/lib/hands/tones';
import { soundPlayer } from '@/lib/sound/soundPlayer';
import { Modal } from './ui/Modal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdateSettings: (updater: (prev: UserSettings) => UserSettings) => void;
}

const SOUND_PACKS: { id: SoundPack; label: string; hint: string }[] = [
  { id: 'typewriter', label: 'Typewriter', hint: 'vintage strike' },
  { id: 'thock', label: 'Thock', hint: 'holy panda' },
  { id: 'mechanical', label: 'Clicky', hint: 'mx blue' },
  { id: 'tactile', label: 'Tactile', hint: 'mx brown' },
  { id: 'pop', label: 'Pop', hint: 'bubble' },
  { id: 'beep', label: 'Synth', hint: '8-bit' },
  { id: 'off', label: 'Off', hint: 'silent' },
];

const GUIDES: { id: 'lessonKeyboard' | 'lessonHands' | 'testGuide'; label: string }[] = [
  { id: 'lessonKeyboard', label: 'Keyboard in lessons' },
  { id: 'lessonHands', label: 'Hands in lessons' },
  { id: 'testGuide', label: 'Keyboard and hands in the typing test' },
];

const CARETS: { id: CaretStyle; preview: React.ReactNode }[] = [
  { id: 'line', preview: <span className="inline-block w-[3px] h-4 rounded-full bg-[var(--caret-color)]" /> },
  { id: 'block', preview: <span className="inline-block w-2.5 h-4 rounded-[3px] bg-[var(--caret-color)]/35" /> },
  { id: 'underline', preview: <span className="inline-block w-2.5 h-4 border-b-[3px] border-[var(--caret-color)]" /> },
  { id: 'box', preview: <span className="inline-block w-2.5 h-4 rounded-[3px] border-2 border-[var(--caret-color)]" /> },
  { id: 'off', preview: <span className="inline-block w-2.5 h-4 opacity-30">—</span> },
];

const Section: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({
  icon,
  title,
  children,
}) => (
  <section className="flex flex-col gap-3 py-5 border-t border-[var(--line)] first:border-t-0 first:pt-1">
    <h3 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--sub-color)]">
      <span className="text-[var(--main-color)]">{icon}</span>
      {title}
    </h3>
    {children}
  </section>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onUpdateSettings }) => {
  const testSound = (pack: SoundPack, volume = settings.soundVolume) => {
    soundPlayer.playKey(pack, volume, false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Settings"
      subtitle="Make goktype feel like your keyboard"
      icon={<Sliders className="w-5 h-5" />}
      footer={
        <>
          <span className="font-mono text-[11px] text-[var(--sub-color)]">
            Saved automatically · <span className="kbd">esc</span> to close
          </span>
          <button
            onClick={onClose}
            className="rounded-xl bg-[var(--main-color)] px-5 py-2 text-sm font-semibold text-[var(--bg-color)] transition-all duration-200 hover:brightness-110 active:scale-95"
          >
            Done
          </button>
        </>
      }
    >
      <Section icon={<Palette className="w-3.5 h-3.5" />} title="Theme">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {THEMES.map((t) => {
            const selected = settings.theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onUpdateSettings((prev) => ({ ...prev, theme: t.id }))}
                className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 ${
                  selected ? 'border-[var(--main-color)] ring-2 ring-[var(--main-color)]/25' : 'border-[var(--line)] hover:border-[var(--line-strong)]'
                }`}
                style={{ backgroundColor: t.bg }}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <span className="font-mono text-[13px] font-semibold" style={{ color: t.textColor }}>
                    <span style={{ color: t.mainColor }}>a</span>
                    <span>bc</span>
                    <span style={{ color: t.subColor }}>def</span>
                  </span>
                  <span
                    className={`grid place-items-center w-5 h-5 rounded-full transition-all duration-300 ${
                      selected ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                    }`}
                    style={{ backgroundColor: t.mainColor, color: t.bg }}
                  >
                    <Check className="w-3 h-3" strokeWidth={3} />
                  </span>
                </div>
                <span className="block truncate text-[11px] font-medium" style={{ color: t.subColor }}>
                  {t.name}
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section icon={<Hand className="w-3.5 h-3.5" />} title="Finger guides">
        <div className="flex flex-col gap-1">
          {GUIDES.map((g) => (
            <label key={g.id} className="flex items-center justify-between gap-4 rounded-xl px-1 py-2 text-sm cursor-pointer">
              {g.label}
              <input
                type="checkbox"
                checked={settings[g.id]}
                onChange={(e) => {
                  const on = e.target.checked;
                  onUpdateSettings((prev) => ({ ...prev, [g.id]: on }));
                }}
                className="w-5 h-5 accent-[var(--main-color)]"
              />
            </label>
          ))}
          <div className="flex items-center justify-between gap-4 px-1 py-2 text-sm">
            <span id="skin-tone">Hand skin tone</span>
            <div role="group" aria-labelledby="skin-tone" className="flex gap-2">
              {(Object.keys(SKIN_TONES) as SkinTone[]).map((tone) => (
                <button
                  key={tone}
                  aria-label={tone}
                  aria-pressed={settings.skinTone === tone}
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, skinTone: tone }))}
                  className={`h-8 w-8 rounded-full border-2 ${
                    settings.skinTone === tone ? 'border-[var(--main-color)]' : 'border-transparent'
                  }`}
                  style={{ background: SKIN_TONES[tone], boxShadow: 'inset 0 0 0 2px var(--bg-color)' }}
                />
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section icon={<Volume2 className="w-3.5 h-3.5" />} title="Sound">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SOUND_PACKS.map((s) => {
            const selected = settings.soundPack === s.id;
            return (
              <button
                key={s.id}
                onClick={() => {
                  onUpdateSettings((prev) => ({ ...prev, soundPack: s.id }));
                  if (s.id !== 'off') testSound(s.id);
                }}
                className={`flex flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-200 active:scale-[0.97] ${
                  selected
                    ? 'border-[var(--main-color)]/50 bg-[var(--main-soft)] text-[var(--main-color)]'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--text-color)] hover:border-[var(--line-strong)]'
                }`}
              >
                <span className="text-sm font-semibold">{s.label}</span>
                <span className="font-mono text-[10px] text-[var(--sub-color)]">{s.hint}</span>
              </button>
            );
          })}
        </div>

        <div
          className={`grid transition-all duration-300 ease-[var(--ease-out)] ${
            settings.soundPack !== 'off' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="mt-1 flex items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3">
              <span className="font-mono text-xs text-[var(--sub-color)] w-24 shrink-0">
                volume <span className="text-[var(--text-color)] tabular-nums">{Math.round(settings.soundVolume * 100)}%</span>
              </span>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={settings.soundVolume}
                aria-label="Volume"
                style={{ ['--fill' as string]: `${((settings.soundVolume - 0.1) / 0.9) * 100}%` }}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onUpdateSettings((prev) => ({ ...prev, soundVolume: val }));
                  testSound(settings.soundPack, val);
                }}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </Section>

      <Section icon={<TextCursor className="w-3.5 h-3.5" />} title="Caret">
        <div className="grid grid-cols-5 gap-2">
          {CARETS.map((c) => {
            const selected = settings.caretStyle === c.id;
            return (
              <button
                key={c.id}
                onClick={() => onUpdateSettings((prev) => ({ ...prev, caretStyle: c.id }))}
                className={`flex flex-col items-center gap-2 rounded-2xl border py-3 text-xs transition-all duration-200 active:scale-[0.97] ${
                  selected
                    ? 'border-[var(--main-color)]/50 bg-[var(--main-soft)] text-[var(--main-color)]'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--sub-color)] hover:text-[var(--text-color)] hover:border-[var(--line-strong)]'
                }`}
              >
                <span className="flex items-center h-5 font-mono text-[var(--text-color)]">
                  g{c.preview}
                </span>
                {c.id}
              </button>
            );
          })}
        </div>
      </Section>
    </Modal>
  );
};
