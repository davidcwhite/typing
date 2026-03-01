import type { TestResult } from '../types';

interface ResultsScreenProps {
  result: TestResult;
}

export function ResultsScreen({ result }: ResultsScreenProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl animate-[fadeSlideUp_0.4s_ease-out] flex-col items-center gap-8 px-4">
      {/* Headline stats */}
      <div className="flex w-full items-start justify-center gap-12">
        <StatCard value={result.wpm} label="wpm" />
        <StatCard value={`${result.accuracy.toFixed(1)}%`} label="accuracy" />
        <StatCard value={result.rawWpm} label="raw wpm" />
      </div>

      {/* Character breakdown */}
      <div className="flex w-full justify-center gap-8 rounded-lg bg-surface px-6 py-4 text-sm">
        <CharStat value={result.correctChars} label="correct" className="text-green" />
        <CharStat value={result.incorrectChars} label="incorrect" className="text-text-error" />
        <CharStat value={result.extraChars} label="extra" className="text-text-extra" />
        <CharStat value={result.missedChars} label="missed" className="text-text-dim" />
      </div>

      {/* Test info */}
      <div className="text-text-dim text-sm">
        {result.config.contentMode} {result.config.timedDuration}s &middot; {Math.round(result.elapsed)}s elapsed
      </div>

      {/* Restart hint */}
      <div className="text-text-dim mt-4 text-sm">
        <kbd className="rounded bg-surface px-2 py-0.5 text-text">Tab</kbd>
        {' + '}
        <kbd className="rounded bg-surface px-2 py-0.5 text-text">Enter</kbd>
        {' to restart'}
      </div>
    </div>
  );
}

function StatCard({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-accent text-5xl font-bold tabular-nums">{value}</span>
      <span className="text-text-dim text-sm">{label}</span>
    </div>
  );
}

function CharStat({ value, label, className }: { value: number; label: string; className: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className={`text-lg font-bold tabular-nums ${className}`}>{value}</span>
      <span className="text-text-dim">{label}</span>
    </div>
  );
}
