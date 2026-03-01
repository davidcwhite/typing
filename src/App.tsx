import { useState, useEffect, useCallback, useRef } from 'react';
import type { TimedDuration, TestConfig, TestResult, ContentMode } from './types';
import { useTypingEngine } from './hooks/useTypingEngine';
import { useTimer } from './hooks/useTimer';
import { buildTestResult, calculateWpm, calculateAccuracy } from './engine/wpmCalculator';
import { parseRepoUrl, fetchRandomFile, getOfflineFile } from './engine/githubFetcher';
import { Header } from './components/Header';
import { StatsBar } from './components/StatsBar';
import { TypingArea } from './components/TypingArea';
import { ResultsScreen } from './components/ResultsScreen';
import { HintBar } from './components/HintBar';

export default function App() {
  const [duration, setDuration] = useState<TimedDuration>(30);
  const [contentMode, setContentMode] = useState<ContentMode>('words');
  const [grammar, setGrammar] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [codeFileName, setCodeFileName] = useState('');
  const [isLoadingCode, setIsLoadingCode] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [tabPressed, setTabPressed] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number>(duration);
  const [uiVisible, setUiVisible] = useState(true);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const config: TestConfig = {
    contentMode,
    durationMode: 'timed',
    timedDuration: duration,
    grammar,
    repoUrl: repoUrl || undefined,
    fileName: codeFileName || undefined,
  };
  const configRef = useRef(config);
  configRef.current = config;

  const engine = useTypingEngine(config);
  const { state, handleChar, handleBackspace, reset, setMode, setGrammar: setEngineGrammar, finish, updateElapsed, setOnStart } = engine;

  const onTimerTick = useCallback(
    (elapsed: number, remaining: number) => {
      setTimeRemaining(remaining);
      updateElapsed(elapsed);
    },
    [updateElapsed]
  );

  const onTimerFinish = useCallback(() => {
    finish();
  }, [finish]);

  const timer = useTimer({
    duration,
    onTick: onTimerTick,
    onFinish: onTimerFinish,
  });

  useEffect(() => {
    if (state.status === 'finished' && !result) {
      setResult(buildTestResult(state, configRef.current));
      setUiVisible(true);
      timer.stop();
    }
  }, [state.status, result, timer]);

  useEffect(() => {
    setOnStart(() => {
      timer.start();
      setTimeRemaining(duration);
      fadeTimerRef.current = setTimeout(() => setUiVisible(false), 2000);
    });
  }, [timer.start, duration, setOnStart]);

  const liveWpm = calculateWpm(state.correctChars, state.elapsed);
  const liveAccuracy = calculateAccuracy(state.correctChars, state.totalKeystrokes);

  useEffect(() => {
    if (state.status !== 'running') return;
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    setUiVisible(true);
    fadeTimerRef.current = setTimeout(() => setUiVisible(false), 2000);
  }, [state.totalKeystrokes, state.status]);

  const handleRestart = useCallback(() => {
    timer.stop();
    reset();
    setResult(null);
    setTimeRemaining(duration);
    setTabPressed(false);
    setUiVisible(true);
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
  }, [timer, reset, duration]);

  const handleDurationChange = useCallback(
    (d: TimedDuration) => {
      setDuration(d);
      timer.stop();
      reset();
      setResult(null);
      setTimeRemaining(d);
      setUiVisible(true);
    },
    [timer, reset]
  );

  const handleGrammarChange = useCallback(
    (g: boolean) => {
      setGrammar(g);
      setEngineGrammar(g);
      timer.stop();
      reset();
      setResult(null);
      setTimeRemaining(duration);
      setUiVisible(true);
    },
    [timer, reset, duration, setEngineGrammar]
  );

  const loadCodeFromRepo = useCallback(async (url: string) => {
    const offlineFile = getOfflineFile(url);
    if (offlineFile) {
      setCodeFileName(offlineFile.path);
      timer.stop();
      reset(offlineFile.content);
      setResult(null);
      setTimeRemaining(duration);
      setUiVisible(true);
      return;
    }

    const parsed = parseRepoUrl(url);
    if (!parsed) return;

    setIsLoadingCode(true);
    setCodeFileName('');
    try {
      const file = await fetchRandomFile(parsed.owner, parsed.repo);
      setCodeFileName(file.path);
      timer.stop();
      reset(file.content);
      setResult(null);
      setTimeRemaining(duration);
      setUiVisible(true);
    } catch (err) {
      console.error('Failed to fetch code:', err);
      setCodeFileName('error loading file');
    } finally {
      setIsLoadingCode(false);
    }
  }, [timer, reset, duration]);

  const handleContentModeChange = useCallback((mode: ContentMode) => {
    setContentMode(mode);
    setMode(mode);
    timer.stop();
    setResult(null);
    setTimeRemaining(duration);
    setUiVisible(true);

    if (mode === 'words') {
      setCodeFileName('');
      setRepoUrl('');
      reset();
    }
  }, [timer, reset, duration, setMode]);

  const handleRepoUrlChange = useCallback((url: string) => {
    setRepoUrl(url);
    loadCodeFromRepo(url);
  }, [loadCodeFromRepo]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleRestart();
        return;
      }

      if (contentMode === 'code' && state.status === 'running') return;

      if (e.key === 'Tab') {
        e.preventDefault();
        setTabPressed(true);
        if (tabTimeoutRef.current) clearTimeout(tabTimeoutRef.current);
        tabTimeoutRef.current = setTimeout(() => setTabPressed(false), 1000);
        return;
      }

      if (e.key === 'Enter' && tabPressed) {
        e.preventDefault();
        setTabPressed(false);
        handleRestart();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tabPressed, handleRestart, contentMode, state.status]);

  const showResults = state.status === 'finished' && result;
  const showStats = state.status === 'running';
  const headerVisible = uiVisible || state.status !== 'running';

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        contentMode={contentMode}
        onContentModeChange={handleContentModeChange}
        duration={duration}
        onDurationChange={handleDurationChange}
        grammar={grammar}
        onGrammarChange={handleGrammarChange}
        repoUrl={repoUrl}
        onRepoUrlChange={handleRepoUrlChange}
        isLoadingCode={isLoadingCode}
        codeFileName={codeFileName}
        visible={headerVisible}
      />

      <main className="flex flex-1 flex-col items-center justify-center gap-6 pb-20">
        {isLoadingCode ? (
          <div className="text-text-dim animate-pulse text-lg">
            Fetching code from GitHub...
          </div>
        ) : showResults ? (
          <ResultsScreen result={result} />
        ) : (
          <>
            <StatsBar
              wpm={liveWpm}
              accuracy={liveAccuracy}
              timeRemaining={timeRemaining}
              visible={showStats}
            />
            <TypingArea
              state={state}
              contentMode={contentMode}
              codeFileName={codeFileName}
              onChar={handleChar}
              onBackspace={handleBackspace}
            />
          </>
        )}
      </main>

      <HintBar
        status={state.status}
        tabPressed={tabPressed}
        visible={headerVisible}
      />
    </div>
  );
}
