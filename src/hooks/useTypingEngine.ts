import { useState, useCallback, useRef } from 'react';
import type { TypingState, CharacterState, Word, TestConfig, ContentMode, WpmSnapshot } from '../types';
import { generateTimedText } from '../engine/textGenerator';
import { calculateWpm, calculateRawWpm } from '../engine/wpmCalculator';

function parseWords(text: string): Word[] {
  const words: Word[] = [];
  let i = 0;
  while (i < text.length) {
    if (text[i] === ' ') {
      i++;
      continue;
    }
    const start = i;
    while (i < text.length && text[i] !== ' ') {
      i++;
    }
    words.push({
      text: text.slice(start, i),
      startIndex: start,
      endIndex: i - 1,
      status: 'pending',
    });
  }
  if (words.length > 0) {
    words[0].status = 'current';
  }
  return words;
}

function parseCodeTokens(text: string): Word[] {
  // In code mode, each "word" is a sequence of non-whitespace chars,
  // or a line of whitespace-only leading indentation.
  // For simplicity, treat each non-space run as a "word" for display grouping.
  const words: Word[] = [];
  let i = 0;
  while (i < text.length) {
    // Skip individual spaces/newlines as whitespace between tokens
    if (text[i] === ' ' || text[i] === '\n') {
      i++;
      continue;
    }
    const start = i;
    while (i < text.length && text[i] !== ' ' && text[i] !== '\n') {
      i++;
    }
    words.push({
      text: text.slice(start, i),
      startIndex: start,
      endIndex: i - 1,
      status: 'pending',
    });
  }
  if (words.length > 0) {
    words[0].status = 'current';
  }
  return words;
}

function buildCharacters(text: string): CharacterState[] {
  return text.split('').map((ch) => ({
    expected: ch,
    actual: null,
    status: 'pending',
  }));
}

function createInitialState(text: string): TypingState {
  return {
    status: 'idle',
    text,
    characters: buildCharacters(text),
    currentIndex: 0,
    currentWordIndex: 0,
    words: parseWords(text),
    inputBuffer: '',
    extraChars: [],
    correctChars: 0,
    incorrectChars: 0,
    extraCharCount: 0,
    missedChars: 0,
    totalKeystrokes: 0,
    startTime: null,
    elapsed: 0,
    wpmHistory: [],
  };
}

function createCodeState(text: string): TypingState {
  return {
    ...createInitialState(text),
    words: parseCodeTokens(text),
  };
}

