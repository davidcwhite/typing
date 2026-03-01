export type TestStatus = 'idle' | 'running' | 'finished';

export type ContentMode = 'words' | 'code';

export type DurationMode = 'timed';

export type TimedDuration = 15 | 30 | 60;

export interface CharacterState {
  expected: string;
  actual: string | null;
  status: 'pending' | 'correct' | 'incorrect' | 'extra' | 'missed';
}

export interface Word {
  text: string;
  startIndex: number;
  endIndex: number;
  status: 'pending' | 'current' | 'correct' | 'incorrect';
}

export interface WpmSnapshot {
  time: number;
  wpm: number;
  raw: number;
}

export interface TypingState {
  status: TestStatus;
  text: string;
  characters: CharacterState[];
  currentIndex: number;
  currentWordIndex: number;
  words: Word[];
  inputBuffer: string;
  extraChars: string[];

  correctChars: number;
  incorrectChars: number;
  extraCharCount: number;
  missedChars: number;
  totalKeystrokes: number;

  startTime: number | null;
  elapsed: number;
  wpmHistory: WpmSnapshot[];
}

export interface TestConfig {
  contentMode: ContentMode;
  durationMode: DurationMode;
  timedDuration: TimedDuration;
  grammar?: boolean;
  repoUrl?: string;
  fileName?: string;
}

export interface TestResult {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  elapsed: number;
  config: TestConfig;
  wpmHistory: WpmSnapshot[];
  timestamp: number;
}

export interface GitHubFile {
  path: string;
  content: string;
}

export interface PresetRepo {
  label: string;
  url: string;
}
