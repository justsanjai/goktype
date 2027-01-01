import { WORD_POOL } from './words.ts';

export type LessonKind = 'intro' | 'drill' | 'words' | 'text' | 'code' | 'check';

export interface Lesson {
  id: string;
  /** Position in the whole course, starting at 1. */
  number: number;
  stageId: string;
  title: string;
  kind: LessonKind;
  /** Characters this lesson introduces or focuses on. */
  keys: string[];
  /** Every character taught up to and including this lesson. */
  known: string;
  tip: string;
  goalWpm: number;
  /** Fixed text, for lessons that are not generated from the keys. */
  text?: string;
  /** Language shown on code lessons. */
  lang?: string;
}

export interface Stage {
  id: string;
  title: string;
  summary: string;
  lessons: Lesson[];
}

interface Draft {
  title: string;
  kind: LessonKind;
  keys?: string;
  tip: string;
  goalWpm?: number;
  text?: string;
  lang?: string;
}

interface StageDraft {
  id: string;
  title: string;
  summary: string;
  goalWpm: number;
  lessons: Draft[];
}

// ── Draft helpers ──────────────────────────────────────────────

const pair = (keys: string) => keys.split('').join(' and ');

const intro = (keys: string, tip: string, title = pair(keys)): Draft => ({ title, kind: 'intro', keys, tip });

const words = (keys: string, title = `Words with ${pair(keys)}`): Draft => ({
  title,
  kind: 'words',
  keys,
  tip: 'Return each finger to its home key before the next reach.',
});

const code = (lang: string, title: string, lines: string[], tip = 'Indentation is added for you after Enter.'): Draft => ({
  title,
  kind: 'code',
  lang,
  tip,
  text: lines.join('\n'),
});

const text = (title: string, tip: string, body: string): Draft => ({ title, kind: 'text', tip, text: body });

const check = (title: string, body?: string, goalWpm?: number): Draft => ({
  title,
  kind: 'check',
  tip: 'A mix of everything so far. Accuracy first, speed second.',
  text: body,
  goalWpm,
});

// ── The course ─────────────────────────────────────────────────

