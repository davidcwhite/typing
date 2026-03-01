import type { TestStatus } from '../types';

interface HintBarProps {
  status: TestStatus;
  tabPressed: boolean;
  visible: boolean;
}

export function HintBar({ status, tabPressed, visible }: HintBarProps) {
  let hint = '';
  if (status === 'idle') {
    hint = 'Start typing to begin';
  } else if (status === 'running') {
    if (tabPressed) {
      hint = 'Press Enter to restart';
    } else {
      hint = 'Tab + Enter to restart · Esc to reset';
    }
  } else if (status === 'finished') {
    hint = 'Tab + Enter to restart';
  }

  return (
    <div
      className="flex items-center justify-center py-4 text-text-dim text-sm transition-opacity duration-500"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {hint}
    </div>
  );
}
