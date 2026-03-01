import { useEffect, useRef } from 'react';
import type { TestStatus } from '../types';

interface CaretProps {
  targetRef: React.RefObject<HTMLSpanElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  status: TestStatus;
}

export function Caret({ targetRef, containerRef, status }: CaretProps) {
  const caretRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function update() {
      const target = targetRef.current;
      const container = containerRef.current;
      const caret = caretRef.current;
      if (!target || !container || !caret) return;

      const targetRect = target.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      caret.style.left = `${targetRect.left - containerRect.left}px`;
      caret.style.top = `${targetRect.top - containerRect.top + container.scrollTop}px`;
      caret.style.height = `${targetRect.height}px`;
    }

    update();
    const id = requestAnimationFrame(update);
    return () => cancelAnimationFrame(id);
  });

  const isBlinking = status === 'idle';

  return (
    <div
      ref={caretRef}
      className="pointer-events-none absolute z-10 w-[2px] rounded-full bg-caret"
      style={{
        transition: 'left 80ms ease-out, top 80ms ease-out',
        animation: isBlinking ? 'blink 1s ease-in-out infinite' : 'none',
      }}
    />
  );
}
