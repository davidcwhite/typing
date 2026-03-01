# PRD: Touchtype — Browser-Based Typing Practice App

## 1. Overview

**Product Name:** Touchtype
**Target Platform:** Browser (desktop-first, responsive)
**Tech Stack:** React + TypeScript + Vite + Tailwind CSS (single-page app, no backend required)
**Reference UX:** [typetest.io](https://typetest.io), [monkeytype.com](https://monkeytype.com)

Touchtype is a minimalist, keyboard-first typing practice app for the browser. Users can practice touch typing with natural English text *and* real code from GitHub repositories, track their speed (WPM) and accuracy in real-time, and review detailed results after each session.

---

## 2. Goals & Non-Goals

### Goals
- Provide a distraction-free, beautiful typing practice experience in the browser
- Support two content modes: **Natural Language** (English prose/words) and **Python Code**
- Show real-time WPM, accuracy, and a smooth animated caret
- Display rich post-test results with WPM-over-time chart, accuracy breakdown, and per-character error analysis
- Persist personal bests and recent history in localStorage
- Be fully usable without a mouse — keyboard shortcuts for all navigation
- Ship as a static site (no backend, no auth)

### Non-Goals
- User accounts, leaderboards, or multiplayer
- Mobile-optimised typing (this is a desktop keyboard practice tool)
- Support for languages other than English (natural language) and Python (code)
- Sounds or haptic feedback (can be added later)

---

## 3. User Experience

### 3.1 Layout & Visual Design

The app has a single-page layout with three zones:

```
┌─────────────────────────────────────────────────────┐
│  Logo/Title              [Mode] [Duration] [Theme]  │  ← Header bar
├─────────────────────────────────────────────────────┤
│                                                     │
│          Live stats: WPM | Accuracy | Timer         │  ← Stats bar (visible during test)
│                                                     │
│     the quick brown fox jumps over the lazy dog     │
│     ███ typed ██████ current █████ upcoming ████    │  ← Typing area (centred, monospace)
│                                                     │
│                                                     │
├─────────────────────────────────────────────────────┤
│           Tab + Enter to restart · Esc to reset     │  ← Hint bar
└─────────────────────────────────────────────────────┘
```

**Design Principles:**
- Dark theme by default (soft dark background `#1e1e2e`, muted text `#6c7086`, bright typed text `#cdd6f4`, error text `#f38ba8`, caret `#f5c2e7`)
- Light theme option (clean white/grey)
- Monospace font throughout the typing area (JetBrains Mono or Fira Code via Google Fonts)
- Max content width of ~70 characters to match natural reading width
- Generous vertical padding — the typing area should feel spacious
- Smooth transitions on all state changes (fade results in, animate caret)
- Focus mode: header and footer fade out 2 seconds after typing starts, reappear on pause/finish

### 3.2 Core Typing Experience

#### Text Display
- Show 3 lines of text at a time, with automatic smooth scrolling as the user progresses
- **Upcoming text:** muted/dim colour
- **Current character:** highlighted with a smooth blinking caret (thin vertical bar, left of character)
- **Correctly typed:** bright/white colour
- **Incorrectly typed:** red text with a subtle red underline; the incorrect character the user typed is shown as a small superscript or the character itself turns red
- **Skipped/extra characters:** highlighted distinctly (e.g. red background)

#### Input Handling
- The entire page is the input target — no visible `<input>` or `<textarea>`. Capture keystrokes globally via a hidden input that is always focused
- The test starts on the first keypress (not on page load)
- **Backspace:** allows correcting the current word (delete last character). Cannot backspace past the beginning of the current word
- **Space:** advances to the next word. If the current word has errors, it is marked as incorrect and the user moves on
- **Enter:** in code mode, acts as a newline character (required for Python indentation)
- **Tab:** in code mode, inserts the appropriate indentation (4 spaces). Outside of a test, Tab is used for restart
- Prevent default browser behaviour for all captured keys during a test

#### Caret Animation
- Smooth animated caret (CSS transition ~100ms) that glides to the next character position
- Caret blinks when idle (before test starts), stops blinking during active typing

### 3.3 Modes

The mode selector is a horizontal toggle group in the header.

#### Content Type (toggle group 1)
| Mode | Description |
|------|-------------|
| **Words** | Random common English words (top 200 or top 1000 word list, configurable). No punctuation by default. |
| **Sentences** | Natural English sentences/quotes sourced from a curated static JSON file. Includes punctuation and capitalisation. |
| **Python** | Real Python code snippets — function definitions, list comprehensions, class definitions, decorators, type hints. Sourced from a curated static JSON file. Preserves indentation. |

#### Duration / Length (toggle group 2)
| Option | Behaviour |
|--------|-----------|
| **15s / 30s / 60s / 120s** | Timed mode — countdown timer. Test ends when time expires. |
| **25 / 50 / 100 words** | Word count mode — test ends when all words are typed. Timer counts up. |

Default: **Words** mode, **30 seconds**.

#### Difficulty Modifiers (optional toggles)
| Modifier | Effect |
|----------|--------|
| **Punctuation** | Adds punctuation to word mode (commas, periods, semicolons, quotes) |
| **Numbers** | Mixes numbers into word mode |
| **Capitals** | Adds random capitalisation to word mode |

These modifiers are only visible/applicable in **Words** mode.

### 3.4 Python Code Mode — Special Behaviour

Python mode requires special handling:

- **Indentation matters:** display text preserves whitespace. Users must type the correct number of spaces (or use Tab to insert 4 spaces)
- **Show line numbers** on the left margin (dimmed)
- **Syntax highlighting** in the prompt text using a code colour scheme:
  - Keywords (`def`, `class`, `if`, `return`, `import`, etc.) → purple/mauve
  - Strings → green
  - Comments → grey/italic
  - Numbers → peach/orange
  - Function/method names → blue
  - Operators and punctuation → default text colour
- **Snippets bank:** ship with 50+ curated Python snippets of varying complexity, stored in a static JSON file. Examples:
  ```python
  def fibonacci(n: int) -> list[int]:
      sequence = [0, 1]
      for i in range(2, n):
          sequence.append(sequence[-1] + sequence[-2])
      return sequence
  ```
  ```python
  from dataclasses import dataclass
  
  @dataclass
  class Point:
      x: float
      y: float
      
      def distance_to(self, other: "Point") -> float:
          return ((self.x - other.x) ** 2 + (self.y - other.y) ** 2) ** 0.5
  ```
- **WPM calculation for code:** use standard WPM formula (characters / 5 / minutes) — do not try to count "words" in code

### 3.5 Real-Time Stats (During Test)

Display above the typing area, updated every second:

| Stat | Calculation |
|------|-------------|
| **WPM** | `(correct_characters / 5) / elapsed_minutes` — standard WPM formula |
| **Raw WPM** | `(all_typed_characters / 5) / elapsed_minutes` — includes errors |
| **Accuracy** | `(correct_characters / total_typed_characters) * 100%` |
| **Timer** | Countdown (timed mode) or count-up (word count mode) |

Stats should be styled subtly so they don't distract from typing. Use a small font size and muted colour. They can optionally be hidden entirely (setting).

### 3.6 Results Screen

When a test ends (timer expires or all words typed), transition smoothly to the results screen:

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│     62 WPM        97.3%        58 Raw WPM          │  ← Big headline stats
│      speed       accuracy       raw speed           │
│                                                     │
│  ┌───────────────────────────────────────────────┐  │
│  │          WPM over time (line chart)           │  │  ← Chart area
│  │  70 ┤                    ╭──╮                 │  │
│  │  60 ┤        ╭───────────╯  ╰──────╮         │  │
│  │  50 ┤───╮╭──╯                      ╰───      │  │
│  │     └────────────────────────────────────     │  │
│  │       5s   10s   15s   20s   25s   30s       │  │
│  └───────────────────────────────────────────────┘  │
│                                                     │
│  Characters:  correct 285 | incorrect 8 | extra 2   │
│  Consistency: 89%                                   │
│  Test type:   words 30s punctuation                 │
│                                                     │
│            [ Tab + Enter to restart ]                │
│                                                     │
└─────────────────────────────────────────────────────┘
```

**Results data:**
- **WPM** (net), **Raw WPM**, **Accuracy %**
- **Consistency:** coefficient of variation of per-second WPM, mapped to 0–100% (lower variance = higher consistency)
- **Characters:** correct / incorrect / extra / missed
- **WPM over time chart:** line chart showing WPM calculated per 1-second bucket. Use a lightweight charting library (Recharts or a simple Canvas/SVG implementation). Show raw WPM as a faded secondary line
- **Test type label:** e.g. "python 60s" or "words 50 punctuation numbers"

### 3.7 Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Tab` then `Enter` | Restart test (new text, same settings) |
| `Esc` | Abandon current test and go back to ready state |
| `Ctrl/Cmd + Shift + P` | Open command palette (stretch goal) |

The two-key restart (`Tab` then `Enter` within 1 second) prevents accidental restarts.

### 3.8 Persistence (localStorage)

Store the following in `localStorage`:

- **Settings:** selected mode, duration, theme, modifier toggles
- **Personal bests:** best WPM for each mode+duration combo
- **History:** last 50 test results (timestamp, WPM, accuracy, mode, duration)
- **Theme preference:** dark/light

No server, no accounts. All data is local.

### 3.9 Theme System

Two built-in themes, switchable via a toggle in the header:

| Token | Dark Theme | Light Theme |
|-------|-----------|-------------|
| `--bg` | `#1e1e2e` | `#eff1f5` |
| `--text` | `#cdd6f4` | `#4c4f69` |
| `--text-dim` | `#6c7086` | `#9ca0b0` |
| `--text-correct` | `#cdd6f4` | `#4c4f69` |
| `--text-error` | `#f38ba8` | `#d20f39` |
| `--caret` | `#f5c2e7` | `#7287fd` |
| `--accent` | `#cba6f7` | `#8839ef` |

(This is based on the Catppuccin colour palette.)

---

## 4. Content / Text Sources

### 4.1 Word Lists (static JSON)

```json
{
  "common200": ["the", "be", "to", "of", "and", "a", "in", "that", ...],
  "common1000": ["the", "be", "to", "of", "and", "a", "in", "that", "have", ...]
}
```

Source: most common English words lists (freely available).

### 4.2 Sentences / Quotes (static JSON)

Curate 100+ sentences, 10–30 words each. Mix of:
- Famous quotes (public domain)
- Lorem-ipsum-style natural prose
- Pangrams and typing-relevant sentences

```json
[
  "The quick brown fox jumps over the lazy dog near the riverbank.",
  "Programming is the art of telling another human what one wants the computer to do.",
  ...
]
```

### 4.3 Python Snippets (static JSON)

Curate 50+ snippets, 3–15 lines each. Covering:
- Functions with type hints
- Classes and dataclasses
- List/dict/set comprehensions
- Decorators
- Error handling (try/except)
- Imports and module patterns
- f-strings and string formatting
- Common algorithms (sort, search, fibonacci, etc.)

```json
[
  {
    "id": "fib_01",
    "code": "def fibonacci(n: int) -> list[int]:\n    sequence = [0, 1]\n    for i in range(2, n):\n        sequence.append(sequence[-1] + sequence[-2])\n    return sequence",
    "tags": ["function", "loops", "type-hints"],
    "difficulty": "easy"
  },
  ...
]
```

---

## 5. Technical Architecture

### 5.1 Project Structure

```
touchtype/
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx                    # Entry point
│   ├── App.tsx                     # Root component, routing between test/results
│   ├── components/
│   │   ├── TypingArea.tsx          # Core typing experience component
│   │   ├── Caret.tsx               # Animated caret component
│   │   ├── StatsBar.tsx            # Live WPM/accuracy/timer display
│   │   ├── ResultsScreen.tsx       # Post-test results with chart
│   │   ├── WpmChart.tsx            # WPM over time line chart
│   │   ├── ModeSelector.tsx        # Content type + duration toggles
│   │   ├── ThemeToggle.tsx         # Dark/light theme switch
│   │   ├── Header.tsx              # Top bar with logo + controls
│   │   └── CommandPalette.tsx      # (Stretch) keyboard command palette
│   ├── hooks/
│   │   ├── useTypingEngine.ts      # Core typing state machine & logic
│   │   ├── useTimer.ts             # Timer hook (countdown/countup)
│   │   ├── useKeyCapture.ts        # Global keyboard event handling
│   │   ├── useLocalStorage.ts      # Persistent settings & history
│   │   └── useTheme.ts             # Theme management
│   ├── engine/
│   │   ├── textGenerator.ts        # Generates test text from word lists/snippets
│   │   ├── wpmCalculator.ts        # WPM, accuracy, consistency calculations
│   │   └── pythonHighlighter.ts    # Simple Python syntax tokeniser
│   ├── data/
│   │   ├── words.json              # Common English word lists
│   │   ├── sentences.json          # Natural language sentences
│   │   └── python-snippets.json    # Python code snippets
│   ├── types/
│   │   └── index.ts                # TypeScript interfaces and types
│   └── styles/
│       └── themes.ts               # Theme token definitions
├── index.html
├── tailwind.config.ts
├── tsconfig.json
├── vite.config.ts
└── package.json
```

### 5.2 Core State Machine (`useTypingEngine`)

The typing engine is the heart of the app. It manages:

```typescript
interface TypingState {
  status: 'idle' | 'running' | 'finished';
  text: string;                        // The full target text
  characters: CharacterState[];        // Per-character state tracking
  currentIndex: number;                // Current cursor position in text
  currentWordIndex: number;            // Current word being typed
  words: Word[];                       // Parsed word boundaries
  input: string;                       // Current word input buffer
  
  // Tracking
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  keypressTimestamps: number[];        // For per-second WPM calculation
  wpmHistory: { time: number; wpm: number; raw: number }[];
  
  // Timing
  startTime: number | null;
  elapsed: number;                     // Seconds elapsed
}

interface CharacterState {
  expected: char;
  actual: char | null;
  status: 'pending' | 'correct' | 'incorrect' | 'extra' | 'missed';
}

interface Word {
  text: string;
  startIndex: number;
  endIndex: number;
  status: 'pending' | 'correct' | 'incorrect';
}
```

**State transitions:**
1. `idle` → user presses first key → `running` (start timer)
2. `running` → timer expires OR all words typed → `finished` (show results)
3. `finished` → `Tab + Enter` → `idle` (generate new text)
4. `running` → `Esc` → `idle` (abandon)

### 5.3 WPM Calculation

```
WPM = (correctCharacters / 5) / elapsedMinutes
Raw WPM = (allTypedCharacters / 5) / elapsedMinutes
Accuracy = correctCharacters / totalTypedCharacters * 100
Consistency = 100 - (stddev(perSecondWpm) / mean(perSecondWpm) * 100)
```

Log WPM every 1 second for the chart data.

### 5.4 Python Syntax Highlighting

Implement a simple tokeniser (no need for a full parser). It should recognise:

```typescript
type TokenType = 'keyword' | 'string' | 'comment' | 'number' | 'builtin' | 'decorator' | 'operator' | 'identifier' | 'whitespace' | 'default';

const PYTHON_KEYWORDS = ['def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'is', 'None', 'True', 'False', 'import', 'from', 'as', 'with', 'try', 'except', 'finally', 'raise', 'yield', 'lambda', 'pass', 'break', 'continue', 'global', 'nonlocal', 'assert', 'del'];

const PYTHON_BUILTINS = ['print', 'len', 'range', 'int', 'str', 'float', 'list', 'dict', 'set', 'tuple', 'bool', 'type', 'isinstance', 'enumerate', 'zip', 'map', 'filter', 'sorted', 'reversed', 'any', 'all', 'sum', 'min', 'max', 'abs', 'round', 'open', 'super', 'property', 'staticmethod', 'classmethod'];
```

Apply colour classes to each token in the display. The user still types plain text — highlighting is display-only.

### 5.5 Key Dependencies

| Package | Purpose |
|---------|---------|
| `react` + `react-dom` | UI framework |
| `typescript` | Type safety |
| `vite` | Build tool |
| `tailwindcss` | Utility-first styling |
| `recharts` | WPM chart on results screen |

No other dependencies. Keep the bundle small.

---

## 6. Detailed Component Specs

### 6.1 `TypingArea`

- Renders the target text as individual `<span>` elements per character
- Each character span gets a CSS class based on its `CharacterState.status`
- Shows 3 visible lines; smoothly scrolls when the caret passes the end of line 2
- In Python mode, renders with line numbers and syntax-highlighted tokens
- Contains a hidden `<input>` that maintains focus (refocus on click anywhere, on blur with timeout)
- On mobile/tablet: show a message "This app is designed for desktop keyboard practice"

### 6.2 `Caret`

- Absolutely positioned thin vertical bar (`2px wide`, `1.2em tall`)
- Position calculated from the current character's DOM position using `getBoundingClientRect()`
- CSS transition: `left 80ms ease-out, top 80ms ease-out`
- Blink animation when `status === 'idle'`: CSS keyframe `opacity 1 → 0 → 1` over 1s
- No blink when `status === 'running'`

### 6.3 `ResultsScreen`

- Animates in with a fade + slight slide-up
- Three large stat cards across the top (WPM, Accuracy, Raw WPM)
- `WpmChart` below: Recharts `<LineChart>` with WPM (solid accent line) and Raw WPM (dashed dim line), X-axis = seconds
- Character breakdown row: correct (green), incorrect (red), extra (yellow), missed (grey)
- Consistency percentage
- Test type label
- "Personal best" badge if this test beat the previous best for this mode+duration
- Keyboard hint at bottom: "Tab + Enter to restart"

### 6.4 `ModeSelector`

- Horizontal button group with pill/segment styling
- First group: `Words` | `Sentences` | `Python`
- Second group: `15s` | `30s` | `60s` | `120s` (timed) and `25` | `50` | `100` (word count)
- Third group (only in Words mode): toggle chips for `punctuation` | `numbers` | `capitals`
- Clicking any option regenerates the test text and resets to `idle`
- Active option has accent-coloured background; others are ghost buttons

---

## 7. Edge Cases & Error Handling

| Scenario | Behaviour |
|----------|-----------|
| User switches tab mid-test | Pause timer. Resume on return. Show subtle "paused" indicator |
| User resizes window mid-test | Recalculate caret position. Re-flow text lines |
| Very fast typist (>150 WPM) | Ensure no dropped keystrokes. Use `requestAnimationFrame` for DOM updates, debounce stats display |
| Empty input + backspace | No-op |
| Space at start of word (non-code mode) | Ignore |
| Tab key in non-code mode | Trigger restart flow (Tab + Enter) |
| Code snippet shorter than test duration | Concatenate multiple snippets separated by blank lines |
| Browser autofill/autocomplete | Disable on hidden input (`autocomplete="off"`, `autocorrect="off"`, `spellcheck="false"`) |

---

## 8. Performance Requirements

- **Input latency:** < 16ms from keypress to visual update (single frame at 60fps)
- **Bundle size:** < 200KB gzipped
- **Time to interactive:** < 1.5s on broadband
- **Smooth scrolling:** no jank during line transitions (use CSS transforms, avoid layout thrashing)

---

## 8.1 GitHub Code Mode

### Overview

Code mode allows users to practice typing real source code fetched live from public GitHub repositories. Users can select from preset repositories or paste any GitHub repo URL.

### GitHub API Integration

- **File tree**: `GET https://api.github.com/repos/{owner}/{repo}/git/trees/{branch}?recursive=1` (unauthenticated, 60 req/hr rate limit)
- **File content**: `GET https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}`
- The app tries the `main` branch first, falls back to `master`
- Source files are filtered by extension (`.py`, `.ts`, `.js`, `.go`, `.rs`, `.java`, `.rb`, `.c`, `.cpp`, etc.)
- Vendor directories, test directories, lockfiles, and minified files are excluded
- Files must be at least 200 characters; content is capped at ~3000 characters at a line boundary
- If no single file is long enough, multiple short files are concatenated

### Preset Repositories

Ship with 3 built-in presets so users can start immediately:
- **Flask** — `https://github.com/pallets/flask`
- **FastAPI** — `https://github.com/fastapi/fastapi`
- **Lodash** — `https://github.com/lodash/lodash`

### Code Mode Typing Behavior

Code mode uses character-by-character typing rather than word-by-word:
- **Space** types a literal space character (does not skip to next word)
- **Enter** types a newline character (required for multi-line code)
- **Tab** inserts 4 space characters
- **Backspace** deletes one character (cannot cross a newline boundary)
- **WPM calculation** uses the standard formula: `(correct_characters / 5) / elapsed_minutes`

### UI

- A `words | code` toggle in the header switches between modes
- In code mode, a second row appears with preset repo buttons, a custom URL input, and a "Go" button
- The currently loaded file path is displayed above the typing area
- Code text is displayed at a smaller font size (15px) in a taller viewport (~18 lines)

---

## 9. Implementation Priority

### P0 — MVP (ship this first)
1. Core typing engine with word-by-word input and character-level tracking
2. Words mode with 300 common English words
3. Timed tests (15s, 30s, 60s)
4. Real-time WPM and accuracy display
5. Animated caret
6. Results screen with headline stats
7. Dark theme
8. Tab+Enter restart, Esc reset
9. Hidden input focus management
10. GitHub Code Mode — fetch real source files from any public GitHub repo
11. Preset repos (Flask, FastAPI, Lodash) for instant code practice

### P1 — Full Feature Set
10. Python code mode with syntax highlighting
11. Sentences mode with curated quotes
12. Word count mode (25, 50, 100)
13. WPM over time chart (Recharts)
14. Light theme + toggle
15. Difficulty modifiers (punctuation, numbers, capitals)
16. localStorage persistence (settings, history, personal bests)
17. Consistency metric
18. Focus mode (fade header/footer during typing)
19. 3-line scroll with smooth transitions

### P2 — Polish
20. Personal best badges on results screen
21. History view (last 50 tests, simple table)
22. 1000-word expanded word list toggle
23. Command palette (Ctrl+Shift+P)
24. Smooth page transitions / animations
25. "Paused" state on tab-switch

---

## 10. Acceptance Criteria

The app is complete when:

- [ ] A user can open the app, immediately start typing, and see their WPM and accuracy in real-time
- [ ] Words, Sentences, and Python modes all work correctly
- [ ] Python mode preserves indentation, handles Tab for spaces, and displays syntax highlighting
- [ ] The caret animates smoothly between characters
- [ ] Results screen displays WPM, accuracy, raw WPM, consistency, and a WPM-over-time chart
- [ ] Settings (mode, duration, theme) persist across page refreshes
- [ ] Personal bests are tracked per mode+duration combination
- [ ] Tab+Enter restarts; Esc resets
- [ ] No visible input field — the typing area looks like styled text, not a form
- [ ] Dark and light themes work correctly
- [ ] Input latency is imperceptible (< 16ms)
- [ ] The app works in Chrome, Firefox, Safari, and Edge (latest versions)