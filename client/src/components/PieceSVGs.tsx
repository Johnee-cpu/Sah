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
 * Crisp inline SVG chess piece renderer supporting 3 distinct visual sets:
 * - classic: traditional Staunton-inspired silhouettes with balanced strokes
 * - modern: bold geometric Neo-style figures with soft inner highlight
 * - minimal: ultra-clean abstract typographic discs/badges for rapid bullet clarity
 */
export const ChessPiece: React.FC<PieceProps> = ({ color, type, set = 'modern', className = 'w-full h-full' }) => {
  const isWhite = color === 'w';
  const fill = isWhite ? '#f8fafc' : '#1b222c';
  const stroke = isWhite ? '#1e293b' : '#090c10';
  const detail = isWhite ? '#cbd5e1' : '#3e4c5e';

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