const DRAFTS: StageDraft[] = [
  {
    id: 'home-row',
    title: 'Home row',
    summary: 'Where your fingers rest. Every other key is a short reach from here.',
    goalWpm: 10,
    lessons: [
      intro('fj', 'Feel for the small bumps on F and J. They tell your index fingers where home is without looking.'),
      intro(' ', 'Tap the space bar with your right thumb. Your other fingers stay on the home row.', 'Space bar'),
      intro('dk', 'D and K belong to your middle fingers.'),
      { title: 'Index and middle', kind: 'drill', keys: 'fjdk', tip: 'Keep your eyes on the screen, not on your hands.' },
      intro('sl', 'S and L belong to your ring fingers.'),
      intro('a;', 'A and the semicolon belong to your little fingers. You will end a lot of lines with that semicolon.'),
      { title: 'All eight fingers', kind: 'drill', keys: 'asdfjkl;', tip: 'Press lightly. Only one finger should move at a time.' },
      intro('gh', 'Reach inwards with your index fingers, then return to F and J.'),
      words('asdfghjkl', 'First real words'),
      check('Home row check'),
    ],
  },
  {
    id: 'top-row',
    title: 'Top row',
    summary: 'Reach up and come back. By the end you can type half the words in a codebase.',
    goalWpm: 14,
    lessons: [
      intro('ei', 'Reach up with your middle fingers: E from D, I from K.'),
      words('ei'),
      intro('ru', 'Reach up with your index fingers: R from F, U from J.'),
      words('ru'),
      intro('ty', 'These are the longest index finger reaches on this row. Let your hand move a little.'),
      words('ty'),
      intro('wo', 'Reach up with your ring fingers: W from S, O from L.'),
      words('wo'),
      intro('qp', 'Reach up with your little fingers: Q from A, P from the semicolon.'),
      words('qp'),
      check('Top row check'),
    ],
  },
  {
    id: 'bottom-row',
    title: 'Bottom row',
    summary: 'Curl your fingers down to finish the alphabet, then type file names and paths.',
    goalWpm: 16,
    lessons: [
      intro('vm', 'Curl your index fingers down: V from F, M from J.'),
      words('vm'),
      intro('bn', 'B is a long reach for your left index finger. N is a short one for your right.'),
      words('bn'),
      intro('c,', 'Curl your middle fingers down: C from D, comma from K.'),
      words('c'),
      intro('x.', 'Curl your ring fingers down: X from S, full stop from L.'),
      words('x'),
      intro('z/', 'Curl your little fingers down: Z from A, slash from the semicolon.'),
      words('z'),
      text(
        'File paths',
        'Dots use your right ring finger and slashes use your right little finger.',
        'src/index.js lib/utils.py app/layout.tsx docs/setup.md ./build/main.css ../config/routes.rb assets/icons/close.svg'
      ),
      check('Full alphabet check'),
    ],
  },
  {
    id: 'shift',
    title: 'Shift and punctuation',
    summary: 'Capitals, quotes and questions, practised on commit messages and code comments.',
    goalWpm: 18,
    lessons: [
      intro('JKLUIOPMNHY', 'Hold the left Shift with your left little finger while your right hand types the letter.', 'Left Shift'),
      intro('ASDFGERTWQCVBXZ', 'Hold the right Shift with your right little finger while your left hand types the letter.', 'Right Shift'),
      text(
        'Names you will type a lot',
        'Use the Shift on the opposite side from the letter.',
        'React Node Python Linux Docker Swift Kotlin Ruby Java Rust Git Vue Azure Xcode Postgres Ubuntu'
      ),
      intro('\'"', 'Both quotes are one key to the right of the semicolon. Add left Shift for the double quote.', 'Quotes'),
      intro(':?!', 'Colon and question mark are Shift with your right little finger. The exclamation mark is Shift and 1.', 'Colon, ? and !'),
      text(
        'Commit messages',
        'Start with a capital and a verb. Keep it short.',
        'Add login form. Fix crash when the list is empty. Remove unused imports. Update the docs for the new search page.'
      ),
      text(
        'Code review',
        'Keep a steady rhythm through the punctuation.',
        'Looks good! Could we rename this? "Data" says very little. What happens if the user isn\'t signed in? Note: the test still fails.'
      ),
      check(
        'Shift check',
        'Why does the build fail? The "Deploy" job can\'t find the config file. Fix: copy it before the tests run. Thanks, Maya!'
      ),
    ],
  },
  {
    id: 'numbers',
    title: 'Numbers',
    summary: 'Ports, versions, dates and status codes, typed without looking down.',
    goalWpm: 16,
    lessons: [
      intro('47', 'Reach two rows up with your index fingers: 4 from F, 7 from J.'),
      intro('56', 'Still your index fingers, leaning inwards: 5 on the left hand, 6 on the right.'),
      intro('38', 'Middle fingers: 3 from D, 8 from K.'),
      intro('29', 'Ring fingers: 2 from S, 9 from L.'),
      intro('10', 'Little fingers: 1 from A, 0 from the semicolon.'),
      { title: 'All ten digits', kind: 'drill', keys: '1234567890', tip: 'Let your whole hand move up slightly, then settle back on the home row.' },
      intro('-', 'The hyphen is one key right of 0, with your right little finger.', 'Hyphen'),
      text(
        'Ports and status codes',
        'Try to see each number as one shape, not separate digits.',
        'port 3000 port 8080 port 5432 port 443 status 200 status 301 status 404 status 500 status 503 timeout 1500'
      ),
      text(
        'Versions and dates',
        'The dots and hyphens are where most mistakes happen. Slow down there.',
        'v1.0.0 v2.14.3 v16.4.0 node 22.18.0 python 3.13.1 2027-01-15 2026-09-30 10:45:07 23:59:59 127.0.0.1:8000'
      ),
      check(
        'Numbers check',
        'Release 4.12.0 went out on 2026-11-08 at 17:35. It fixed 29 bugs, cut load time from 860 to 140 ms, and moved the API to port 7001.'
      ),
    ],
  },
  {
    id: 'symbols',
    title: 'Code symbols',
    summary: 'The keys ordinary typing courses skip, and the ones that slow most developers down.',
    goalWpm: 16,
    lessons: [
      intro('()', 'Hold left Shift. The opening bracket is your ring finger on 9, the closing one your little finger on 0.', 'Parentheses'),
      intro('[]', 'No Shift needed. Both are your right little finger, just past P.', 'Square brackets'),
      intro('{}', 'The same keys as square brackets, with left Shift held.', 'Curly braces'),
      text(
        'Brackets together',
        'Type the opening and closing brackets as one movement.',
        'run() get(id) list[0] items[i] {} [] {id: 7} [1, 2, 3] map[key] call(fn(x)) {a: [1, 2]} (a, b) rows[0][1]'
      ),
      intro('=+', 'Your right little finger, two keys right of 0. Add left Shift for the plus.', 'Equals and plus'),
      intro('_', 'The hyphen key with left Shift held.', 'Underscore'),
      intro('<>', 'Left Shift with comma for less than, and with full stop for greater than.', 'Angle brackets'),
      text(
        'Assign and compare',
        'Put a space on each side of an operator.',
        'x = 1; y += 2; a == b; a >= 10; b <= 20; i < n; total = a + b; max_size = 64; is_open = a > b; i = i + 1;'
      ),
      intro('&|', 'Ampersand is Shift and 7. The pipe is Shift and the key above Enter.', 'And, or, pipe'),
      intro('*%', 'Star is left Shift and 8. Percent is right Shift and 5.', 'Star and percent'),
      intro('@#', 'Right Shift with 2 for the at sign, and with 3 for the hash.', 'At and hash'),
      intro('$^', 'Right Shift and 4 for the dollar. Left Shift and 6 for the caret.', 'Dollar and caret'),
      intro('`~', 'Top left corner, with your left little finger. Add right Shift for the tilde.', 'Backtick and tilde'),
      intro('\\', 'The key above Enter, with your right little finger.', 'Backslash'),
      text(
        'Symbols in the wild',
        'These reaches feel odd at first. Slow and exact beats fast and wrong.',
        '#fff #2457e6 $HOME ~/code @media a && b a || b ls | wc 100% 2 * 8 `npm` C:\\temp user@host ^1.4.0 \\n $5 & #42'
      ),
      check(
        'Symbols check',
        'if (a[0] >= 10 && b != null) { x += 1; } y = (a | b) & 7; z = {id: n % 2}; path = `${HOME}/src`; tag = "#new"; v = ~x ^ 3;'
      ),
    ],
  },
  {
    id: 'patterns',
    title: 'Developer patterns',
    summary: 'Naming styles, operators and line breaks: the small moves that make up real code.',
    goalWpm: 20,
    lessons: [
      {
        title: 'Enter and new lines',
        kind: 'code',
        keys: '\n',
        lang: 'JavaScript',
        tip: 'Press Enter with your right little finger at the end of each line. Indentation is added for you.',
        text: ['let a = 1;', 'let b = 2;', 'let sum = a + b;', 'print(sum);'].join('\n'),
      },
      text(
        'camelCase and PascalCase',
        'Tap Shift only for the one letter, then let go.',
        'userName itemCount isLoading onClick getUserById parseJson handleSubmit UserProfile HttpClient EventEmitter maxRetryCount'
      ),
      text(
        'snake_case and CONSTANTS',
        'For a run of capitals, hold the Shift opposite each letter, or switch hands as you go.',
        'user_name created_at is_active get_user_by_id parse_json MAX_SIZE API_KEY NODE_ENV DEFAULT_PORT retry_count BASE_URL'
      ),
      text(
        'kebab-case and flags',
        'The hyphen is a long reach. Come straight back to the semicolon.',
        'user-profile nav-bar font-size max-width --watch --save-dev -rf --no-cache main-content date-picker --port=3000 -la'
      ),
      text(
        'Arrows and comparisons',
        'Learn each operator as one quick roll, not separate keys.',
        '=> -> === !== >= <= == != (a) => a (x, y) => x + y a === b c !== d ptr->next i >= 0 fn() -> int n <= max'
      ),
      text(
        'Logic and shortcuts',
        'Double symbols are one finger tapping twice.',
        'a && b a || b a ?? b user?.name i++ n-- x += 1 y -= 2 !done ok ? 1 : 0 a && !b list?.[0] ...args **kwargs'
      ),
      text(
        'Strings and templates',
        'Type both quotes first in your head, then fill the middle.',
        '"hello" \'world\' `id: ${id}` "user/" + name f"{count} items" `/api/${v}/users` "line\\n" \'it\\\'s\' r"\\d+" "a, b"'
      ),
      code('Comments', 'Comments in every language', [
        '// TODO: handle the empty case',
        '/* Keep in sync with schema.sql */',
        '# Retry up to 3 times',
        '-- Only active users',
        '<!-- Main navigation -->',
      ]),
      {
        ...check('Patterns check'),
        text: [
          'const maxRetry = 3;',
          'const url = `${BASE_URL}/users?page=1`;',
          'if (!res.ok && retry_count < maxRetry) {',
          '  return load(user?.id ?? "guest");',
          '}',
        ].join('\n'),
      },
    ],
  },
  {
    id: 'real-code',
    title: 'Real code',
    summary: 'Short, complete snippets in the languages and tools you work with.',
    goalWpm: 25,
    lessons: [
      code('JavaScript', 'JavaScript functions', [
        'function greet(name) {',
        '  if (!name) return "Hello!";',
        '  return `Hello, ${name}!`;',
        '}',
        '',
        'console.log(greet("Ada"));',
      ]),
      code('JavaScript', 'JavaScript arrays', [
        'const prices = [12, 40, 7, 25];',
        'const total = prices',
        '  .filter((p) => p > 10)',
        '  .map((p) => p * 1.2)',
        '  .reduce((sum, p) => sum + p, 0);',
      ]),
      code('TypeScript', 'TypeScript types', [
        'interface User {',
        '  id: number;',
        '  name: string;',
        '  tags?: string[];',
        '}',
        '',
        'type Result<T> = { ok: true; data: T } | { ok: false };',
      ]),
      code('TypeScript', 'Async and fetch', [
        'async function loadUser(id: number): Promise<User> {',
        '  const res = await fetch(`/api/users/${id}`);',
        '  if (!res.ok) {',
        '    throw new Error(`Failed: ${res.status}`);',
        '  }',
        '  return res.json();',
        '}',
      ]),
      code('React', 'React component', [
        'export function Counter() {',
        '  const [count, setCount] = useState(0);',
        '  return (',
        '    <button onClick={() => setCount(count + 1)}>',
        '      Clicked {count} times',
        '    </button>',
        '  );',
        '}',
      ]),
      code('Python', 'Python functions', [
        'def average(values):',
        '    if not values:',
        '        return 0',
        '    return sum(values) / len(values)',
        '',
        'print(average([4, 8, 15]))',
      ]),
      code('Python', 'Python classes', [
        'class Account:',
        '    def __init__(self, owner, balance=0):',
        '        self.owner = owner',
        '        self.balance = balance',
        '',
        '    def deposit(self, amount):',
        '        self.balance += amount',
      ]),
      code('Java', 'Java class', [
        'public class Main {',
        '    public static void main(String[] args) {',
        '        for (int i = 0; i < 3; i++) {',
        '            System.out.println("Line " + i);',
        '        }',
        '    }',
        '}',
      ]),
      code('Go', 'Go error handling', [
        'func readConfig(path string) ([]byte, error) {',
        '    data, err := os.ReadFile(path)',
        '    if err != nil {',
        '        return nil, fmt.Errorf("read: %w", err)',
        '    }',
        '    return data, nil',
        '}',
      ]),
      code('Rust', 'Rust match', [
        'fn describe(n: i32) -> &\'static str {',
        '    match n {',
        '        0 => "zero",',
        '        x if x < 0 => "negative",',
        '        _ => "positive",',
        '    }',
        '}',
      ]),
      code('HTML', 'HTML form', [
        '<form action="/login" method="post">',
        '  <label for="email">Email</label>',
        '  <input id="email" type="email" required />',
        '  <button type="submit">Sign in</button>',
        '</form>',
      ]),
      code('CSS', 'CSS layout', [
        '.card-grid {',
        '  display: grid;',
        '  grid-template-columns: repeat(3, 1fr);',
        '  gap: 1.5rem;',
        '}',
        '',
        '.card:hover { transform: translateY(-2px); }',
      ]),
      code('JSON', 'JSON config', [
        '{',
        '  "name": "my-app",',
        '  "version": "1.2.0",',
        '  "private": true,',
        '  "scripts": { "dev": "vite", "test": "vitest" }',
        '}',
      ]),
      code('SQL', 'SQL queries', [
        'SELECT u.name, COUNT(o.id) AS orders',
        'FROM users u',
        'JOIN orders o ON o.user_id = u.id',
        'WHERE o.created_at >= \'2027-01-01\'',
        'GROUP BY u.name',
        'HAVING COUNT(o.id) > 5;',
      ]),
      code('Git', 'Git workflow', [
        'git switch -c fix/login-error',
        'git add src/login.ts',
        'git commit -m "Fix login error message"',
        'git push -u origin fix/login-error',
        'git log --oneline -5',
      ]),
      code('Shell', 'Terminal commands', [
        'mkdir -p src/components && cd src',
        'grep -rn "TODO" . | head -20',
        'curl -s http://localhost:3000/health',
        'docker run --rm -p 8080:80 nginx',
        'export NODE_ENV=production',
      ]),
      code('YAML', 'Docker Compose', [
        'services:',
        '  web:',
        '    build: .',
        '    ports:',
        '      - "3000:3000"',
        '  db:',
        '    image: postgres:17',
      ]),
      code('Regex', 'Regular expressions', [
        '^\\d{4}-\\d{2}-\\d{2}$',
        '^[a-z0-9_-]{3,16}$',
        '(https?):\\/\\/([^\\/]+)',
        '\\b(TODO|FIXME)\\b',
        '^\\s*#.*$',
      ]),
    ],
  },
  {
    id: 'speed',
    title: 'Build your speed',
    summary: 'Longer pieces with a rising goal. Repeat each one until the speed feels easy.',
    goalWpm: 30,
    lessons: [
      check(
        'Sprint to 30',
        'Good code is read far more often than it is written. Choose clear names, keep functions short, and delete what you no longer need. The next person to open this file may well be you.',
        30
      ),
      check(
        'Code sprint to 30',
        [
          'export function debounce(fn, wait = 200) {',
          '  let timer = null;',
          '  return (...args) => {',
          '    clearTimeout(timer);',
          '    timer = setTimeout(() => fn(...args), wait);',
          '  };',
          '}',
        ].join('\n'),
        30
      ),
      check(
        'Sprint to 40',
        'When a test fails, read the message before you touch the code. It usually names the file, the line and the value it did not expect. Make one change at a time, run the test again, and write down what you learned.',
        40
      ),
      check(
        'Code sprint to 40',
        [
          'def group_by(items, key):',
          '    groups = {}',
          '    for item in items:',
          '        name = key(item)',
          '        groups.setdefault(name, []).append(item)',
          '    return groups',
          '',
          'by_role = group_by(users, lambda u: u["role"])',
        ].join('\n'),
        40
      ),
      check(
        'Sprint to 50',
        'Ship the smallest useful version first. A feature that ten people use today will teach you more than a perfect one still waiting on a branch. Measure what happens, fix what hurts, and then decide what to build next.',
        50
      ),
      check(
        'Code sprint to 50',
        [
          'app.get("/api/posts/:id", async (req, res) => {',
          '  const id = Number(req.params.id);',
          '  const post = await db.posts.find({ id });',
          '  if (!post) {',
          '    return res.status(404).json({ error: "Not found" });',
          '  }',
          '  res.json(post);',
          '});',
        ].join('\n'),
        50
      ),
      check(
        'Final: 60 words a minute',
        'You started with two keys and a pair of small bumps. Now your hands know where every bracket, quote and semicolon lives, so your eyes can stay on the problem. Keep practising a few minutes a day, and let the keyboard disappear.',
        60
      ),
    ],
  },
];

