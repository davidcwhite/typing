interface StatsBarProps {
  wpm: number;
  accuracy: number;
  timeRemaining: number;
  visible: boolean;
}

export function StatsBar({ wpm, accuracy, timeRemaining, visible }: StatsBarProps) {
  if (!visible) return null;

  return (
    <div className="flex items-center justify-center gap-10 pb-4 text-sm">
      <div className="flex items-baseline gap-2">
        <span className="text-accent text-2xl font-bold tabular-nums">{wpm}</span>
        <span className="text-text-dim">wpm</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-accent text-2xl font-bold tabular-nums">{accuracy.toFixed(1)}%</span>
        <span className="text-text-dim">acc</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-accent text-2xl font-bold tabular-nums">{timeRemaining}</span>
        <span className="text-text-dim">s</span>
      </div>
    </div>
  );
}
