import React from 'react';
import type { PieceSetId } from '@sah/shared';

interface PieceProps {
  color: 'w' | 'b';
  type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  set?: PieceSetId;
  className?: string;
}

const UNICODE_SOLID: Record<string, string> = {
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

/**
 * Crisp inline SVG chess piece renderer supporting 5 distinct visual sets:
 * - staunton: classic tournament weighted silhouettes with double collars & cross finial
 * - merida: bold high-contrast tournament silhouettes for fast blitz & mobile clarity
 * - modern: bold geometric Neo-style figures with soft inner highlight
 * - classic: traditional serif glyphs with balanced strokes
 * - minimal: ultra-clean abstract typographic discs/badges for rapid bullet clarity
 */
export const ChessPiece: React.FC<PieceProps> = ({ color, type, set = 'staunton', className = 'w-full h-full' }) => {
  const isWhite = color === 'w';
  const fill = isWhite ? '#f8fafc' : '#1b222c';
  const stroke = isWhite ? '#1e293b' : '#090c10';
  const detail = isWhite ? '#cbd5e1' : '#3e4c5e';

  if (set === 'staunton' || set === 'ivory-ebony') {
    const isIvoryEbony = set === 'ivory-ebony';
    const uid = `${set}-${color}-${type}`;
    const gradId = `sah3d-grad-${uid}`;
    const glossId = `sah3d-gloss-${uid}`;
    const sf = `url(#${gradId})`;
    const ss = isIvoryEbony
      ? (isWhite ? '#382515' : '#0B0806')
      : (isWhite ? '#3A2616' : '#0F0905');
    const hi = isIvoryEbony
      ? (isWhite ? '#9A784B' : '#DFC080')
      : (isWhite ? '#B8945C' : '#A8865E');
    const sw = isIvoryEbony ? 1.45 : 1.35;
    return (
      <svg
        viewBox="0 0 45 45"
        className={className}
        aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
        style={{
          filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.52)) drop-shadow(0 1px 1px rgba(0,0,0,0.35))',
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="15%" y1="10%" x2="88%" y2="92%">
            {isWhite ? (
              isIvoryEbony ? (
                <>
                  <stop offset="0%" stopColor="#FFFDF8" />
                  <stop offset="32%" stopColor="#F7EBD1" />
                  <stop offset="72%" stopColor="#DFC79C" />
                  <stop offset="100%" stopColor="#B89662" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#FCF5E5" />
                  <stop offset="35%" stopColor="#EFE0BE" />
                  <stop offset="75%" stopColor="#D3B686" />
                  <stop offset="100%" stopColor="#A98552" />
                </>
              )
            ) : isIvoryEbony ? (
              <>
                <stop offset="0%" stopColor="#5D4D42" />
                <stop offset="28%" stopColor="#2B221D" />
                <stop offset="70%" stopColor="#161210" />
                <stop offset="100%" stopColor="#090706" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#6D4B34" />
                <stop offset="30%" stopColor="#3B2518" />
                <stop offset="72%" stopColor="#21130C" />
                <stop offset="100%" stopColor="#100805" />
              </>
            )}
          </linearGradient>
          <filter id={glossId} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="1.15" result="blur" />
            <feSpecularLighting
              in="blur"
              surfaceScale="3.2"
              specularConstant={isWhite ? '0.68' : '0.85'}
              specularExponent="22"
              lightingColor={isWhite ? '#FFFDF5' : '#F3D8A4'}
              result="spec"
            >
              <fePointLight x="14" y="8" z="28" />
            </feSpecularLighting>
            <feComposite in="spec" in2="SourceAlpha" operator="in" result="specClip" />
            <feComposite in="SourceGraphic" in2="specClip" operator="arithmetic" k1="0" k2="1" k3="0.65" k4="0" />
          </filter>
        </defs>
        <g filter={`url(#${glossId})`}>
        {type === 'k' && (
          <>
            <path d="M22.5 11.6V6M20 8h5" stroke={ss} strokeWidth="2" strokeLinecap="round" />
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill={sf} stroke={ss} strokeWidth={sw} />
            <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill={sf} stroke={ss} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke={hi} strokeWidth="1.3" />
          </>
        )}
        {type === 'q' && (
          <>
            <circle cx="6" cy="12" r="2.2" fill={sf} stroke={ss} strokeWidth="1.2" />
            <circle cx="14" cy="9" r="2.2" fill={sf} stroke={ss} strokeWidth="1.2" />
            <circle cx="22.5" cy="8" r="2.2" fill={sf} stroke={ss} strokeWidth="1.2" />
            <circle cx="31" cy="9" r="2.2" fill={sf} stroke={ss} strokeWidth="1.2" />
            <circle cx="39" cy="12" r="2.2" fill={sf} stroke={ss} strokeWidth="1.2" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" fill={sf} stroke={ss} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" fill={sf} stroke={ss} strokeWidth={sw} />
            <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke={hi} strokeWidth="1.3" />
          </>
        )}
        {type === 'r' && (
          <>
            <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" fill={sf} stroke={ss} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M34 14l-3 3H14l-3-3" fill={sf} stroke={ss} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M31 17v12.5H14V17" fill={sf} stroke={ss} strokeWidth={sw} />
            <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" fill={sf} stroke={ss} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M12 32h21M14 17h17" stroke={hi} strokeWidth="1.2" />
          </>
        )}
        {type === 'b' && (
          <>
            <path d="M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-1.5 3-2 3-2z" fill={sf} stroke={ss} strokeWidth={sw} />
            <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" fill={sf} stroke={ss} strokeWidth={sw} />
            <circle cx="22.5" cy="8" r="2.5" fill={sf} stroke={ss} strokeWidth={sw} />
            <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" stroke={hi} strokeWidth="1.4" strokeLinecap="round" />
          </>
        )}
        {type === 'n' && (
          <>
            <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill={sf} stroke={ss} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3" fill={sf} stroke={ss} strokeWidth={sw} strokeLinejoin="round" />
            <circle cx="15" cy="15.5" r="1.3" fill={isWhite ? '#1e242c' : '#e2e8f0'} />
            <path d="M12 39h27" stroke={hi} strokeWidth="1.4" />
          </>
        )}
        {type === 'p' && (
          <>
            <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill={sf} stroke={ss} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M14 36.5h17" stroke={hi} strokeWidth="1.3" />
          </>
        )}
        </g>
      </svg>
    );
  }

  if (set === 'merida') {
    const mf = isWhite ? '#ffffff' : '#12161d';
    const ms = isWhite ? '#0f172a' : '#05070a';
    const ma = isWhite ? '#94a3b8' : '#94a3b8';
    const sw = 2.1;
    return (
      <svg
        viewBox="0 0 45 45"
        className={className}
        aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
        style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.4))' }}
      >
        {type === 'k' && (
          <>
            <path d="M22.5 5v8M18.5 8.5h8" stroke={ms} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M13 38h19l2-5c4-3.5 5.5-9.5 2-14-3.2-4.2-10-3.2-13.5 1.8C19 15.8 12.2 14.8 9 19c-3.5 4.5-2 10.5 2 14l2 5z" fill={mf} stroke={ms} strokeWidth={sw} strokeLinejoin="round" />
            <rect x="10.5" y="36" width="24" height="4.5" rx="2" fill={mf} stroke={ms} strokeWidth={sw} />
            <path d="M13.5 32.5c5.5-2.2 12.5-2.2 18 0" fill="none" stroke={ma} strokeWidth="1.7" />
          </>
        )}
        {type === 'q' && (
          <>
            <path d="M10.5 35.5L6.5 15l8 9 8-12.5 8 12.5 8-9-4 20.5z" fill={mf} stroke={ms} strokeWidth={sw} strokeLinejoin="round" />
            <circle cx="6.5" cy="13" r="2.4" fill={mf} stroke={ms} strokeWidth="1.6" />
            <circle cx="22.5" cy="9.5" r="2.6" fill={mf} stroke={ms} strokeWidth="1.6" />
            <circle cx="38.5" cy="13" r="2.4" fill={mf} stroke={ms} strokeWidth="1.6" />
            <rect x="10" y="35.5" width="25" height="4.8" rx="2.2" fill={mf} stroke={ms} strokeWidth={sw} />
            <path d="M12.5 32h20" stroke={ma} strokeWidth="1.7" />
          </>
        )}
        {type === 'r' && (
          <>
            <path d="M10 10h6v4h4v-4h5v4h4v-4h6v7l-4 3.5v11.5l3 3.5v4.5H11v-4.5l3-3.5V20.5L10 17z" fill={mf} stroke={ms} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M14 20.5h17M14 32h17" stroke={ma} strokeWidth="1.7" />
          </>
        )}
        {type === 'b' && (
          <>
            <circle cx="22.5" cy="8.5" r="2.8" fill={mf} stroke={ms} strokeWidth="1.8" />
            <path d="M22.5 11.5c-6.5 3.5-9.5 10.5-6.5 17.5l-2 5h17l-2-5c3-7 0-14-6.5-17.5z" fill={mf} stroke={ms} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M19 19l7 7M22.5 16v7" stroke={ma} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="10.5" y="34.5" width="24" height="5" rx="2.2" fill={mf} stroke={ms} strokeWidth={sw} />
          </>
        )}
        {type === 'n' && (
          <>
            <path d="M11 40h25v-4c0-10-2.5-21.5-11-26.5l-2.5-3.5-2.5 3c-5.5 2-10 9.5-11 15 1.5 2.5 5 2 8-.5l3.5-2.5c-1 5.5-5.5 9.5-9.5 15V40z" fill={mf} stroke={ms} strokeWidth={sw} strokeLinejoin="round" />
            <circle cx="17.5" cy="16.5" r="1.5" fill={isWhite ? '#0f172a' : '#f8fafc'} />
            <path d="M12.5 36.5h22" stroke={ma} strokeWidth="1.7" />
          </>
        )}
        {type === 'p' && (
          <>
            <circle cx="22.5" cy="14" r="5.2" fill={mf} stroke={ms} strokeWidth={sw} />
            <path d="M17.5 20.5h10l1.5 5c4 2.5 6 7 6 11.5v3H10v-3c0-4.5 2-9 6-11.5z" fill={mf} stroke={ms} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M12.5 36.5h20" stroke={ma} strokeWidth="1.7" />
          </>
        )}
      </svg>
    );
  }

  if (set === 'minimal') {
    const label = type.toUpperCase();
    return (
      <svg viewBox="0 0 100 100" className={className} aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}>
        <circle
          cx="50"
          cy="50"
          r="38"
          fill={isWhite ? '#f8fafc' : '#141a22'}
          stroke={isWhite ? '#1f2937' : '#cbd5e1'}
          strokeWidth={isWhite ? '5' : '4'}
        />
        <text
          x="50"
          y="53"
          textAnchor="middle"
          dominantBaseline="central"
          fill={isWhite ? '#0f172a' : '#f1f5f9'}
          fontSize="44"
          fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif"
        >
          {label}
        </text>
      </svg>
    );
  }

  if (set === 'classic') {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}>
        <text
          x="50"
          y="56"
          textAnchor="middle"
          dominantBaseline="central"
          fill={isWhite ? '#ffffff' : '#11161d'}
          stroke={isWhite ? '#182029' : '#f1f5f9'}
          strokeWidth={isWhite ? '3.5' : '1.4'}
          paintOrder="stroke fill"
          fontSize="82"
          fontFamily="'DejaVu Serif', 'Noto Serif', Georgia, serif"
          style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.28))' }}
        >
          {UNICODE_SOLID[type]}
        </text>
      </svg>
    );
  }

  // Modern Neo geometric SVG pieces
  const wrap = (children: React.ReactNode) => (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
      style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.32))' }}
    >
      {children}
    </svg>
  );

  switch (type) {
    case 'p':
      return wrap(
        <g fill={fill} stroke={stroke} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M26 84 h48 v-6 c0-5-5-9-12-11 -2-7-4-14-6-20 5-3 8-8 8-14 0-9-6-15-14-15s-14 6-14 15c0 6 3 11 8 14-2 6-4 13-6 20-7 2-12 6-12 11z" />
          <path d="M36 47 h28" stroke={detail} strokeWidth="3.5" fill="none" />
          <path d="M30 78 h40" stroke={detail} strokeWidth="3" fill="none" />
        </g>
      );
    case 'r':
      return wrap(
        <g fill={fill} stroke={stroke} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M24 85 h52 v-9 l-7-7 V37 l7-8 V18 h-11 v8 h-9 v-8 h-12 v8 h-9 v-8 H24 v11 l7 8 v32 l-7 7 z" />
          <path d="M31 37 h38 M31 69 h38" stroke={detail} strokeWidth="3.5" fill="none" />
        </g>
      );
    case 'n':
      return wrap(
        <g fill={fill} stroke={stroke} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M24 85 h52 v-8 c0-8-4-16-8-22 -2-4 1-14-1-24 -2-10-12-16-24-16 l-3-6 -6 8 c-8 4-14 13-14 23 l5 8 10-4 c-2 6 0 11 5 13 -6 6-16 14-16 28z" />
          <circle cx="42" cy="31" r="2.8" fill={stroke} stroke="none" />
          <path d="M55 26 c7 7 8 20 5 35" stroke={detail} strokeWidth="3.5" fill="none" />
        </g>
      );
    case 'b':
      return wrap(
        <g fill={fill} stroke={stroke} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
          <circle cx="50" cy="18" r="6" />
          <path d="M26 85 h48 v-8 c0-6-5-10-12-12 7-8 10-17 10-25 0-12-10-20-22-20S28 28 28 40c0 8 3 17 10 25-7 2-12 6-12 12z" />
          <path d="M50 32 v18 M41 41 h18" stroke={detail} strokeWidth="4" fill="none" />
          <path d="M36 65 h28" stroke={detail} strokeWidth="3.5" fill="none" />
        </g>
      );
    case 'q':
      return wrap(
        <g fill={fill} stroke={stroke} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M26 85 h48 v-10 l-5-7 10-37 -17 17 -12-27 -12 27 -17-17 10 37 -5 7z" />
          <circle cx="20" cy="28" r="4.8" />
          <circle cx="50" cy="18" r="5.2" />
          <circle cx="80" cy="28" r="4.8" />
          <path d="M31 68 h38 M29 77 h42" stroke={detail} strokeWidth="3.5" fill="none" />
        </g>
      );
    case 'k':
      return wrap(
        <g fill={fill} stroke={stroke} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M50 11 v17 M42 19 h16" strokeWidth="5" fill="none" />
          <path d="M26 85 h48 v-10 l-5-8 c10-9 15-21 12-31 -3-8-14-12-22-6 -4 3-7 7-9 11 -2-4-5-8-9-11 -8-6-19-2-22 6 -3 10 2 22 12 31 l-5 8z" />
          <path d="M31 67 h38 M29 77 h42" stroke={detail} strokeWidth="3.5" fill="none" />
        </g>
      );
  }
};
