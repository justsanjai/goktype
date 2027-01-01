'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Pencil, Trash2 } from 'lucide-react';
import { cleanCode, codeParts, ownKey, type OwnCode } from '@/lib/course/ownCode';
import { bestFor, useProgress } from '@/lib/course/progress';
import { deleteOwnCode, newCodeId, saveOwnCode, useOwnCode } from '@/lib/storage/useOwnCode';
import { PageTitle, Shell } from '../Shell';

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const EMPTY = { id: '', title: '', text: '' };

const Saved: React.FC<{ list: OwnCode[]; onEdit: (code: OwnCode) => void }> = ({ list, onEdit }) => {
  const progress = useProgress();
  return (
    <section>
      <h2 className="title-sm mb-3 px-1">Saved</h2>
      <ul className="rows">
        {list.map((c) => {
          const best = bestFor(progress, ownKey(c.id));
          return (
            <li key={c.id} className="flex items-center gap-1 pr-3">
              <Link href={`/code/own/type#${c.id}`} className="row-link min-w-0 flex-1 py-3.5 pl-5">
                <span className="block truncate font-medium">{c.title}</span>
                <span className="block text-sm text-[var(--sub-color)]">
                  {count(c.text.split('\n').length, 'line')}
                  {best > 0 && `, best ${best} wpm`}
                </span>
              </Link>
              <button className="icon-btn" aria-label={`Edit ${c.title}`} onClick={() => onEdit(c)}>
                <Pencil className="h-[18px] w-[18px]" />
              </button>
              <button className="icon-btn" aria-label={`Delete ${c.title}`} onClick={() => deleteOwnCode(c.id)}>
                <Trash2 className="h-[18px] w-[18px]" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export const OwnCodeView: React.FC = () => {
  const router = useRouter();
  const saved = useOwnCode();
  const [draft, setDraft] = useState<OwnCode>(EMPTY);
  const [full, setFull] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const text = cleanCode(draft.text);
  const steps = text ? codeParts(text).length : 0;

  const start = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text) return area.current?.focus();
    const id = draft.id || newCodeId();
    const title = draft.title.trim() || text.split('\n').find(Boolean)!.trim().slice(0, 40);
    if (!saveOwnCode({ id, title, text })) return setFull(true);
    setDraft(EMPTY);
    router.push(`/code/own/type#${id}`);
  };

  const open = async (file: File | undefined) => {
    if (file) setDraft({ id: '', title: file.name, text: (await file.text()).slice(0, 20_000) });
  };

  return (
    <Shell>
      <div className="wrap">
        <div className="pt-8">
          <Link href="/practice" className="inline-flex items-center gap-1 font-medium text-[var(--main-color)]">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Practice
          </Link>
        </div>
        <div className="-mt-6">
          <PageTitle title="Your own code" lead="Paste something you work on and practise typing it. It stays in this browser." />
        </div>
        <div className={`grid items-start gap-x-6 gap-y-10 ${saved?.length ? 'lg:grid-cols-[1.8fr_1fr]' : ''}`}>
          <form onSubmit={start} className="card flex flex-col gap-4 p-5 sm:p-7">
            <input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="Name"
              aria-label="Name"
              maxLength={60}
              className="field-box h-12"
            />
            <textarea
              ref={area}
              value={draft.text}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              onDrop={(e) => {
                const file = e.dataTransfer.files[0];
                if (!file) return;
                e.preventDefault();
                open(file);
              }}
              placeholder="Paste your code here, or drop a file"
              aria-label="Code"
              rows={14}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="field-box resize-y whitespace-pre py-3.5 font-mono text-sm leading-relaxed"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="btn-primary">
                Save and type
              </button>
              <label className="btn-quiet cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--main-color)]">
                Open a file
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e) => {
                    open(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              <span className="text-[15px] text-[var(--sub-color)]" aria-live="polite">
                {full ? 'This browser has no room left. Delete a saved piece first.' : text && `${count(text.split('\n').length, 'line')} in ${count(steps, 'step')}`}
              </span>
            </div>
          </form>
          {!!saved?.length && (
            <Saved
              list={saved}
              onEdit={(c) => {
                setDraft(c);
                area.current?.focus();
              }}
            />
          )}
        </div>
      </div>
    </Shell>
  );
};
