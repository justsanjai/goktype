import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_CHARS, COURSE, LESSONS, STAGES, TOPIC_STAGES, lessonById } from '../src/lib/course/curriculum.ts';
import { isDone, keyStats, pairStats, press, scoreRuns, startRun, wordSpeeds, type Run } from '../src/lib/course/engine.ts';
import { KEYS, reachOf, strokeFor } from '../src/lib/course/keyboard.ts';
import { fixPart, layoutText, lessonParts, TILES, wordsFor } from '../src/lib/course/parts.ts';
import { DAYS, actionAfter, nextStep, planStepFor } from '../src/lib/course/plan.ts';
import { PRACTICE_IDS, practiceLesson } from '../src/lib/course/practice.ts';
import { MILESTONES, longestStreak, newlyReached } from '../src/lib/course/milestones.ts';
import { placement, placementLesson, verdict } from '../src/lib/course/placement.ts';
import { newRain, rain, spawnDelay, type Rain } from '../src/lib/course/rain.ts';
import { cleanCode, codeParts } from '../src/lib/course/ownCode.ts';
import { byFinger, currentLesson, isUnlocked, mastered, practiceChars, slowPairs, span, weakKeys, type CourseProgress } from '../src/lib/course/progress.ts';
import { SHORTCUT_SETS, matches, strokesOf, type Press } from '../src/lib/course/shortcuts.ts';
import { LANGUAGES, codeTokens, pieceOfDay, snippetKey } from '../src/lib/course/snippets.ts';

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

const scoreRun = (run: Run, goal: number) => scoreRuns([run], goal);

const progress = (over: Partial<CourseProgress> = {}): CourseProgress => ({
  lessons: {}, keys: {}, days: {}, opened: [], checks: [], rounds: {}, planStart: '2027-01-01', plan: {}, games: {}, pairs: {}, goal: 60, ...over,
});
const passed = { stars: 1, bestWpm: 20, bestAccuracy: 90, attempts: 1 };

test('lessons only ask for keys that have been taught', () => {
  for (const lesson of LESSONS) {
    for (const attempt of [0, 1, 2]) {
      const parts = lessonParts(lesson, attempt);
      if (lesson.kind !== 'check') assert.ok(parts.length >= 2, `${lesson.id} has one step`);
      for (const { text, title } of parts) {
        const unknown = [...new Set(text)].filter((c) => !lesson.known.includes(c));
        assert.deepEqual(unknown, [], `${lesson.id} "${title}" uses untaught keys`);
        assert.ok(text.length >= 10 && text === text.trim(), `${lesson.id} "${title}" text`);
        for (const c of text) assert.ok(strokeFor(c), `${lesson.id}: no key for ${JSON.stringify(c)}`);
      }
    }
  }
});