function buildCourse(): Stage[] {
  let known = '';
  let number = 0;
  return DRAFTS.map((stage) => ({
    id: stage.id,
    title: stage.title,
    summary: stage.summary,
    lessons: stage.lessons.map((draft, i) => {
      for (const c of draft.keys ?? '') if (!known.includes(c)) known += c;
      number++;
      return {
        // Keyed by stage and position so that retitling a lesson keeps saved progress.
        id: `${stage.id}-${i + 1}`,
        number,
        stageId: stage.id,
        title: draft.title,
        kind: draft.kind,
        keys: (draft.keys ?? '').split(''),
        known,
        tip: draft.tip,
        goalWpm: draft.goalWpm ?? stage.goalWpm,
        text: draft.text,
        lang: draft.lang,
      };
    }),
  }));
}

export const STAGES: Stage[] = buildCourse();
export const LESSONS: Lesson[] = STAGES.flatMap((s) => s.lessons);
export const ALL_CHARS = LESSONS[LESSONS.length - 1].known;

export const lessonById = (id: string): Lesson | undefined => LESSONS.find((l) => l.id === id);
export const nextLesson = (lesson: Lesson): Lesson | undefined => LESSONS[lesson.number];

// ── Text generation ────────────────────────────────────────────

/** Small seeded generator, so a lesson reads the same on the server and in the browser. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Random = () => number;
const pick = <T>(list: readonly T[] | string, rnd: Random) => list[Math.floor(rnd() * list.length)] as T;

function introText(keys: string[], known: string, rnd: Random): string {
  if (keys[0] === ' ') return 'f j f j ff jj fj jf f jj ff j';
  if (!known.includes(' ')) return 'fffjjjfjfjffjjjfjf';
  if (keys.length === 1) {
    const k = keys[0];
    const mates = 'asdfjkl;';
    return Array.from({ length: 10 }, (_, i) => (i % 3 === 0 ? k.repeat(3) : pick<string>(mates, rnd) + k + pick<string>(mates, rnd))).join(' ');
  }
  if (keys.length === 2) {
    const [a, b] = keys;
    return [a + a + a, b + b + b, a + b + a, b + a + b, a + a + b, b + b + a, a + b, b + a, a + b + b, b + a + a].join(' ');
  }
  if (keys.length === 3) {
    const [a, b, c] = keys;
    return [a + a + a, b + b + b, c + c + c, a + b + c, c + b + a, b + a + c, a + c + b, c + a + b].join(' ');
  }
  // Shift lessons: a capital followed by lowercase home keys, so Shift is tapped rather than held down.
  return keys.map((k) => k + pick<string>('asdf', rnd) + pick<string>('jkl', rnd)).join(' ');
}

const drillText = (keys: string[], rnd: Random): string =>
  Array.from({ length: 14 }, () => {
    let group = '';
    const size = 3 + Math.floor(rnd() * 2);
    while (group.length < size) {
      const c = pick(keys, rnd);
      if (!group.endsWith(c + c)) group += c;
    }
    return group;
  }).join(' ');

export function wordsFor(focus: string[], known: string): string[] {
  const typeable = WORD_POOL.filter((w) => [...w].every((c) => known.includes(c)));
  return typeable.filter((w) => focus.some((k) => w.includes(k)));
}

function pickWords(pool: string[], count: number, rnd: Random): string {
  const out: string[] = [];
  let bag: string[] = [];
  while (out.length < count) {
    if (!bag.length) bag = [...pool];
    out.push(bag.splice(Math.floor(rnd() * bag.length), 1)[0]);
  }
  return out.join(' ');
}

/** The text to type. `attempt` changes generated lessons so a repeat is not word-for-word the same. */
export function lessonText(lesson: Lesson, attempt = 0): string {
  if (lesson.text) return lesson.text;
  const rnd = seeded(`${lesson.id}:${attempt}`);
  if (lesson.kind === 'intro') return introText(lesson.keys, lesson.known, rnd);
  if (lesson.kind === 'drill') return drillText(lesson.keys, rnd);
  const stageKeys = STAGES.find((s) => s.id === lesson.stageId)?.lessons.flatMap((l) => l.keys) ?? [];
  const focus = lesson.keys.length ? lesson.keys : stageKeys;
  return pickWords(wordsFor(focus, lesson.known), lesson.kind === 'check' ? 24 : 16, rnd);
}

