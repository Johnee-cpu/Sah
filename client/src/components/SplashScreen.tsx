import React, { useEffect, useState } from 'react';
import { stockfishClient } from '../lib/stockfishWorker';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';

interface SplashScreenProps {
  onDone: () => void;
}

const DURATION_MS = 5000;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone }) => {
  const { settings } = useApp();
  const t = getPack(settings.language);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [canSkip, setCanSkip] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    stockfishClient.init().catch(() => {});

    const start = performance.now();
    const tick = setInterval(() => {
      const ms = Math.min(DURATION_MS, performance.now() - start);
      setElapsedMs(ms);
      if (ms >= 1500) setCanSkip(true);
      if (ms >= DURATION_MS) {
        clearInterval(tick);
        setFading(true);
        setTimeout(onDone, 360);
      }
    }, 60);

    return () => clearInterval(tick);
  }, [onDone]);

  const progressPct = Math.min(100, (elapsedMs / DURATION_MS) * 100);
  const sec = (elapsedMs / 1000).toFixed(1);
  const statusText =
    elapsedMs < 1600
      ? t.splash.crafting
      : elapsedMs < 3600
        ? t.splash.warming
        : t.splash.ready;

  return (
    <div
      className={`fixed inset-0 z-[100] sah-wood-bg p-4 sm:p-6 flex items-stretch justify-stretch overflow-hidden transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-label="Sah Chess loading splash screen"
    >
      {/* 1.5px Brass Perimeter Frame */}
      <div className="relative flex-1 flex flex-col items-center justify-between py-8 px-6 border-[1.5px] border-[var(--brass)] rounded-[4px] shadow-[inset_0_0_0_4px_var(--wood-deep),inset_0_0_0_5px_rgba(181,148,91,0.4)]">
        {/* Top Badge + Skip */}
        <div className="relative z-10 w-full max-w-md flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-[var(--forest)] border-[1.5px] border-[var(--brass-bright)] text-[11px] font-display text-[#F5EBD6]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--brass-bright)] animate-pulse" />
            STOCKFISH 19 &amp; MAIA
          </div>
          {canSkip && (
            <button
              onClick={() => {
                setFading(true);
                setTimeout(onDone, 220);
              }}
              className="sah-btn px-3 py-1 text-xs"
            >
              {t.splash.skip}
            </button>
          )}
        </div>

        {/* Center Brass-and-Parchment Knight Medallion */}
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <div className="relative w-32 h-32 rounded-[4px] bg-[var(--parchment)] border-[2px] border-[var(--brass-bright)] shadow-[inset_0_0_0_4px_var(--parchment),inset_0_0_0_5.5px_rgba(181,148,91,0.65),0_8px_24px_rgba(0,0,0,0.55)] flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-24 h-24">
                <path className="sah-crown-drop" d="M35 22 L41 13 L50 19 L59 13 L65 22 Z" fill="#B5945B" />
                <path
                  className="sah-knight-draw"
                  d="M30 82 L72 82 L70 72 C67 56 68 42 59 33 C54 28 45 27 38 30 L34 26 L33 34 C28 38 25 45 26 51 C28 54 33 54 38 51 L43 48 C41 56 35 63 31 72 Z"
                  fill="rgba(30, 70, 50, 0.14)"
                  stroke="#1E1915"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle className="sah-crown-drop" cx="41" cy="39" r="2.4" fill="#1E4632" />
              </svg>
            </div>
          </div>

          <div className="mt-6 sah-fade-up">
            <div className="font-display text-5xl sm:text-6xl tracking-[0.26em] text-[var(--text-on-wood)]">SAH</div>
            <div className="font-display text-xs tracking-[0.22em] text-[var(--brass-bright)] mt-2">
              {t.splash.tagline}
            </div>
          </div>
          <p className="font-body text-sm text-[var(--text-muted-wood)] mt-3 max-w-sm leading-relaxed">
            {t.splash.features}
          </p>
        </div>

        {/* Brass-Framed Loading Bar */}
        <div className="relative z-10 w-full max-w-md space-y-2">
          <div className="flex items-center justify-between text-xs font-mono-num text-[var(--text-muted-wood)]">
            <span className="font-body">{statusText}</span>
            <span>{sec}s / 5.0s</span>
          </div>
          <div className="h-2.5 w-full rounded-[4px] bg-[var(--parchment-alt)] border-[1.5px] border-[var(--brass)] overflow-hidden p-[1px]">
            <div
              className="h-full rounded-[2px] bg-[var(--forest)] transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
