import React from 'react';
import { AlignLeft, Code2, Flag, Repeat, Type } from 'lucide-react';
import type { Lesson, LessonKind } from '@/lib/course/curriculum';

const ICONS = { drill: Repeat, words: Type, text: AlignLeft, code: Code2, check: Flag, intro: Type };

/** What sort of lesson it is, in a word or two. */
export const KIND: Record<LessonKind, string> = {
  intro: 'New keys',
  drill: 'Key drill',
  words: 'Words',
  text: 'Phrases',
  code: 'Code',
  check: 'Check',
};

/** A keycap with the lesson's keys, or a picture of what it holds. */
export const LessonCap: React.FC<{ lesson: Lesson; state?: string }> = ({ lesson, state }) => {
  const { keys, kind } = lesson;
  const Icon = ICONS[kind];
  const legend =
    keys[0] === ' ' ? '␣' : keys[0] === '\n' ? '↵' : kind === 'intro' ? (keys.length > 3 ? '⇧' : keys.join('')) : <Icon className="h-5 w-5" strokeWidth={2} />;
  return (
    <span className="cap" data-state={state} aria-hidden="true">
      {legend}
    </span>
  );
};