/** A practice lesson built around the keys someone misses most. */
export function reviewLesson(weakKeys: string[], attempt: number): Lesson {
  const rnd = seeded(`review:${weakKeys.join('')}:${attempt}`);
  const drills = weakKeys.flatMap((k) => [k + k + k, pick<string>('asdf', rnd) + k + pick<string>('jkl;', rnd)]);
  const pool = wordsFor(
    weakKeys.filter((k) => /[a-z]/.test(k)),
    ALL_CHARS
  );
  return {
    id: 'review',
    number: 0,
    stageId: 'review',
    title: 'Practise your weak keys',
    kind: 'drill',
    keys: weakKeys,
    known: ALL_CHARS,
    tip: 'Go slowly enough to get every key right the first time.',
    goalWpm: 20,
    text: [drills.join(' '), pool.length ? pickWords(pool, 12, rnd) : drills.reverse().join(' ')].join(' '),
  };
}

/** Lessons shown as large tiles, one short group at a time. */
export const usesTiles = (lesson: Lesson): boolean => lesson.kind === 'intro' || lesson.kind === 'drill';

/** Split text into [start, end) ranges: screens of tiles, wrapped prose, or lines of code. */
export function layoutText(body: string, width: number): [number, number][] {
  const out: [number, number][] = [];
  if (body.includes('\n')) {
    let start = 0;
    for (const line of body.split('\n')) {
      out.push([start, Math.min(body.length, start + line.length + 1)]);
      start += line.length + 1;
    }
    return out;
  }
  let start = 0;
  while (start < body.length) {
    let end = Math.min(body.length, start + width);
    if (end < body.length) {
      const space = body.lastIndexOf(' ', end - 1);
      if (space > start) end = space + 1;
    }
    out.push([start, end]);
    start = end;
  }
  return out;
}
