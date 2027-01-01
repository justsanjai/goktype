# goktype

A free touch typing course for developers. Start with two keys, follow the hands on the on-screen keyboard, and work up to brackets, operators and real code.

**[Try it at typing.gokgok.in](https://typing.gokgok.in)**: no account needed, and your progress stays in your browser.

[![A goktype lesson on curly braces, with both little fingers reaching for Shift and the bracket key](docs/screenshot.png)](https://typing.gokgok.in)

## The course

101 lessons in nine stages:

1. Home row
2. Top row
3. Bottom row
4. Shift and punctuation
5. Numbers
6. Code symbols
7. Developer patterns: naming styles, operators, strings and comments
8. Real code: JavaScript, TypeScript, React, Python, Java, Go, Rust, HTML, CSS, JSON, SQL, Git, shell, YAML and regular expressions
9. Speed, from 30 to 60 words a minute

- **Moving hands:** the finger for the next key travels to it, and the opposite little finger holds Shift. You can hide the hands or the keyboard once you no longer need them.
- **Stars:** one for passing (85% accuracy), two for 95% accuracy, three for also reaching the speed goal. Passing opens the next lesson.
- **Skip ahead:** choose "Start here" on any stage.
- **Progress:** a map of the keys you miss, a day streak, and a practice lesson built from your weak keys.

## The typing test

Time, words, quotes and zen modes, with WPM, raw WPM, accuracy, consistency, a second-by-second graph, personal bests and JSON export. Keyboard and hands are optional here too.

| Key | Action |
| --- | --- |
| `Tab` | Restart the test |
| `Esc` | Reset the test, or finish a zen session |
| `Ctrl` + `Backspace` | Delete a word |
| `Tab` or `Enter` on the results screen | Start the next test |

Both share six key sounds and 16 themes, light and dark.

## Run it locally

You need Node.js 20.9 or later.

```bash
git clone https://github.com/justsanjai/goktype.git
cd goktype
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000).

`npm test` checks the lesson content and scoring. It needs Node.js 22.18 or later.

## How it's built

Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4. There is no backend: settings, lesson progress, results and personal bests are saved in `localStorage`.

| Path | What's there |
| --- | --- |
| `src/lib/course/curriculum.ts` | Stages, lessons and the text they generate |
| `src/lib/course/engine.ts` | Lesson typing rules, scoring and stars |
| `src/lib/course/progress.ts` | Saved progress, unlocking and weak keys |
| `src/components/course/KeyboardHands.tsx` | Keyboard and animated hands |
| `src/components/course/LessonPlayer.tsx` | The lesson screen |
| `src/components/TypingArea.tsx` | The typing test |
| `src/lib/sound/` | Sound playback |
| `src/lib/constants/` | Test word lists and themes |
| `src/lib/storage/` | Saved settings and test results |

## Author

Made by [Sanjai Gandhi](https://github.com/justsanjai).
