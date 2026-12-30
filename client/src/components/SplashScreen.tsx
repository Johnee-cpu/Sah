import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onDone: () => void;
  durationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone, durationMs = 3800 }) => {
  const [elapsed, setElapsed] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const id = setInterval(() => {
      const e = performance.now() - start;
      setElapsed(Math.min(e, durationMs));
      if (e >= durationMs - 350) setFading(true);
      if (e >= durationMs) {
        clearInterval(id);
        onDone();
      }
    }, 50);
    return () => clearInterval(id);
  }, [durationMs, onDone]);

  const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));

  return (
    <div
      onClick={onDone}
      role="dialog"
      aria-label="GrandSquare Chess Loading"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden text-[var(--text-on-wood)] select-none cursor-pointer transition-opacity duration-350 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#23150D',
        backgroundImage: `radial-gradient(ellipse 68% 62% at 50% 42%, rgba(212, 165, 95, 0.16) 0%, rgba(35, 21, 13, 0.12) 55%, rgba(12, 6, 3, 0.72) 100%), url('/assets/walnut-splash-bg.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Soft Circular Studio Light Glow Gliding Across the Screen */}
      <div
        className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="sah-light-sweep w-[62vmin] h-[62vmin] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 242, 204, 0.34) 0%, rgba(235, 194, 120, 0.17) 38%, rgba(212, 165, 95, 0.05) 65%, transparent 78%)',
            filter: 'blur(24px)',
          }}
        />
      </div>

      {/* Double-ruled antique brass perimeter frame with corner notches */}
      <div className="pointer-events-none fixed inset-3 sm:inset-5 z-10 border-[1.5px] border-[var(--brass)] rounded-[2px]">
        <div className="absolute inset-[4px] border border-[var(--brass)]/55 rounded-[1px]" />
        <div className="absolute -top-[1px] -left-[1px] w-3.5 h-3.5 border-r border-b border-[var(--brass-bright)] bg-[#23150D]/80" />
        <div className="absolute -top-[1px] -right-[1px] w-3.5 h-3.5 border-l border-b border-[var(--brass-bright)] bg-[#23150D]/80" />
        <div className="absolute -bottom-[1px] -left-[1px] w-3.5 h-3.5 border-r border-t border-[var(--brass-bright)] bg-[#23150D]/80" />
        <div className="absolute -bottom-[1px] -right-[1px] w-3.5 h-3.5 border-l border-t border-[var(--brass-bright)] bg-[#23150D]/80" />
      </div>

      {/* Main Centered Stack */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-2xl w-full">
        {/* Large Ornate Brass Baroque Knight Medallion */}
        <img
          src="/assets/grandsquare-medallion.png"
          alt="GrandSquare Chess Medallion"
          className="w-56 h-56 sm:w-72 sm:h-72 object-contain drop-shadow-[0_16px_32px_rgba(0,0,0,0.75)] mb-1"
        />

        {/* Large Embossed Metallic Gold Title */}
        <h1
          className="font-display text-4xl sm:text-6xl font-bold tracking-[0.12em] leading-none"
          style={{
            background: 'linear-gradient(180deg, #FFF0C2 0%, #E0BE78 46%, #A37B39 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.75))',
          }}
        >
          GRANDSQUARE
        </h1>
        <div
          className="font-display text-sm sm:text-lg font-bold tracking-[0.42em] mt-1 mb-4"
          style={{
            background: 'linear-gradient(180deg, #F8E3AA 0%, #C99F52 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.7))',
          }}
        >
          CHESS
        </div>

        {/* Centered Forest-Green Brass-Bordered Badge */}
        <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-[4px] bg-[var(--forest)] border-[1.5px] border-[var(--brass-bright)] shadow-[0_4px_14px_rgba(0,0,0,0.55)] mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--brass-bright)]" />
          <span className="font-display text-xs sm:text-sm tracking-[0.14em] text-[#F5EBD6]">
            STOCKFISH 19 &amp; MAIA
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--brass-bright)]" />
        </div>

        {/* Club Subtitle */}
        <p className="font-display text-xs sm:text-sm tracking-[0.16em] text-[#F5EBD6]/95 leading-relaxed mb-7 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
          THE CHESS CLUB IN YOUR POCKET
          <br />
          <span className="text-[#DFC9A4]">CLASSIC COMPUTER CHESS</span>
        </p>

        {/* Riveted Brass Progress Bar */}
        <div className="w-full max-w-md space-y-2">
          <div className="font-display text-[11px] sm:text-xs tracking-[0.22em] text-[#DFC9A4]">
            LOADING...
          </div>
          <div className="relative h-4 rounded-full bg-[#1A0F09]/90 border-[1.5px] border-[var(--brass-bright)] p-[2.5px] shadow-[inset_0_2px_5px_rgba(0,0,0,0.8),0_3px_10px_rgba(0,0,0,0.6)]">
            <div
              className="h-full rounded-full transition-all duration-75"
              style={{
                width: `${pct}%`,
                background: 'linear-gradient(180deg, #FAE3A7 0%, #CFA352 55%, #8F6B2D 100%)',
                boxShadow: '0 0 12px rgba(212, 180, 117, 0.65)',
              }}
            />
          </div>
          <div className="font-display text-[11px] sm:text-xs tracking-[0.16em] text-[#DFC9A4]">
            {pct < 45
              ? 'INITIALIZING CHESS ENGINE...'
              : pct < 85
                ? 'PREPARING BOARD & PIECES...'
                : 'READY TO PLAY'}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 font-display text-[10px] tracking-[0.18em] text-[#C6B293]/85 leading-relaxed">
          EST. 2024 • GRANDSQUARE CHESS
          <br />
          POWERED BY STOCKFISH &amp; MAIA
        </div>
      </div>
    </div>
  );
};
