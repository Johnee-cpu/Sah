import React, { useEffect, useState } from 'react';
import { stockfishClient } from '../lib/stockfishWorker';

interface SplashScreenProps {
  onDone: () => void;
}

const DURATION_MS = 5000;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone }) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [canSkip, setCanSkip] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // Pre-warm offline Stockfish 19 WASM during the 5-second splash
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
      ? 'Crafting board & pieces…'
      : elapsedMs < 3600
        ? 'Warming Stockfish 19 WASM…'
        : 'Ready to play';

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between py-12 px-6 overflow-hidden transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 20% 0%, rgba(16, 185, 129, 0.18), transparent 45%), radial-gradient(circle at 85% 100%, rgba(245, 158, 11, 0.14), transparent 45%), #070b10',
        color: '#f8fafc',
      }}
      role="status"
      aria-label="Sah Chess loading splash screen"
    >
      {/* Subtle Animated 8x8 Chessboard Grid Backdrop */}
      <div className="absolute inset-0 grid grid-cols-8 grid-rows-8 pointer-events-none opacity-60">
        {Array.from({ length: 64 }).map((_, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          return (
            <div
              key={idx}
              className={(r + c) % 2 === 0 ? 'bg-emerald-400/10 sah-tile-wave' : ''}
              style={{ animationDelay: `${((r + c) * 0.16).toFixed(2)}s` }}
            />
          );
        })}
      </div>

      {/* Top Badge + Skip */}
      <div className="relative z-10 w-full max-w-sm flex items-center justify-between">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold text-emerald-300">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          OFFLINE STOCKFISH 19
        </div>
        {canSkip && (
          <button
            onClick={() => {
              setFading(true);
              setTimeout(onDone, 220);
            }}
            className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer transition"
          >
            Skip →
          </button>
        )}
      </div>

      {/* Center Animated Chess Motif Emblem */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="relative w-40 h-40 flex items-center justify-center">
          <div className="absolute inset-2 rounded-full bg-emerald-500/25 blur-2xl sah-aura-pulse" />
          <div className="relative w-32 h-32 rounded-3xl bg-[#111822]/90 border border-emerald-400/35 shadow-[0_0_40px_rgba(16,185,129,0.28)] flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-24 h-24">
              <defs>
                <linearGradient id="sahSplashGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="55%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              <path className="sah-crown-drop" d="M35 22 L41 13 L50 19 L59 13 L65 22 Z" fill="#f59e0b" />
              <path
                className="sah-knight-draw"
                d="M30 82 L72 82 L70 72 C67 56 68 42 59 33 C54 28 45 27 38 30 L34 26 L33 34 C28 38 25 45 26 51 C28 54 33 54 38 51 L43 48 C41 56 35 63 31 72 Z"
                fill="rgba(16,185,129,0.14)"
                stroke="url(#sahSplashGrad)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle className="sah-crown-drop" cx="41" cy="39" r="2.2" fill="#f8fafc" />
            </svg>
          </div>
        </div>

        <div className="mt-6 sah-fade-up">
          <div className="text-4xl sm:text-5xl font-black tracking-[0.24em] text-white">SAH</div>
          <div className="text-xs uppercase tracking-[0.3em] text-emerald-400 mt-2 font-semibold">
            Master Every Move
          </div>
        </div>
        <p className="text-xs text-slate-400 mt-3 max-w-xs leading-relaxed">
          120+ openings from move 1 · Staunton &amp; Merida · 9-language Voice Control · Offline Stockfish 19
        </p>
      </div>

      {/* 5-Second Progress Bar */}
      <div className="relative z-10 w-full max-w-sm space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
          <span>{statusText}</span>
          <span>{sec}s / 5.0s</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-400 transition-[width] duration-75"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
