import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { codesOf } from '@/lib/course/shortcuts';
import { LANGUAGES } from '@/lib/course/snippets';
import { DAYS } from '@/lib/course/plan';
import { Board } from './Board';

const Tile: React.FC<{ href: string; title: string; text: string; className?: string; children: React.ReactNode }> = ({ href, title, text, className = '', children }) => (
  <Link href={href} className={`card row-link group flex flex-col gap-7 overflow-hidden !rounded-[28px] p-7 sm:p-9 ${className}`}>
    <div>
      <h3 className="title-md">
        {title}
        <ChevronRight className="ml-1 inline h-6 w-6 align-[-0.18em] text-[var(--main-color)] transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </h3>
      <p className="lead mt-2 max-w-lg !text-[1.05rem]">{text}</p>
    </div>
    <div className="flex flex-1 flex-col justify-end" aria-hidden="true">
      {children}
    </div>
  </Link>
);

const lines = (text: string) => text.split('\n').length;
const SAMPLE = LANGUAGES[0].snippets.reduce((a, b) => (lines(b.text) > lines(a.text) ? b : a));
const PIECES = LANGUAGES.reduce((n, l) => n + l.snippets.length, 0);
const DELETE_LINE = new Set(codesOf({ mods: ['Ctrl', 'Shift'], key: 'K' }));

/** What there is besides the course, for someone who has just arrived. */
export const Features: React.FC = () => (
  <section className="wrap pt-20" aria-labelledby="features-title">
    <h2 id="features-title" className="title-lg mb-7">
      Practise the way you work
    </h2>
    <div className="grid gap-4 lg:grid-cols-5">
      <Tile className="lg:col-span-3" href="/practice#shortcuts" title="Shortcuts you press, not read" text="VS Code, Vim, the terminal, tmux, GitHub and more. Once with the keys showing, then from memory.">
        <Board full lit={DELETE_LINE} />
      </Tile>
      <Tile className="lg:col-span-2" href="/practice" title="Real code" text={`${PIECES} short pieces in ${LANGUAGES.length} languages and tools, or paste a file of your own.`}>
        <pre className="max-h-80 overflow-hidden whitespace-pre-wrap font-mono text-sm leading-relaxed text-[var(--sub-color)] [mask-image:linear-gradient(#000_75%,transparent)]">{SAMPLE.text}</pre>
      </Tile>
      <Tile className="lg:col-span-2" href="/practice/rain" title="Word rain" text="Type each word before it lands. It leans towards the keys you miss.">
        <div className="relative h-52">
          {[
            ['async', 4, 4],
            ['return', 52, 16],
            ['merge', 24, 40],
            ['import', 62, 60],
            ['const', 6, 74],
          ].map(([word, left, top]) => (
            <span key={word} className="rain-drop font-mono" data-target={word === 'merge' || undefined} style={{ left: `${left}%`, top: `${top}%`, animation: 'none' }}>
              {word}
            </span>
          ))}
        </div>
      </Tile>
      <Tile className="lg:col-span-3" href="/plan" title="A plan for the week" text="About 45 minutes a day towards 60 words a minute, with a one-minute check to see how far you are.">
        <ol className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
          {DAYS.map((d, i) => (
            <li key={d.title} className="flex items-center gap-4">
              <span className="cap !h-10 !w-10 !text-base">{i + 1}</span>
              <span>{d.title}</span>
            </li>
          ))}
        </ol>
      </Tile>
    </div>
  </section>
);