export function useTypingEngine(config: TestConfig) {
  const modeRef = useRef<ContentMode>(config.contentMode);
  const grammarRef = useRef(config.grammar ?? false);
  const textSourceRef = useRef<string | null>(null);

  const [state, setState] = useState<TypingState>(() =>
    createInitialState(generateTimedText(config.grammar))
  );

  const lastSnapshotTime = useRef(0);
  const onStartRef = useRef<(() => void) | null>(null);
  const onFinishRef = useRef<(() => void) | null>(null);

  const setGrammar = useCallback((g: boolean) => {
    grammarRef.current = g;
  }, []);

  const reset = useCallback((text?: string) => {
    const mode = modeRef.current;
    let newText: string;
    if (text) {
      newText = text;
      textSourceRef.current = text;
    } else if (mode === 'code' && textSourceRef.current) {
      newText = textSourceRef.current;
    } else {
      newText = generateTimedText(grammarRef.current);
    }

    if (mode === 'code') {
      setState(createCodeState(newText));
    } else {
      setState(createInitialState(newText));
    }
    lastSnapshotTime.current = 0;
  }, []);

  const setMode = useCallback((mode: ContentMode) => {
    modeRef.current = mode;
  }, []);

  const setOnStart = useCallback((fn: () => void) => {
    onStartRef.current = fn;
  }, []);

  const setOnFinish = useCallback((fn: () => void) => {
    onFinishRef.current = fn;
  }, []);

  const finish = useCallback(() => {
    setState((prev) => {
      if (prev.status === 'finished') return prev;

      const characters = [...prev.characters];
      const words = [...prev.words];

      const currentWord = words[prev.currentWordIndex];
      if (currentWord) {
        const bufferLen = prev.inputBuffer.length;
        for (let i = currentWord.startIndex + bufferLen; i <= currentWord.endIndex; i++) {
          if (characters[i].status === 'pending') {
            characters[i] = { ...characters[i], status: 'missed' };
          }
        }
      }

      let newMissed = 0;
      characters.forEach((ch) => {
        if (ch.status === 'missed') newMissed++;
      });
      newMissed -= prev.missedChars;

      return {
        ...prev,
        status: 'finished',
        characters,
        words,
        missedChars: prev.missedChars + newMissed,
      };
    });
  }, []);

  const updateElapsed = useCallback((elapsed: number) => {
    setState((prev) => {
      if (prev.status !== 'running') return prev;

      const newState = { ...prev, elapsed };

      const currentSecond = Math.floor(elapsed);
      if (currentSecond > lastSnapshotTime.current && currentSecond > 0) {
        lastSnapshotTime.current = currentSecond;
        const wpm = calculateWpm(prev.correctChars, elapsed);
        const raw = calculateRawWpm(prev.totalKeystrokes, elapsed);
        const snapshot: WpmSnapshot = { time: currentSecond, wpm, raw };
        newState.wpmHistory = [...prev.wpmHistory, snapshot];
      }

      return newState;
    });
  }, []);

  const handleCodeChar = useCallback((char: string) => {
    setState((prev) => {
      if (prev.status === 'finished') return prev;

      let newState = { ...prev };

      if (prev.status === 'idle') {
        newState.status = 'running';
        newState.startTime = Date.now();
        onStartRef.current?.();
      }

      const idx = prev.currentIndex;
      if (idx >= prev.text.length) return prev;

      const characters = [...prev.characters];
      const expected = characters[idx].expected;
      const isCorrect = expected === char;

      characters[idx] = {
        ...characters[idx],
        actual: char,
        status: isCorrect ? 'correct' : 'incorrect',
      };

      // Advance currentWordIndex if we've moved past the current word's end
      let wordIdx = prev.currentWordIndex;
      const words = [...prev.words];
      const currentWord = words[wordIdx];
      if (currentWord && idx > currentWord.endIndex) {
        words[wordIdx] = { ...currentWord, status: 'correct' };
        wordIdx++;
        if (wordIdx < words.length) {
          words[wordIdx] = { ...words[wordIdx], status: 'current' };
        }
      }

      const newIndex = idx + 1;

      // Check if test is done (all chars typed)
      if (newIndex >= prev.text.length) {
        return {
          ...newState,
          characters,
          words,
          currentIndex: newIndex,
          currentWordIndex: wordIdx,
          correctChars: prev.correctChars + (isCorrect ? 1 : 0),
          incorrectChars: prev.incorrectChars + (isCorrect ? 0 : 1),
          totalKeystrokes: prev.totalKeystrokes + 1,
          inputBuffer: '',
        };
      }

      return {
        ...newState,
        characters,
        words,
        currentIndex: newIndex,
        currentWordIndex: wordIdx,
        correctChars: prev.correctChars + (isCorrect ? 1 : 0),
        incorrectChars: prev.incorrectChars + (isCorrect ? 0 : 1),
        totalKeystrokes: prev.totalKeystrokes + 1,
        inputBuffer: prev.inputBuffer + char,
      };
    });
  }, []);

  const handleCodeBackspace = useCallback(() => {
    setState((prev) => {
      if (prev.status !== 'running' || prev.currentIndex === 0) return prev;

      const newIndex = prev.currentIndex - 1;
      const characters = [...prev.characters];

      // Don't backspace past a newline boundary in code mode
      if (characters[newIndex].expected === '\n') return prev;

      const wasCorrect = characters[newIndex].status === 'correct';
      characters[newIndex] = {
        ...characters[newIndex],
        actual: null,
        status: 'pending',
      };

      return {
        ...prev,
        characters,
        currentIndex: newIndex,
        correctChars: prev.correctChars - (wasCorrect ? 1 : 0),
        incorrectChars: prev.incorrectChars - (wasCorrect ? 0 : 1),
        inputBuffer: prev.inputBuffer.slice(0, -1),
      };
    });
  }, []);

  const handleChar = useCallback((char: string) => {
    if (modeRef.current === 'code') {
      handleCodeChar(char);
      return;
    }

    setState((prev) => {
      if (prev.status === 'finished') return prev;

      let newState = { ...prev };

      if (prev.status === 'idle') {
        newState.status = 'running';
        newState.startTime = Date.now();
        onStartRef.current?.();
      }

      const currentWord = prev.words[prev.currentWordIndex];
      if (!currentWord) return prev;

      const characters = [...prev.characters];
      const words = [...prev.words];

      if (char === ' ') {
        if (prev.inputBuffer.length === 0) return prev;

        let missed = 0;
        for (let i = currentWord.startIndex + prev.inputBuffer.length; i <= currentWord.endIndex; i++) {
          if (characters[i].status === 'pending') {
            characters[i] = { ...characters[i], status: 'missed' };
            missed++;
          }
        }

        const wordCorrect = missed === 0 &&
          prev.extraChars.length === 0 &&
          characters.slice(currentWord.startIndex, currentWord.endIndex + 1)
            .every((c) => c.status === 'correct');

        words[prev.currentWordIndex] = {
          ...currentWord,
          status: wordCorrect ? 'correct' : 'incorrect',
        };

        const spaceIndex = currentWord.endIndex + 1;
        if (spaceIndex < characters.length && characters[spaceIndex].expected === ' ') {
          characters[spaceIndex] = { ...characters[spaceIndex], actual: ' ', status: 'correct' };
        }

        const nextWordIndex = prev.currentWordIndex + 1;
        if (nextWordIndex < words.length) {
          words[nextWordIndex] = { ...words[nextWordIndex], status: 'current' };
        }

        return {
          ...newState,
          characters,
          words,
          currentIndex: nextWordIndex < words.length ? words[nextWordIndex].startIndex : prev.currentIndex,
          currentWordIndex: nextWordIndex,
          inputBuffer: '',
          extraChars: [],
          correctChars: prev.correctChars + 1,
          missedChars: prev.missedChars + missed,
          totalKeystrokes: prev.totalKeystrokes + 1,
        };
      }

      const posInWord = prev.inputBuffer.length;
      const charIndex = currentWord.startIndex + posInWord;

      if (posInWord > currentWord.endIndex - currentWord.startIndex) {
        return {
          ...newState,
          characters,
          words,
          inputBuffer: prev.inputBuffer + char,
          extraChars: [...prev.extraChars, char],
          extraCharCount: prev.extraCharCount + 1,
          totalKeystrokes: prev.totalKeystrokes + 1,
        };
      }

      const isCorrect = characters[charIndex].expected === char;
      characters[charIndex] = {
        ...characters[charIndex],
        actual: char,
        status: isCorrect ? 'correct' : 'incorrect',
      };

      return {
        ...newState,
        characters,
        words,
        currentIndex: charIndex + 1,
        inputBuffer: prev.inputBuffer + char,
        correctChars: prev.correctChars + (isCorrect ? 1 : 0),
        incorrectChars: prev.incorrectChars + (isCorrect ? 0 : 1),
        totalKeystrokes: prev.totalKeystrokes + 1,
      };
    });
  }, [handleCodeChar]);

  const handleBackspace = useCallback(() => {
    if (modeRef.current === 'code') {
      handleCodeBackspace();
      return;
    }

    setState((prev) => {
      if (prev.status !== 'running' || prev.inputBuffer.length === 0) return prev;

      const currentWord = prev.words[prev.currentWordIndex];
      if (!currentWord) return prev;

      const characters = [...prev.characters];
      const newBuffer = prev.inputBuffer.slice(0, -1);
      const newExtraChars = [...prev.extraChars];

      if (prev.extraChars.length > 0) {
        newExtraChars.pop();
        return {
          ...prev,
          characters,
          inputBuffer: newBuffer,
          extraChars: newExtraChars,
          extraCharCount: prev.extraCharCount - 1,
        };
      }

      const charIndex = currentWord.startIndex + newBuffer.length;
      const wasCorrect = characters[charIndex].status === 'correct';

      characters[charIndex] = {
        ...characters[charIndex],
        actual: null,
        status: 'pending',
      };

      return {
        ...prev,
        characters,
        currentIndex: charIndex,
        inputBuffer: newBuffer,
        extraChars: newExtraChars,
        correctChars: prev.correctChars - (wasCorrect ? 1 : 0),
        incorrectChars: prev.incorrectChars - (wasCorrect ? 0 : 1),
      };
    });
  }, [handleCodeBackspace]);

  return {
    state,
    config,
    reset,
    setMode,
    setGrammar,
    handleChar,
    handleBackspace,
    finish,
    updateElapsed,
    setOnStart,
    setOnFinish,
  };
}
