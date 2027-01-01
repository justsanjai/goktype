'use client';

import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FoldProps {
  title: string;
  summary: string;
  /** Left of the title. */
  lead?: React.ReactNode;
  /** Right of the title, always visible. */
  status?: React.ReactNode;
  /** Open until the reader chooses otherwise. */
  defaultOpen: boolean;
  children: React.ReactNode;
}

/** A row that opens to show its contents. Follows `defaultOpen` until it is clicked. */
export const Fold: React.FC<FoldProps> = ({ title, summary, lead, status, defaultOpen, children }) => {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? defaultOpen;
  const bodyId = useId();
  return (
    <li>
      <h3>
        <button
          onClick={() => setChosen(!open)}
          aria-expanded={open}
          aria-controls={bodyId}
          className="row-link flex w-full items-center gap-4 px-5 py-4 text-left sm:gap-5 sm:px-6"
        >
          {lead}
          <span className="min-w-0 flex-1">
            <span className="title-sm block">{title}</span>
            <span className="mt-0.5 block font-normal text-[var(--sub-color)]">{summary}</span>
          </span>
          <span className="hidden shrink-0 text-sm text-[var(--sub-color)] sm:block">{status}</span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-[var(--sub-color)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </h3>
      <div id={bodyId} hidden={!open} className="px-5 pb-6 sm:px-6">
        {children}
      </div>
    </li>
  );
};
