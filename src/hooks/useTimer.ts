import { useRef, useCallback, useEffect } from 'react';

interface UseTimerOptions {
  duration: number;
  onTick: (elapsed: number, remaining: number) => void;
  onFinish: () => void;
}

export function useTimer({ duration, onTick, onFinish }: UseTimerOptions) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const onTickRef = useRef(onTick);
  const onFinishRef = useRef(onFinish);
  const durationRef = useRef(duration);

  useEffect(() => { onTickRef.current = onTick; }, [onTick]);
  useEffect(() => { onFinishRef.current = onFinish; }, [onFinish]);
  useEffect(() => { durationRef.current = duration; }, [duration]);

  const start = useCallback(() => {
    if (intervalRef.current) return;
    startTimeRef.current = Date.now();

    intervalRef.current = setInterval(() => {
      if (!startTimeRef.current) return;
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const remaining = Math.max(0, durationRef.current - elapsed);

      onTickRef.current(elapsed, remaining);

      if (remaining <= 0) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        onFinishRef.current();
      }
    }, 200);
  }, []);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    startTimeRef.current = null;
  }, []);

  const getElapsed = useCallback(() => {
    if (!startTimeRef.current) return 0;
    return (Date.now() - startTimeRef.current) / 1000;
  }, []);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return { start, stop, getElapsed };
}
