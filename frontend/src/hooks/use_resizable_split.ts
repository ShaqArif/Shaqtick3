import { useState, useCallback, useEffect, useRef } from 'react';

const STORAGE_KEY = 'shaqtick_split_top_percent';
const MIN = 20;
const MAX = 80;
const DEFAULT = 66;

function loadStored(): number {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s) {
      const n = parseInt(s, 10);
      if (n >= MIN && n <= MAX) return n;
    }
  } catch {}
  return DEFAULT;
}

function saveStored(p: number) {
  try {
    localStorage.setItem(STORAGE_KEY, String(p));
  } catch {}
}

export function useResizableSplit() {
  const [topPercent, setTopPercent] = useState(loadStored);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const pct = Math.round((y / rect.height) * 100);
      const clamped = Math.max(MIN, Math.min(MAX, pct));
      setTopPercent(clamped);
      saveStored(clamped);
    },
    []
  );

  const handleMouseUp = useCallback(() => {
    setDragging(false);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  const handleDividerMouseDown = useCallback(() => {
    setDragging(true);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove, handleMouseUp]);

  useEffect(() => {
    if (dragging) {
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'row-resize';
    }
    return () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, handleMouseMove, handleMouseUp]);

  return { containerRef, topPercent, dragging, handleDividerMouseDown };
}
