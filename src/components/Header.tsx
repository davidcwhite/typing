import { ModeSelector } from './ModeSelector';
import type { TimedDuration, ContentMode } from '../types';

interface HeaderProps {
  contentMode: ContentMode;
  onContentModeChange: (mode: ContentMode) => void;
  duration: TimedDuration;
  onDurationChange: (d: TimedDuration) => void;
  grammar: boolean;
  onGrammarChange: (g: boolean) => void;
  repoUrl: string;
  onRepoUrlChange: (url: string) => void;
  isLoadingCode: boolean;
  codeFileName: string;
  visible: boolean;
}

export function Header({
  contentMode,
  onContentModeChange,
  duration,
  onDurationChange,
  grammar,
  onGrammarChange,
  repoUrl,
  onRepoUrlChange,
  isLoadingCode,
  codeFileName,
  visible,
}: HeaderProps) {
  return (
    <header
      className="mx-auto w-full max-w-5xl flex items-center justify-between px-6 sm:px-10 py-6 transition-opacity duration-500"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <div className="text-accent text-xl font-bold tracking-tight">
        Touchtype
      </div>
      <ModeSelector
        contentMode={contentMode}
        onContentModeChange={onContentModeChange}
        duration={duration}
        onDurationChange={onDurationChange}
        grammar={grammar}
        onGrammarChange={onGrammarChange}
        repoUrl={repoUrl}
        onRepoUrlChange={onRepoUrlChange}
        isLoadingCode={isLoadingCode}
        codeFileName={codeFileName}
      />
    </header>
  );
}
