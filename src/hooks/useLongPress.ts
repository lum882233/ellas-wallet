import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

const DEFAULT_HOLD_MS = 3000;
const MAX_MOVE_PX = 10;

export function useLongPress(onLongPress: () => void, holdMs: number = DEFAULT_HOLD_MS) {
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const triggeredRef = useRef(false);
  const callbackRef = useRef(onLongPress);
  useEffect(() => {
    callbackRef.current = onLongPress;
  }, [onLongPress]);

  const [isHolding, setIsHolding] = useState(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
    setIsHolding(false);
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      clearTimer();
      triggeredRef.current = false;
      startPosRef.current = { x: e.clientX, y: e.clientY };
      setIsHolding(true);

      timerRef.current = window.setTimeout(() => {
        triggeredRef.current = true;
        clearTimer();
        callbackRef.current();
      }, holdMs);
    },
    [clearTimer, holdMs]
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent) => {
      if (!startPosRef.current) return;
      const dx = Math.abs(e.clientX - startPosRef.current.x);
      const dy = Math.abs(e.clientY - startPosRef.current.y);
      if (dx > MAX_MOVE_PX || dy > MAX_MOVE_PX) {
        clearTimer();
      }
    },
    [clearTimer]
  );

  const onPointerUp = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const onPointerLeave = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const onPointerCancel = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const onContextMenu = useCallback((e: React.MouseEvent) => {
    if (isHolding || triggeredRef.current) {
      e.preventDefault();
    }
  }, [isHolding]);

  return {
    isHolding,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerLeave,
      onPointerCancel,
      onContextMenu,
    },
  };
}
