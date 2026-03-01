# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server (http://localhost:5173)
npm run build    # TypeScript check + Vite production build
npm run lint     # ESLint
npm run stop     # Kill whatever is on port 5173
./start.sh       # npm install (if needed) + dev server
```

There are no tests in this project.

## Architecture

**Touchtype** is a React + TypeScript + Vite app (Tailwind CSS v4). All logic is client-side.

### Data flow

`App.tsx` owns all top-level state (duration, mode, grammar, repo URL, results). It wires together two hooks:

- **`useTypingEngine`** (`hooks/useTypingEngine.ts`) — pure typing state machine. Tracks `TypingState`: characters array, word boundaries, cursor position, keystroke counts, WPM history. Exposes `handleChar`, `handleBackspace`, `reset`, `finish`, `updateElapsed`. Internally maintains refs for mode/grammar so these can be updated without re-initializing state.
- **`useTimer`** (`hooks/useTimer.ts`) — 200ms interval ticker. Calls `onTick(elapsed, remaining)` each tick and `onFinish()` when time is up. Timer starts on the first keystroke (engine transitions from `idle` → `running` and calls back via `setOnStart`).

### Content modes

Two modes share the same `TypingState` shape but diverge in how characters are parsed and input is handled:

- **Words mode** — space-delimited, word-aware. Pressing space advances the word; you cannot backspace across a word boundary. Extra typed chars are tracked separately (`extraChars[]`).
- **Code mode** — character-by-character (including `\n` and spaces). Enter types `\n`, Tab types 4 spaces. Backspace cannot cross a newline. Words are parsed as non-whitespace token runs for display grouping only.

### Engine files

- `engine/textGenerator.ts` — generates 500 words from `data/words.json` (plain or grammar/sentence mode).
- `engine/githubFetcher.ts` — fetches a random source file from a GitHub repo via the public GitHub API (no auth). Preset repos use bundled offline samples (`data/offlineCode.ts`). File content is trimmed to 200–3000 chars, skipping leading boilerplate (imports, comments).
- `engine/wpmCalculator.ts` — WPM = `(correctChars / 5) / minutes`; raw WPM uses total keystrokes.

### Types (`src/types/index.ts`)

The central `TypingState` interface is the source of truth. `TestConfig` captures mode/duration/grammar for a run. `TestResult` is built at finish time and passed to `ResultsScreen`.

### UI rendering

`TypingArea.tsx` renders two distinct views from the same state:
- Words: renders per-word `<span>` groups with extra chars appended inline.
- Code: renders a `<pre>` with per-character spans; uses `whitespace-pre-wrap`.

The `Caret` component (`components/Caret.tsx`) is absolutely positioned and tracks `cursorTargetRef` — a ref placed on the current character span — to animate its position. Auto-scroll keeps the caret visible via `requestAnimationFrame` in a `useEffect`.

### Keyboard shortcuts

Handled in `App.tsx`'s `keydown` listener: `Esc` restarts, `Tab`+`Enter` (within 1s) restarts. In code mode, `Tab`/`Enter` are passed through to `TypingArea` as typed characters instead.

### Styling

Tailwind CSS v4 (configured via `@tailwindcss/vite` plugin). Custom semantic color tokens (`text-text-dim`, `text-text-correct`, `text-text-error`, `text-text-extra`) are defined in `src/index.css`.
