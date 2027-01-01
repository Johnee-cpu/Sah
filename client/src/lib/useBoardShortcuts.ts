import { useEffect } from 'react';

export interface BoardShortcutHandlers {
  enabled?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onStart?: () => void;
  onEnd?: () => void;
  onFlip?: () => void;
  onHint?: () => void;
  onTogglePlay?: () => void;
}

/**
 * Shared macOS & Windows keyboard shortcuts for chess boards:
 * - ArrowLeft / ArrowRight: step move backward / forward
 * - ArrowUp / ArrowDown (or Home / End): jump to start / end
 * - F: flip board
 * - H: toggle hint / engine arrow
 * - Space: toggle auto-play replay
 */
export function useBoardShortcuts(handlers: BoardShortcutHandlers): void {
  const { enabled = true, onPrev, onNext, onStart, onEnd, onFlip, onHint, onTogglePlay } = handlers;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'ArrowLeft' && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight' && onNext) {
        e.preventDefault();
        onNext();
      } else if ((e.key === 'ArrowUp' || e.key === 'Home') && onStart) {
        e.preventDefault();
        onStart();
      } else if ((e.key === 'ArrowDown' || e.key === 'End') && onEnd) {
        e.preventDefault();
        onEnd();
      } else if ((e.key === 'f' || e.key === 'F') && onFlip) {
        e.preventDefault();
        onFlip();
      } else if ((e.key === 'h' || e.key === 'H') && onHint) {
        e.preventDefault();
        onHint();
      } else if (e.key === ' ' && onTogglePlay) {
        e.preventDefault();
        onTogglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, onPrev, onNext, onStart, onEnd, onFlip, onHint, onTogglePlay]);
}
