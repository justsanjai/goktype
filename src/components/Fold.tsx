'use client';

import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FoldProps {
  id?: string;
  title: string;
  summary: string;
  /** Left of the title. */
  lead?: React.ReactNode;
  /** Right of the title, always visible. */
  status: React.ReactNode;
  /** Open until the reader chooses otherwise. */
  defaultOpen: boolean;
  children: React.ReactNode;
}

/** A row that opens to show its contents. Follows `defaultOpen` until it is clicked. */
export const Fold: React.FC<FoldProps> = ({ id, title, summary, lead, status, defaultOpen, children }) => {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? defaultOpen;
  const bodyId = useId();
  return (
    <section id={id} className="border-t-2 border-[var(--text-color)]">
      <h3>
        <button
          onClick={() => setChosen(!open)}
          aria-expanded={open}
          aria-controls={bodyId}
          className="group flex w-full items-center gap-4 py-5 text-left sm:gap-6"
        >
          {lead}
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-bold leading-tight sm:text-2xl">{title}</span>
            <span className="mt-1 block max-w-2xl font-normal text-[var(--sub-color)]">{summary}</span>
          </span>
          <span className="hidden shrink-0 md:block">{status}</span>
          <ChevronDown
            className={`h-6 w-6 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </button>
      </h3>
      <div id={bodyId} hidden={!open} className="pb-10 pt-2">
        {children}
      </div>
    </section>
  );
};
