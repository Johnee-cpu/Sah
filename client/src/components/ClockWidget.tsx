import React from 'react';

export function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped < 10_000) {
    const secs = Math.floor(clamped / 1000);
    const tenths = Math.floor((clamped % 1000) / 100);
    return `0:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  const totalSec = Math.floor(clamped / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface ClockWidgetProps {
  ms: number;
  active: boolean;
  label?: string;
}

export const ClockWidget: React.FC<ClockWidgetProps> = ({ ms, active, label }) => {
  const low = ms < 20_000 && ms > 0;
  return (
    <div
      className={`px-3 py-1.5 rounded-xl font-mono-num text-sm sm:text-base font-bold border transition flex items-center gap-2 shrink-0 ${
        active
          ? low
            ? 'bg-[var(--danger)] text-white border-[var(--danger)] animate-pulse'
            : 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
          : 'bg-[var(--bg-elev)] text-[var(--fg-muted)] border-[var(--border)]'
      }`}
    >
      {label && <span className="text-[11px] font-sans font-medium opacity-80">{label}</span>}
      <span>{formatClock(ms)}</span>
    </div>
  );
};
