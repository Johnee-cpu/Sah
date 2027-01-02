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
      className={`sah-clock px-3 py-1.5 rounded-[4px] text-sm sm:text-base font-bold border-[1.5px] transition flex items-center gap-2 shrink-0 ${
        active
          ? low
            ? 'bg-[var(--danger)] text-white border-[var(--brass-bright)] animate-pulse'
            : 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)] shadow-sm'
          : 'bg-[var(--parchment-alt)] text-[var(--ink)] border-[var(--brass)]'
      }`}
    >
      {label && <span className="text-[11px] font-display opacity-80">{label}</span>}
      <span>{formatClock(ms)}</span>
    </div>
  );
};
