import React from 'react';
import { cpToWinProb } from '@sah/shared';

interface EvalBarProps {
  evalCp: number;
  orientation?: 'w' | 'b';
}

export const EvalBar: React.FC<EvalBarProps> = ({ evalCp, orientation = 'w' }) => {
  const whitePct = cpToWinProb(evalCp);
  const label =
    Math.abs(evalCp) >= 10000
      ? evalCp > 0
        ? '+M'
        : '-M'
      : `${evalCp >= 0 ? '+' : ''}${(evalCp / 100).toFixed(1)}`;

  const topIsWhite = orientation === 'b';
  const topPct = topIsWhite ? whitePct : 100 - whitePct;

  return (
    <div className="relative w-6 sm:w-7 rounded-lg overflow-hidden border border-[var(--border)] bg-[#141a22] flex flex-col self-stretch shrink-0 min-h-[220px]">
      <div
        className="w-full transition-all duration-300"
        style={{
          height: `${topPct}%`,
          backgroundColor: topIsWhite ? '#f1f5f9' : '#1b222c',
        }}
      />
      <div
        className="w-full flex-1 transition-all duration-300"
        style={{
          backgroundColor: topIsWhite ? '#1b222c' : '#f1f5f9',
        }}
      />
      <span
        className={`absolute left-0 right-0 text-center font-mono-num text-[9px] font-bold pointer-events-none ${
          evalCp >= 0
            ? topIsWhite
              ? 'top-1 text-[#0f172a]'
              : 'bottom-1 text-[#0f172a]'
            : topIsWhite
              ? 'bottom-1 text-[#f1f5f9]'
              : 'top-1 text-[#f1f5f9]'
        }`}
      >
        {label}
      </span>
    </div>
  );
};
