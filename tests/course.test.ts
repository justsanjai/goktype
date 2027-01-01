import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LESSONS, STAGES, layoutText, lessonText, reviewLesson, usesTiles, wordsFor } from '../src/lib/course/curriculum.ts';
import { isDone, keyStats, press, scoreRun, startRun } from '../src/lib/course/engine.ts';
import { KEYS, strokeFor } from '../src/lib/course/keyboard.ts';

const typeAll = (text: string, msPerKey: number, wrongAt: number[] = []) => {
  let run = startRun(text);
  let now = 0;
  while (!isDone(run)) {
    if (wrongAt.includes(run.pos) && !run.missed.has(run.pos)) run = press(run, '§', now);
    run = press(run, run.text[run.pos], now);
    now += msPerKey;
  }
  return run;
};

test('lessons only ask for keys that have been taught', () => {
  for (const lesson of LESSONS) {
    for (const attempt of [0, 1, 2]) {
      const text = lessonText(lesson, attempt);
      const unknown = [...new Set(text)].filter((c) => !lesson.known.includes(c));
      assert.deepEqual(unknown, [], `${lesson.id} "${lesson.title}" uses untaught keys`);
      assert.ok(text.length >= 15 && text === text.trim(), `${lesson.id} text`);
      for (const c of text) assert.ok(strokeFor(c), `${lesson.id}: no key for ${JSON.stringify(c)}`);
    }
  }
});

test('word lessons have enough words, and use every new key', () => {
  for (const l of LESSONS) {
    if (l.kind === 'words') assert.ok(wordsFor(l.keys, l.known).length >= 8, `${l.id} ${l.title}`);
    if (l.kind === 'intro') for (const k of l.keys) assert.ok(lessonText(l).includes(k), `${l.id} misses ${k}`);
  }
});

test('the course teaches every printable key, and ids are unique', () => {
  const known = LESSONS.at(-1)!.known;
  for (const k of KEYS) {
    if (k.base.length !== 1) continue;
    assert.ok(known.includes(k.base), k.base);
    if (k.shift) assert.ok(known.includes(k.shift), k.shift);
  }
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  assert.ok(STAGES.every((s) => s.lessons.length > 0));
});

test('keyboard rows line up and Shift is on the opposite hand', () => {
  for (let row = 0; row < 5; row++) {
    assert.equal(KEYS.filter((k) => k.row === row).reduce((a, k) => a + k.w, 0), 15);
  }
  assert.equal(strokeFor('A')!.shift!.code, 'ShiftRight');
  assert.equal(strokeFor('{')!.shift!.code, 'ShiftLeft');
  assert.equal(strokeFor('[')!.shift, null);
});

test('a clean run scores 100% at the right speed', () => {
  // 61 characters at 200 ms each: 60 gaps = 12 s = 60 wpm.
  const score = scoreRun(typeAll('abcde '.repeat(10) + 'a', 200), 30);
  assert.deepEqual(score, { accuracy: 100, wpm: 60, stars: 3, seconds: 12 });
});

test('a position counts once however many wrong keys are hit', () => {
  let run = startRun('ab');
  for (let i = 0; i < 5; i++) run = press(run, 'x', i * 100);
  assert.equal(run.pos, 0);
  run = press(press(run, 'a', 600), 'b', 700);
  assert.equal(scoreRun(run, 10).accuracy, 50);
  assert.deepEqual(keyStats(run), { a: { hits: 0, misses: 1 }, b: { hits: 1, misses: 0 } });
});

test('star thresholds', () => {
  const text = 'a'.repeat(100);
  const wrong = (n: number) => Array.from({ length: n }, (_, i) => i);
  assert.equal(scoreRun(typeAll(text, 200, wrong(16)), 10).stars, 0);
  assert.equal(scoreRun(typeAll(text, 200, wrong(15)), 10).stars, 1);
  assert.equal(scoreRun(typeAll(text, 200, wrong(5)), 90).stars, 2);
  assert.equal(scoreRun(typeAll(text, 200, wrong(5)), 10).stars, 3);
});

test('indentation is skipped and not scored', () => {
  const run = typeAll('if:\n    go', 100);
  assert.equal(run.typed, 6);
  assert.equal(keyStats(run)[' '], undefined);
});

test('long breaks do not ruin speed', () => {
  let run = press(startRun('abc'), 'a', 0);
  run = press(run, 'b', 600_000);
  assert.equal(run.activeMs, 5000);
});

test('layout covers the whole text without gaps', () => {
  for (const lesson of LESSONS) {
    const text = lessonText(lesson);
    const ranges = layoutText(text, usesTiles(lesson) ? 9 : 42);
    assert.equal(ranges.map(([a, b]) => text.slice(a, b)).join(''), text);
    for (const [a, b] of ranges) assert.ok(b > a && b - a <= 58, `${lesson.id} line of ${b - a}`);
  }
});

test('weak key review always includes the weak keys', () => {
  for (const keys of [['q', 'z'], ['{', ';'], ['7']]) {
    const text = lessonText(reviewLesson(keys, 0));
    for (const k of keys) assert.ok(text.includes(k));
  }
});