test('word lessons have enough words, and use every new key', () => {
  for (const l of LESSONS) {
    if (l.kind === 'words') assert.ok(wordsFor(l.keys, l.known).length >= 8, `${l.id} ${l.title}`);
    if (l.kind === 'intro') for (const k of l.keys) assert.ok(lessonParts(l)[0].text.includes(k), `${l.id} misses ${k}`);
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
  assert.deepEqual(keyStats(run), { a: { hits: 0, misses: 1, ms: 0, timed: 0 }, b: { hits: 1, misses: 0, ms: 100, timed: 1 } });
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
  for (const [lesson, { text, tiles }] of LESSONS.flatMap((l) => lessonParts(l).map((p) => [l, p] as const))) {
    const ranges = layoutText(text, tiles ? TILES : 38, !tiles);
    assert.equal(ranges.map(([a, b]) => text.slice(a, b)).join(''), text);
    for (const [a, b] of ranges) assert.ok(b > a && b - a <= 58, `${lesson.id} line of ${b - a}`);
  }
});

test('key drills fill every screen of tiles, and lines of words are even', () => {
  for (const lesson of LESSONS) {
    for (const { text, tiles } of lessonParts(lesson)) {
      if (!tiles || !lesson.known.includes(' ')) continue;
      for (const [a, b] of layoutText(text, TILES)) {
        assert.ok(b - a === TILES || (b === text.length && b - a === TILES - 1), `${lesson.id}: "${text.slice(a, b)}"`);
      }
    }
  }
  const text = 'login login login Add Add Add page. page. page. empty. empty. empty.';
  const lines = layoutText(text, 38, true).map(([a, b]) => text.slice(a, b).trim());
  assert.deepEqual(lines, ['login login login Add Add Add', 'page. page. page. empty. empty. empty.']);
});

test('practice can be typed, changes each round and stays within the learned keys', () => {
  const input = { round: 0, pace: 30, goal: 60, weak: ['q', ';'], pairs: [], known: ALL_CHARS };
  for (const id of PRACTICE_IDS) {
    const text = (round: number) => practiceLesson(id, { ...input, round }).parts!.map((p) => p.text).join(' ');
    assert.notEqual(text(0), text(1), id);
    for (const c of text(0)) assert.ok(strokeFor(c), `${id}: ${c}`);
  }
  const keys = practiceLesson('keys', input).parts![0].text;
  assert.ok(keys.includes('qqq') && keys.includes(';;;'));
  assert.ok(practiceLesson('check', input).parts![0].text.length > 1200, 'enough text for a fast minute');

  const known = 'asdfghjkl;eiruty ';
  for (const id of ['keys', 'words', 'pairs'] as const) {
    for (const p of practiceLesson(id, { ...input, weak: [], known }).parts!) {
      assert.ok([...p.text].every((c) => known.includes(c)), `${id}: ${p.text}`);
    }
  }
});

test('a timed check counts what was typed in the time, including pauses', () => {
  const run = typeAll('abcde '.repeat(50), 100);
  assert.equal(scoreRuns([run], 60, 60).wpm, 60);
});

test('speed and accuracy cover every part of a lesson', () => {
  const score = scoreRuns([typeAll('a'.repeat(31), 200), typeAll('b'.repeat(31), 200, [0])], 30);
  assert.deepEqual(score, { accuracy: 98, wpm: 60, stars: 3, seconds: 12 });
});

test('the last step repeats missed words, and is left out after a clean run', () => {
  const part = { title: '', text: 'const user await' };
  assert.equal(fixPart([part], [typeAll(part.text, 200)]), null);
  assert.equal(fixPart([part], [typeAll(part.text, 200, [7])])!.text, 'user user user');
});

test('pairs are timed within a word, and slow ones are practised first', () => {
  const stats = pairStats(typeAll('the then', 100, [5]));
  assert.deepEqual(Object.keys(stats).sort(), ['en', 'he', 'th'], 'no pair across the space');
  assert.deepEqual(stats.th, { hits: 1, misses: 1, ms: 100, timed: 1 });
  assert.equal(stats.he.hits, 1, 'the key after a mistake is left out');

  const stat = (ms: number, timed: number) => ({ hits: timed, misses: 0, ms: ms * timed, timed });
  const pairs = { er: stat(100, 40), in: stat(100, 40), th: stat(200, 20), zz: stat(260, 5), qu: stat(900, 2) };
  assert.deepEqual(slowPairs(progress({ pairs })), ['th', 'zz'], 'costly first, and too few presses do not count');
  const { parts } = practiceLesson('pairs', { round: 0, pace: 30, goal: 60, weak: [], pairs: ['th'], known: ALL_CHARS });
  assert.match(parts![0].title, /slow one: "th"/);
  assert.equal(parts!.length, 4);
});

test('slow words are the clean ones below the average', () => {
  const text = 'start const while return async await fetch missed a-token-far-too-long-to-count';
  let run = startRun(text);
  let now = 0;
  for (const c of text) {
    const slow = run.pos >= 12 && run.pos < 17;
    now += slow ? 400 : 100;
    if (run.pos === 45) run = press(run, '§', now);
    run = press(run, c, now);
  }
  const { slowest, average } = wordSpeeds([run]);
  assert.deepEqual(slowest, [{ word: 'while', wpm: 30 }]);
  assert.ok(average > 60 && average < 120);
  assert.deepEqual(wordSpeeds([typeAll('one two three', 100)]).slowest, [], 'too few words to compare');
});

test('a higher goal carries the plan on', () => {
  const plan = Object.fromEntries(DAYS.flatMap((d, n) => d.steps.map((s, i) => [`${n + 1}.${i}`, s.kind === 'practice' ? s.rounds : 0])));
  const done = { lessons: Object.fromEntries(LESSONS.map((l) => [l.id, passed])), plan, checks: [{ day: '2027-01-07', wpm: 63, accuracy: 96 }] };
  assert.equal(nextStep(progress(done)), null);
  assert.equal(nextStep(progress({ ...done, goal: 80 }))?.day, 8);
});

test('weak keys are the missed ones and the slow letters', () => {
  const stat = (misses: number, ms: number) => ({ hits: 20 - misses, misses, ms: ms * 20, timed: 20 });
  const keys = { a: stat(0, 200), s: stat(0, 200), d: stat(0, 200), q: stat(0, 500), ';': stat(5, 200), '{': stat(0, 900) };
  assert.deepEqual(weakKeys(progress({ keys })).sort(), [';', 'q']);
  // Progress saved by the first version of the course has no timings.
  const old = { a: { hits: 10, misses: 5 } } as unknown as CourseProgress['keys'];
  assert.deepEqual(weakKeys(progress({ keys: old })), ['a']);
});

test('each plan day only uses keys taught by then', () => {
  let taught = ' ';
  for (const [i, day] of DAYS.entries()) {
    for (const step of day.steps) {
      if (step.kind !== 'lessons') continue;
      assert.ok(step.lessons.length > 0, step.title);
      for (const id of step.lessons) {
        const lesson = lessonById(id)!;
        taught += lesson.keys.join('');
        const unknown = [...new Set(lesson.text ?? lesson.use ?? '')].filter((c) => !taught.includes(c));
        assert.deepEqual(unknown, [], `day ${i + 1}, ${id}`);
      }
    }
  }
});

test('the plan can be followed from the first check to the goal', () => {
  let p = progress();
  let steps = 0;
  const days = new Set<number>();
  for (let next = nextStep(p); next && steps < 400; next = nextStep(p), steps++) {
    days.add(next.day);
    const before = p;
    const id = next.href.split('/').at(-1)!;
    if (next.step.kind === 'lessons') {
      p = { ...p, lessons: { ...p.lessons, [id]: passed } };
      assert.match(actionAfter(before, p, lessonById(id)!).label, /^(Next: |Day \d+ done)/);
    } else {
      const key = planStepFor(p, id)!;
      // Stays at 40 through day 8, so the plan has to add days.
      const wpm = next.day > 8 ? 61 : 40;
      p = {
        ...p,
        plan: { ...p.plan, [key]: (p.plan[key] ?? 0) + 1 },
        checks: id === 'check' ? [...p.checks, { day: '2027-01-01', wpm, accuracy: 97 }] : p.checks,
      };
    }
    assert.ok(next.day < 2 || [...practiceChars(p)].length > 12);
  }
  assert.equal(nextStep(p), null);
  assert.deepEqual([...days], [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('every library snippet can be typed and fits the screen', () => {
  const ids = LANGUAGES.flatMap((l) => l.snippets.map((s) => snippetKey(l, s)));
  assert.equal(new Set(ids).size, ids.length);
  for (const l of LANGUAGES) {
    assert.ok(l.snippets.length >= 4, l.id);
    for (const s of l.snippets) {
      const at = `${l.id}/${s.id}`;
      for (const c of s.text) assert.ok(c === '\n' || c === ' ' || ALL_CHARS.includes(c), `${at} has ${JSON.stringify(c)}`);
      for (const line of s.text.split('\n')) {
        assert.ok(line.length <= 66, `${at}: ${line}`);
        assert.equal(line, line.trimEnd(), at);
      }
      assert.ok(!s.text.startsWith(' '), at);
    }
  }
});

test('pasted code is cleaned into something typeable', () => {
  assert.equal(cleanCode('\r\n\tconst a = “hi”;\r\n\r\n\r\n\t\treturn a… // ☃\t \n\n'), 'const a = "hi";\n\n  return a... //');
  assert.equal(cleanCode(' \n\t\n☃'), '');
});

test('long code is cut into steps that keep every line', () => {
  const text = Array.from({ length: 47 }, (_, i) => (i % 9 === 8 ? '' : `${' '.repeat((i % 4) * 2)}line${i}();`)).join('\n');
  const parts = codeParts(text);
  assert.ok(parts.length >= 5);
  const typed = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);
  assert.deepEqual(parts.flatMap((p) => typed(p.text)), typed(text));
  for (const p of parts) assert.ok(p.text.trim() && p.text.split('\n').length <= 12);
});

test('indentation at the start of a text is skipped and not counted', () => {
  let run = startRun('  a');
  assert.equal(run.pos, 2);
  run = press(run, 'a', 0);
  assert.ok(isDone(run));
  assert.deepEqual(Object.keys(keyStats(run)), ['a']);
});

test('topics are open from the start and do not move the place in the course', () => {
  assert.equal(COURSE.length + TOPIC_STAGES.flatMap((s) => s.lessons).length, LESSONS.length);
  const topic = TOPIC_STAGES[0].lessons[3];
  assert.ok(isUnlocked(progress(), topic));
  assert.ok(!isUnlocked(progress(), COURSE[5]));
  assert.equal(currentLesson(progress({ lessons: { [topic.id]: passed } })).id, COURSE[0].id);
  assert.equal(currentLesson(progress({ lessons: { [COURSE[0].id]: passed } })).id, COURSE[1].id);
});

test('every shortcut can be pressed, and the browser does not take it first', () => {
  const event = (key: string, code: string, held: Partial<Press> = {}): Press => ({ key, code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...held });
  const named = /^(F\d+|Up|Down|Left|Right|Home|End|Enter|Esc|Tab|Backspace)$/;
  for (const set of SHORTCUT_SETS) {
    for (const shortcut of set.list) {
      for (const mac of [false, true]) {
        for (const { mods, key } of strokesOf(shortcut, set, mac)) {
          const at = `${set.id}: ${shortcut.does}`;
          assert.ok(named.test(key) || strokeFor(key.toLowerCase()) || strokeFor(key), at);
          assert.ok(mods.every((m) => ['Ctrl', 'Cmd', 'Alt', 'Shift'].includes(m)), at);
          if (mods.includes(mac ? 'Cmd' : 'Ctrl')) assert.ok(!['W', 'T', 'N', 'Q'].includes(key), at);
        }
      }
    }
  }
  const find = (id: string, does: string, mac = false) => {
    const set = SHORTCUT_SETS.find((s) => s.id === id)!;
    return strokesOf(set.list.find((s) => s.does === does)!, set, mac);
  };
  const [remove] = find('vscode-edit', 'Delete the line');
  assert.ok(matches(remove, event('K', 'KeyK', { ctrlKey: true, shiftKey: true })));
  assert.ok(!matches(remove, event('k', 'KeyK', { ctrlKey: true })));
  const [bracket] = find('vscode-move', 'Jump to the matching bracket');
  assert.ok(matches(bracket, event('|', 'Backslash', { ctrlKey: true, shiftKey: true })));
  const [bottom] = find('vim-move', 'Go to the bottom of the file');
  assert.ok(matches(bottom, event('G', 'KeyG', { shiftKey: true })));
  assert.ok(!matches(bottom, event('g', 'KeyG')));
  assert.equal(find('vim-edit', 'Save and quit').length, 4);
  assert.ok(matches(find('vscode-edit', 'Save the file', true)[0], event('s', 'KeyS', { metaKey: true })));
});

test('the start check sends people to the first part that is not comfortable yet', () => {
  const texts = placementLesson.parts!.map((p) => p.text);
  const runs = (ms: number[], wrong: number[][] = []) => texts.map((t, i) => typeAll(t, ms[i], wrong[i]));
  assert.equal(placement(runs([150, 150, 150, 150])), 'patterns');
  assert.equal(placement(runs([900, 150, 150, 150])), 'home-row');
  assert.equal(placement(runs([150, 150, 1500, 150])), 'numbers');
  const sloppy = Array.from({ length: 20 }, (_, i) => i);
  assert.equal(placement(runs([150, 150, 150, 150], [[], sloppy])), 'shift');
  for (const id of ['home-row', 'shift', 'numbers', 'symbols', 'patterns']) assert.ok(verdict(id).message && lessonById(verdict(id).next.href.split('/').at(-1)!), id);
});

test('word rain: the first letter picks a word, landing costs a life', () => {
  const play = (s: Rain, text: string) => [...text].reduce((g, char) => rain(g, { type: 'key', char }), s);
  let game = rain(newRain, { type: 'start' });
  game = rain(game, { type: 'spawn', words: ['list'], x: 0 });
  game = rain(game, { type: 'spawn', words: ['loop', 'map'], x: 0.5 });
  assert.deepEqual(game.drops.map((d) => d.text), ['list', 'map']);
  game = play(game, 'li');
  assert.equal(game.target, 1);
  // Keys go to the chosen word, so "m" is a mistake on "s" and not the start of "map".
  game = play(game, 'm');
  assert.deepEqual([game.target, game.slips, game.keys.s.misses], [1, 1, 1]);
  game = play(game, 'st');
  assert.deepEqual([game.cleared, game.target, game.chars], [1, null, 4]);
  game = rain(game, { type: 'land', id: 2 });
  game = rain(game, { type: 'land', id: 2 });
  assert.equal(game.lives, 2);
  for (const words of [['a b'], ['cd']]) game = rain(game, { type: 'spawn', words, x: 0 });
  for (const d of game.drops) game = rain(game, { type: 'land', id: d.id });
  assert.equal(game.phase, 'over');
  assert.ok(spawnDelay(40, 30) < spawnDelay(40, 0) && spawnDelay(20, 0) > spawnDelay(80, 0));
});

test('milestones', () => {
  assert.equal(new Set(MILESTONES.map((m) => m.id)).size, MILESTONES.length);
  assert.ok(MILESTONES.every((m) => m.goal > 0 && m.reached(progress()) === 0));
  assert.equal(longestStreak({ '2027-02-27': 1, '2027-02-28': 1, '2027-03-01': 1, '2027-03-05': 1 }), 3);
  assert.equal(longestStreak({}), 0);
  const check = (wpm: number, accuracy = 95) => progress({ checks: [{ day: '2027-01-01', wpm, accuracy }] });
  assert.deepEqual(newlyReached(check(29), check(46)).map((m) => m.id), ['wpm-30', 'wpm-45']);
  assert.deepEqual(newlyReached(check(29), check(70, 80)), []);
});

test('the daily piece changes every day and goes through the whole library', () => {
  const all = LANGUAGES.flatMap((l) => l.snippets).length;
  const seen = new Set(Array.from({ length: all }, (_, i) => pieceOfDay(new Date(2027, 0, 1 + i, 9)).snippet));
  assert.equal(seen.size, all);
  const tokens = codeTokens(100);
  assert.ok(tokens.length >= 100 && tokens.every((t) => t && !/\s/.test(t)));
});

test('every shortcut can be lit up on the keyboard picture', async () => {
  const { KEYS } = await import('../src/lib/course/keyboard.ts');
  const { SHORTCUT_SETS, codesOf, strokesOf } = await import('../src/lib/course/shortcuts.ts');
  const onBoard = new Set([
    ...KEYS.map((k) => k.code),
    ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`),
    'Escape', 'Insert', 'Home', 'PageUp', 'Delete', 'End', 'PageDown', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  ]);
  for (const set of SHORTCUT_SETS)
    for (const item of set.list)
      for (const mac of [false, true])
        for (const stroke of strokesOf(item, set, mac)) {
          const codes = codesOf(stroke);
          assert.ok(codes.length > 0, `${set.id}: ${item.does}`);
          for (const code of codes) assert.ok(onBoard.has(code), `${set.id}: ${item.does} needs ${code}`);
        }
});

test('seven days are compared with the seven before, and each finger is judged on its own keys', () => {
  const today = new Date(2027, 0, 20, 12);
  const check = (day: string, wpm: number, accuracy: number) => ({ day, wpm, accuracy });
  const p = progress({
    days: { '2027-01-20': 600, '2027-01-14': 60, '2027-01-13': 300 },
    checks: [check('2027-01-12', 30, 96), check('2027-01-15', 44, 70), check('2027-01-20', 38, 95)],
    keys: {
      a: { hits: 18, misses: 2, ms: 4000, timed: 20 },
      '!': { hits: 10, misses: 0, ms: 0, timed: 0 },
      j: { hits: 9, misses: 1, ms: 900, timed: 5 },
    },
  });
  assert.deepEqual(span(p, 7, 0, today), { seconds: 660, days: 2, best: 38 });
  assert.deepEqual(span(p, 7, 7, today), { seconds: 300, days: 1, best: 30 });
  const fingers = byFinger(p);
  assert.equal(fingers.length, 8);
  assert.deepEqual(fingers[0].finger, 'left-pinky');
  assert.equal(fingers[0].presses, 30);
  assert.equal(Math.round(fingers[0].missed * 10), 67);
  assert.equal(fingers[0].ms, 200);
  assert.deepEqual([fingers[4].missed, fingers[4].ms], [10, 0]);
});

test('the finger guide explains every key, and known keys can be left blank', () => {
  for (const c of [...ALL_CHARS, '\n']) assert.match(reachOf(strokeFor(c)!.key), /^(Reach|This is|It rests)/, c);
  const reach = (c: string) => reachOf(strokeFor(c)!.key);
  assert.equal(reach('k'), 'This is where it rests.');
  assert.equal(reach('g'), 'Reach sideways from F, towards the middle.');
  assert.equal(reach("'"), 'Reach sideways from the semicolon, away from the middle.');
  assert.equal(reach('5'), 'Reach two rows up from F, then come back.');
  assert.equal(reach('m'), 'Reach one row down from J, then come back.');
  const stat = (hits: number, misses: number) => ({ hits, misses, ms: 0, timed: 0 });
  assert.deepEqual([...mastered(progress({ keys: { a: stat(60, 2), b: stat(60, 9), c: stat(12, 0) } }))], ['a']);
});

test('every topic ends with a check that changes each time', () => {
  for (const stage of TOPIC_STAGES) {
    const last = stage.lessons.at(-1)!;
    assert.equal(last.kind, 'check');
    const texts = [0, 1, 2].map((attempt) => lessonParts(last, attempt)[0].text);
    assert.equal(new Set(texts).size, 3, stage.id);
    for (const text of texts) assert.ok(text.length >= 120 && text.length <= 480, `${stage.id}: ${text.length}`);
  }
});
