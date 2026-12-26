# goktype

A minimalist typing test, inspired by Monkeytype, with an on-screen keyboard and hands that show which finger to use next.

**[Try it at typing.gokgok.in](https://typing.gokgok.in)**: no account needed, and your results stay in your browser.

[![goktype typing test with the time, words, quote and zen modes](docs/screenshot.png)](https://typing.gokgok.in)

## Features

- **Four modes:** time (15–120 s), words (10–100), quotes (short, medium, long) and zen. Punctuation and numbers are optional.
- **Finger guides:** a colour-coded keyboard and animated hands highlight the finger for the next key. You can turn off either one.
- **Detailed results:** WPM, raw WPM, accuracy, consistency and a second-by-second graph.
- **History:** personal bests for each mode, statistics and JSON export.
- **Key sounds:** typewriter, thock, clicky, tactile, pop and synth, with volume control.
- **Your setup:** 15 themes, four fonts and several caret styles.

## Shortcuts

| Key | Action |
| --- | --- |
| `Tab` | Restart the test |
| `Esc` | Reset the test, or finish a zen session |
| `Ctrl` + `Backspace` | Delete a word |
| `Tab` or `Enter` on the results screen | Start the next test |

## Run it locally

You need Node.js 20.9 or later.

```bash
git clone https://github.com/justsanjai/goktype.git
cd goktype
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000).

## How it's built

Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4. There is no backend: settings, results and personal bests are saved in `localStorage`.

| Path | What's there |
| --- | --- |
| `src/components/TypingArea.tsx` | Typing engine and input handling |
| `src/components/FingerPositionPreview.tsx` | Keyboard and hand guides |
| `src/lib/sound/` | Sound playback |
| `src/lib/constants/` | Word lists, themes and finger map |
| `src/lib/storage/` | Saved settings and results |

## Author

Made by [Sanjai Gandhi](https://github.com/justsanjai).
