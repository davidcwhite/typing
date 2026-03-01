import { useState } from 'react';
import type { TimedDuration, ContentMode, PresetRepo } from '../types';

interface ModeSelectorProps {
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
}

const DURATIONS: TimedDuration[] = [15, 30, 60];

const PRESET_REPOS: PresetRepo[] = [
  { label: 'Flask', url: 'https://github.com/pallets/flask' },
  { label: 'FastAPI', url: 'https://github.com/fastapi/fastapi' },
  { label: 'Lodash', url: 'https://github.com/lodash/lodash' },
];

export function ModeSelector({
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
}: ModeSelectorProps) {
  const [customUrl, setCustomUrl] = useState('');

  const handleCustomSubmit = () => {
    const url = customUrl.trim();
    if (url) {
      onRepoUrlChange(url);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleCustomSubmit();
    }
    e.stopPropagation();
  };

  const item = (active: boolean) =>
    `px-2 py-1 text-sm transition-colors duration-150 ${
      active ? 'text-accent' : 'text-text-dim hover:text-text'
    }`;

  const sep = 'text-text-dim/40 mx-1.5 select-none text-sm';

  return (
    <div className="flex flex-wrap items-center gap-0.5">
      <button onClick={() => onContentModeChange('words')} className={item(contentMode === 'words')}>
        words
      </button>
      <button onClick={() => onContentModeChange('code')} className={item(contentMode === 'code')}>
        code
      </button>

      <span className={sep}>|</span>

      {DURATIONS.map((d) => (
        <button key={d} onClick={() => onDurationChange(d)} className={item(duration === d)}>
          {d}s
        </button>
      ))}

      {contentMode === 'words' && (
        <>
          <span className={sep}>|</span>
          <button onClick={() => onGrammarChange(!grammar)} className={item(grammar)}>
            grammar
          </button>
        </>
      )}

      {contentMode === 'code' && (
        <>
          <span className={sep}>|</span>

          {PRESET_REPOS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => onRepoUrlChange(preset.url)}
              className={item(repoUrl === preset.url)}
            >
              {preset.label}
            </button>
          ))}

          <input
            type="text"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            onClick={(e) => e.stopPropagation()}
            onFocus={(e) => e.stopPropagation()}
            placeholder="owner/repo"
            className="ml-1 w-28 sm:w-36 border-b border-text-dim/30 bg-transparent px-1 py-0.5 text-sm text-text placeholder-text-dim/40 outline-none transition-colors duration-150 focus:border-accent/60"
          />

          {isLoadingCode && (
            <span className="ml-1 text-sm text-text-dim animate-pulse">...</span>
          )}
          {!isLoadingCode && codeFileName && (
            <span className="ml-1 max-w-32 truncate text-sm text-text-dim/60" title={codeFileName}>
              {codeFileName}
            </span>
          )}
        </>
      )}
    </div>
  );
}
