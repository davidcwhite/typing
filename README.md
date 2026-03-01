# Touchtype

A minimal, browser-based typing practice app. Practice with random English words or real source code from GitHub repositories.

## Quick Start

From the project root:

```bash
./start.sh
```

Or manually:

```bash
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

## Running From Terminal

### Start

Use either command from the project root:

```bash
./start.sh
```

or:

```bash
npm run dev
```

`start.sh` will run `npm install` only if `node_modules` is missing, then start Vite.

### Stop

If your dev server is attached to the current terminal:

- `Ctrl + C`

If the app is running in the background (or from another terminal), use a single command from the project root:

```bash
./stop.sh
```

or:

```bash
npm run stop
```

These commands stop whatever process is using port `5173` (the local Vite dev server).

## Prerequisites

- Node.js 18+

## Features

- **Words mode** — type randomized common English words against a countdown timer (15s / 30s / 60s)
- **Grammar toggle** — optionally adds capitalization and full stops for more realistic text
- **Code mode** — practice typing real source code from GitHub repos (Flask, FastAPI, Lodash built-in, or paste any repo URL)
- **Offline code samples** — preset repos work without an internet connection
- **Live stats** — real-time WPM, accuracy, and countdown display
- **Results screen** — WPM, raw WPM, accuracy, and character breakdown after each test
- **Keyboard shortcuts** — Tab + Enter to restart, Esc to reset

## Offline / No Internet Use

### First-time setup (requires internet)

You must install dependencies at least once:

```bash
npm install
```

After that, you can run offline as long as `node_modules` is present.

### Running offline

```bash
./start.sh
```

or:

```bash
npm run dev
```

### What works offline

- Words mode
- Grammar toggle
- Preset code practice (Flask, FastAPI, Lodash) via bundled offline samples

### What needs internet

- Installing dependencies on a fresh machine/folder
- Custom GitHub repo URLs in code mode

## Tech Stack

React, TypeScript, Vite, Tailwind CSS
