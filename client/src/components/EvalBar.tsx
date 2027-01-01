import React from 'react';
import { cpToWinProb, type WdlStats } from '@sah/shared';

interface EvalBarProps {
  evalCp: number;
  orientation?: 'w' | 'b';
  wdl?: WdlStats;
  showWdl?: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = ({ evalCp, orientation = 'w', wdl, showWdl = true }) => {
  const whitePct = cpToWinProb(evalCp);
  const label =
    Math.abs(evalCp) >= 10000
      ? evalCp > 0
        ? '+M'
        : '-M'
      : `${evalCp >= 0 ? '+' : ''}${(evalCp / 100).toFixed(1)}`;

  const topIsWhite = orientation === 'b';
  const topPct = topIsWhite ? whitePct : 100 - whitePct;

  const wPct = wdl ? Math.round(wdl.win / 10) : Math.round(whitePct);
  const lPct = wdl ? Math.round(wdl.loss / 10) : Math.round(100 - whitePct);
  const dPct = wdl ? Math.max(0, 100 - wPct - lPct) : 0;

  return (
    <div className="flex flex-col items-center gap-1 self-stretch shrink-0">
      <div className="relative flex-1 w-6 sm:w-7 rounded-[4px] overflow-hidden border-[1.5px] border-[var(--brass)] bg-[#1b1612] flex flex-col min-h-[200px]">
        <div
          className="w-full transition-all duration-300"
          style={{
            height: `${topPct}%`,
            backgroundColor: topIsWhite ? '#f5ebd6' : '#1b1612',
          }}
        />
        <div
          className="w-full flex-1 transition-all duration-300"
          style={{
            backgroundColor: topIsWhite ? '#1b1612' : '#f5ebd6',
          }}
        />
        <span
          className={`absolute left-0 right-0 text-center font-mono-num text-[9px] font-bold pointer-events-none ${
            evalCp >= 0
              ? topIsWhite
                ? 'top-1 text-[#1e1915]'
                : 'bottom-1 text-[#1e1915]'
              : topIsWhite
                ? 'bottom-1 text-[#f5ebd6]'
                : 'top-1 text-[#f5ebd6]'
          }`}
        >
          {label}
        </span>
      </div>
      {showWdl && wdl && (
        <div
          className="w-6 sm:w-7 rounded-[3px] overflow-hidden border border-[var(--brass)]/70 flex flex-col text-[7px] leading-none font-mono-num font-bold text-center select-none"
          title={`W ${wPct}% / D ${dPct}% / L ${lPct}%`}
          aria-label={`Win ${wPct}%, Draw ${dPct}%, Loss ${lPct}%`}
        >
          <div className="bg-[#f5ebd6] text-[#1e1915] py-[2px]">{wPct}</div>
          <div className="bg-[#8a8172] text-[#f5ebd6] py-[2px]">{dPct}</div>
          <div className="bg-[#1b1612] text-[#f5ebd6] py-[2px]">{lPct}</div>
        </div>
      )}
    </div>
  );
};

