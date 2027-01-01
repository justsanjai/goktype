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

- **Step by step:** each lesson moves from the new keys on their own, to reaches, to mixed keys, to real words or code. A last step repeats the words you missed or paused on.
- **Lifelike hands:** 3D hands bend at every joint to put the right fingertip on the next key, and the opposite little finger holds Shift. Choose from four skin tones. You can hide the hands or the keyboard once you no longer need them.
- **Stars:** one for passing (85% accuracy), two for 95% accuracy, three for also reaching the speed goal. Passing opens the next lesson.
- **Skip ahead:** choose "Start here" on any stage.
- **Progress:** a map of the keys you miss, a day streak, and the keys you are slowest on.

## The 7-day plan

A daily route towards 60 words a minute, for developers: letters on days 1 to 3, quotes, numbers and brackets on day 4, operators and naming styles on day 5, real code on day 6, and speed on day 7. A one-minute check measures your speed on day 1 and at the end of every day from day 3. If you are below 60 after day 7, the plan adds days until you reach it.

The practice rounds are new each time and can be used on their own:

- **Your slow and missed keys:** built from your own accuracy and timing.
- **Letter pairs**, **keywords and common words**, **symbol combos**, **sentence sprints** and **code sprints:** an amber marker moves a little faster than your last check, for you to stay ahead of.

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

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and three.js. There is no backend: settings, lesson progress, results and personal bests are saved in `localStorage`.

| Path | What's there |
| --- | --- |
| `src/lib/course/curriculum.ts` | Stages and lessons |
| `src/lib/course/parts.ts` | The steps of a lesson and the text they generate |
| `src/lib/course/practice.ts` | Practice rounds: slow keys, words, symbols, sprints and the one-minute check |
| `src/lib/course/plan.ts` | The 7-day plan |
| `src/lib/course/engine.ts` | Lesson typing rules, scoring and stars |
| `src/lib/course/progress.ts` | Saved progress, unlocking and weak keys |
| `src/components/course/KeyboardHands.tsx` | On-screen keyboard |
| `src/lib/hands/` | 3D hands: joint movement (`rig.ts`), skin (`skin.ts`) and drawing (`scene.ts`) |
| `src/components/course/LessonPlayer.tsx` | The lesson screen |
| `src/components/TypingArea.tsx` | The typing test |
| `src/lib/sound/` | Sound playback |
| `src/lib/constants/` | Test word lists and themes |
| `src/lib/storage/` | Saved settings and test results |

## Credits

The hand model comes from [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles) (MIT licence, see `public/models/LICENSE.md`).

## Author

Made by [Sanjai Gandhi](https://github.com/justsanjai).
