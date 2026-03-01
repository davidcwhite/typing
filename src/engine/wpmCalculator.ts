import type { TypingState, TestResult, TestConfig } from '../types';

export function calculateWpm(correctChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0) return 0;
  const minutes = elapsedSeconds / 60;
  return Math.round((correctChars / 5) / minutes);
}

export function calculateRawWpm(totalKeystrokes: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0) return 0;
  const minutes = elapsedSeconds / 60;
  return Math.round((totalKeystrokes / 5) / minutes);
}

export function calculateAccuracy(correctChars: number, totalKeystrokes: number): number {
  if (totalKeystrokes === 0) return 100;
  return Math.round((correctChars / totalKeystrokes) * 1000) / 10;
}

export function buildTestResult(state: TypingState, config: TestConfig): TestResult {
  const elapsed = state.elapsed || 1;
  const wpm = calculateWpm(state.correctChars, elapsed);
  const rawWpm = calculateRawWpm(state.totalKeystrokes, elapsed);
  const accuracy = calculateAccuracy(state.correctChars, state.totalKeystrokes);

  return {
    wpm,
    rawWpm,
    accuracy,
    correctChars: state.correctChars,
    incorrectChars: state.incorrectChars,
    extraChars: state.extraCharCount,
    missedChars: state.missedChars,
    elapsed,
    config,
    wpmHistory: state.wpmHistory,
    timestamp: Date.now(),
  };
}
