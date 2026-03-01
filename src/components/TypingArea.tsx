import { useRef, useEffect, useCallback, useMemo } from 'react';
import type { TypingState, ContentMode } from '../types';
import { Caret } from './Caret';

interface TypingAreaProps {
  state: TypingState;
  contentMode: ContentMode;
  codeFileName?: string;
  onChar: (char: string) => void;
  onBackspace: () => void;
}

export function TypingArea({ state, contentMode, codeFileName, onChar, onBackspace }: TypingAreaProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const cursorTargetRef = useRef<HTMLSpanElement>(null);

  const currentCharIndex = useMemo(() => {
    if (contentMode === 'code') {
      return state.currentIndex;
    }
    if (state.words.length === 0) return 0;
    const currentWord = state.words[state.currentWordIndex];
    if (!currentWord) return state.text.length;
    return currentWord.startIndex + state.inputBuffer.length;
  }, [contentMode, state.currentIndex, state.words, state.currentWordIndex, state.inputBuffer.length, state.text.length]);

  // Auto-scroll to keep active typing row visible
  useEffect(() => {
    const scroll = scrollContainerRef.current;
    if (!scroll) return;

    const frame = requestAnimationFrame(() => {
      const target = cursorTargetRef.current;
      const currentScroll = scrollContainerRef.current;
      if (!target || !currentScroll) return;

      const targetRect = target.getBoundingClientRect();
      const scrollRect = currentScroll.getBoundingClientRect();
      const lineHeight =
        targetRect.height || parseFloat(getComputedStyle(target).lineHeight) || 20;
      const padding = lineHeight * 0.5;

      const topBound = scrollRect.top + padding;
      const bottomBound = scrollRect.bottom - padding;

      if (targetRect.top < topBound) {
        currentScroll.scrollTop += targetRect.top - topBound;
      } else if (targetRect.bottom > bottomBound) {
        currentScroll.scrollTop += targetRect.bottom - bottomBound;
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [currentCharIndex]);

  // Focus management
  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    focusInput();
    const handleClick = () => focusInput();
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [focusInput]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const handleBlur = () => { setTimeout(focusInput, 10); };
    input.addEventListener('blur', handleBlur);
    return () => input.removeEventListener('blur', handleBlur);
  }, [focusInput]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (state.status === 'finished') return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      onBackspace();
      return;
    }

    // Code mode: Enter types a newline, Tab types 4 spaces
    if (contentMode === 'code') {
      if (e.key === 'Enter') {
        e.preventDefault();
        onChar('\n');
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        // Type spaces to match expected indentation (one char at a time)
        for (let i = 0; i < 4; i++) {
          onChar(' ');
        }
        return;
      }
    }

    if (e.key === 'Escape') return;

    // In words mode, Tab and Enter are handled by parent for shortcuts
    if (contentMode === 'words' && (e.key === 'Tab' || e.key === 'Enter')) {
      return;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      onChar(e.key);
    }
  }, [state.status, contentMode, onChar, onBackspace]);

  // Code mode rendering
  const codeElements = useMemo(() => {
    if (contentMode !== 'code') return null;

    const elements: React.ReactNode[] = [];
    const chars = state.characters;

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      let className = 'text-text-dim';
      if (ch.status === 'correct') className = 'text-text-correct';
      else if (ch.status === 'incorrect') className = 'text-text-error underline decoration-text-error/50';
      else if (ch.status === 'missed') className = 'text-text-error/50';

      const isCursorTarget = i === currentCharIndex;
      const display = ch.expected === '\n' ? '\n' : ch.expected;

      elements.push(
        <span
          key={i}
          ref={isCursorTarget ? cursorTargetRef : undefined}
          className={className}
        >
          {display}
        </span>
      );
    }

    // Cursor at end of text
    if (currentCharIndex >= chars.length) {
      elements.push(
        <span key="cursor-end" ref={cursorTargetRef} className="inline-block w-0" />
      );
    }

    return elements;
  }, [contentMode, state.characters, currentCharIndex]);

  // Words mode rendering
  const hasExtras = state.extraChars.length > 0;
  const wordLen = state.words[state.currentWordIndex]
    ? state.words[state.currentWordIndex].endIndex - state.words[state.currentWordIndex].startIndex + 1
    : 0;
  const cursorIsOnExtra = state.inputBuffer.length > wordLen && hasExtras;

  const wordElements = useMemo(() => {
    if (contentMode !== 'words') return null;

    return state.words.map((word, wordIdx) => {
      const chars: React.ReactNode[] = [];

      for (let i = word.startIndex; i <= word.endIndex; i++) {
        const ch = state.characters[i];
        if (!ch) continue;

        let className = 'text-text-dim';
        if (ch.status === 'correct') className = 'text-text-correct';
        else if (ch.status === 'incorrect') className = 'text-text-error underline decoration-text-error/50';
        else if (ch.status === 'missed') className = 'text-text-error/50';

        const isCursorTarget = !cursorIsOnExtra && i === currentCharIndex;

        chars.push(
          <span
            key={i}
            ref={isCursorTarget ? cursorTargetRef : undefined}
            className={className}
          >
            {ch.expected}
          </span>
        );
      }

      if (wordIdx === state.currentWordIndex && state.extraChars.length > 0) {
        state.extraChars.forEach((extra, extraIdx) => {
          const isLast = extraIdx === state.extraChars.length - 1;
          chars.push(
            <span
              key={`extra-${extraIdx}`}
              className="text-text-extra/80 bg-text-error/10"
            >
              {extra}
              {isLast && cursorIsOnExtra && (
                <span ref={cursorTargetRef} className="inline-block w-0" />
              )}
            </span>
          );
        });
      }

      const spaceIndex = word.endIndex + 1;
      if (spaceIndex < state.text.length && state.text[spaceIndex] === ' ') {
        const isCursorOnSpace = !cursorIsOnExtra && spaceIndex === currentCharIndex;
        chars.push(
          <span
            key={`space-${spaceIndex}`}
            ref={isCursorOnSpace ? cursorTargetRef : undefined}
          >
            {' '}
          </span>
        );
      }

      return (
        <span key={wordIdx}>
          {chars}
        </span>
      );
    });
  }, [contentMode, state.words, state.characters, state.currentWordIndex, state.extraChars, state.text, currentCharIndex, cursorIsOnExtra]);

  const isCode = contentMode === 'code';

  return (
    <div className="relative mx-auto w-full max-w-3xl px-4">
      {isCode && codeFileName && (
        <div className="mb-2 text-sm text-text-dim truncate" title={codeFileName}>
          {codeFileName}
        </div>
      )}

      <input
        ref={inputRef}
        className="absolute opacity-0 pointer-events-none"
        style={{ top: 0, left: 0, width: 1, height: 1 }}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        onKeyDown={handleKeyDown}
        tabIndex={0}
      />

      <div
        ref={scrollContainerRef}
        className={`relative overflow-y-auto overflow-x-hidden font-mono leading-relaxed ${
          isCode ? 'text-[15px]' : 'text-2xl'
        }`}
        style={{ height: isCode ? '18em' : '4.875em' }}
      >
        <Caret
          targetRef={cursorTargetRef}
          containerRef={scrollContainerRef}
          status={state.status}
        />
        {isCode ? (
          <pre className="whitespace-pre-wrap">{codeElements}</pre>
        ) : (
          <div>
            {wordElements}
          </div>
        )}
      </div>
    </div>
  );
}
