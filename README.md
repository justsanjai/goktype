# Hexis

A free touch typing course for developers. Start with two keys, follow the hands on the on-screen keyboard, and work up to brackets, operators and real code.

**[Try it at typing.gokgok.in](https://typing.gokgok.in)**: no account needed, and your progress stays in your browser.

[![The Hexis home page: a keyboard and two hands typing a line of code](docs/screenshot.png)](https://typing.gokgok.in)

## The course

159 lessons. The course has nine stages, each opening after the one before it:

1. Home row
2. Top row
3. Bottom row
4. Shift and punctuation
5. Numbers
6. Code symbols
7. Developer patterns: naming styles, operators, strings and comments
8. Real code, in 15 languages and tools
9. Speed, from 30 to 60 words a minute

Thirteen topics are open from the start: terminal, Git, web pages, data and APIs, algorithms, interview problems, React, TypeScript types, testing, regular expressions, AI with Python, deploying, and writing at work.

- **Step by step:** each lesson moves from the new keys on their own, to reaches, to mixed keys, to real words or code. A last step repeats the words you missed or paused on.
- **Lifelike hands:** 3D hands bend at every joint to put the right fingertip on the next key, and the opposite little finger holds Shift. Choose from four skin tones. You can hide the hands or the keyboard once you no longer need them.
- **Which finger?** [Press any key](https://typing.gokgok.in/fingers) and watch the hand that takes it. In lessons, you can choose to blank the keys you already know.
- **Stars:** one for passing (85% accuracy), two for 95% accuracy, three for also reaching the speed goal. Passing opens the next lesson.
- **Results:** the words that were slower than your average, and a keyboard that shows which keys you missed.
- **Skip ahead:** choose "Start here" on any stage, or take the [start check](https://typing.gokgok.in/start). It measures letters, punctuation, numbers and symbols in about two minutes and opens the stage that fits.
- **Progress:** speed over time, a calendar of practice days, a map of the keys you miss, your slowest letter pairs, how each finger does, this week against the last, and milestones.
- **Search:** press `Ctrl` + `K` (`⌘` + `K` on a Mac) to jump to any lesson, practice round or page.
- **Backup:** save everything to a file from Settings, and restore it in another browser.

## The 7-day plan

A daily route towards 60 words a minute (or 40, 80 or 100, as you choose), for developers: letters on days 1 to 3, quotes, numbers and brackets on day 4, operators and naming styles on day 5, real code on day 6, and speed on day 7. A one-minute check measures your speed on day 1 and at the end of every day from day 3. If you are below your goal after day 7, the plan adds days until you reach it.

The practice rounds are new each time and can be used on their own:

- **Your slow and missed keys:** built from your own accuracy and timing.
- **Letter pairs:** your own slowest pairs first, then the most common ones.
- **Keywords and common words**, **symbol combos**, **sentence sprints** and **code sprints:** a marker moves a little faster than your last check, for you to stay ahead of.

**Word rain** is a game: type each word before it lands. The words get faster as you clear them.

## The code library

About 100 short pieces in 20 languages and tools, from TypeScript and Python to SQL, Git and Docker. Type one to set a speed, and a marker moves at that speed the next time. You can also paste a file of your own. It is cut into steps of about ten lines and stays in your browser.

## Shortcuts

Nine sets to learn by pressing them: text boxes, VS Code (editing and navigation), the terminal, Vim (movement and editing), tmux, browser DevTools and GitHub. You go through a set once with the keys showing, then from memory in a new order. Missed ones come back at the end. Mac keys are shown on a Mac.

## The typing test

Timed tests, word counts, quotes, code and free typing, with speed, accuracy, steadiness, a second-by-second graph, personal bests and history. Keyboard and hands are optional here too.

| Key | Action |
| --- | --- |
| `Tab` | Restart the test |
| `Esc` | Reset the test, or finish free typing |
| `Ctrl` + `Backspace` | Delete a word |
| `Tab` or `Enter` on the results screen | Start the next test |

Both share six key sounds, and light, dark and colour themes that can follow your device.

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
| `src/lib/course/curriculum.ts` | The nine stages of the course |
| `src/lib/course/topics.ts` | The topics |
| `src/lib/course/parts.ts` | The steps of a lesson and the text they generate |
| `src/lib/course/practice.ts` | Practice rounds: slow keys, words, symbols, sprints and the one-minute check |
| `src/lib/course/snippets.ts` | The code library |
| `src/lib/course/shortcuts.ts` | Shortcut sets |
| `src/lib/course/placement.ts` | The start check |
| `src/lib/course/rain.ts` | The Word rain game |
| `src/lib/course/milestones.ts` | Milestones |
| `src/lib/course/ownCode.ts` | Cleaning and splitting pasted code |
| `src/lib/course/plan.ts` | The 7-day plan |
| `src/lib/course/engine.ts` | Lesson typing rules, scoring and stars |
| `src/lib/course/progress.ts` | Saved progress, unlocking and weak keys |
| `src/components/course/KeyboardHands.tsx` | On-screen keyboard |
| `src/lib/hands/` | 3D hands: joint movement (`rig.ts`), skin (`skin.ts`) and drawing (`scene.ts`) |
| `src/components/course/LessonPlayer.tsx` | The lesson screen |
| `src/components/course/FingerGuide.tsx` | The "Which finger?" page |
| `src/components/TypingArea.tsx` | The typing test |
| `src/lib/sound/` | Sound playback |
| `src/lib/constants/` | Test word lists and themes |
| `src/lib/storage/` | Saved settings and test results |

## Credits

The hand model comes from [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles) (MIT licence, see `public/models/LICENSE.md`).

## Author

Made by [Sanjai Gandhi](https://github.com/justsanjai).
