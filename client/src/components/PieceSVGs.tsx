import React from 'react';
import type { PieceSetId } from '@sah/shared';

interface PieceProps {
  color: 'w' | 'b';
  type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  set?: PieceSetId;
  className?: string;
}

const BLENDER_3D_SETS = new Set<PieceSetId>(['staunton', 'ivory-ebony', 'merida', 'modern', 'classic']);

const UNICODE_SOLID: Record<string, string> = {
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

/**
 * 3D Blender-rendered volumetric & glossy chess piece renderer:
 * - staunton: Boxwood & Walnut tournament 3D Staunton set (Blender Cycles)
 * - ivory-ebony: Polished Antique Ivory & Stained Ebony 3D set (Blender Cycles)
 * - merida: High-contrast Tournament Ivory & Obsidian 3D set (Blender Cycles)
 * - modern: Brushed Champagne & Graphite metallic 3D set (Blender Cycles)
 * - classic: Warm Alabaster & Rosewood lacquered 3D set (Blender Cycles)
 * - minimal: 3D beveled turned discs with specular rim & engraved emblem
 */
export const ChessPiece: React.FC<PieceProps> = ({ color, type, set = 'staunton', className = 'w-full h-full' }) => {
  const isWhite = color === 'w';

  if (BLENDER_3D_SETS.has(set)) {
    const src = `/assets/blender/pieces/${set}/${color}${type}.png`;
    return (
      <img
        src={src}
        alt={`${isWhite ? 'White' : 'Black'} ${type}`}
        draggable={false}
        decoding="async"
        className={`${className} object-contain select-none pointer-events-none`}
        style={{
          transform: 'scale(1.12) translateY(-3%)',
          filter: 'drop-shadow(0 5px 4px rgba(0, 0, 0, 0.58)) drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.42))',
        }}
      />
    );
  }

  // Minimal: 3D beveled lacquered wooden/ivory token disc with glossy specular rim
  const gradId = `min3d-${color}-${type}`;
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
      style={{ filter: 'drop-shadow(0 4px 4px rgba(0,0,0,0.52))' }}
    >
      <defs>
        <radialGradient id={gradId} cx="34%" cy="28%" r="68%">
          {isWhite ? (
            <>
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="45%" stopColor="#EFE2C6" />
              <stop offset="85%" stopColor="#C8AE82" />
              <stop offset="100%" stopColor="#9D7E52" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#5C4A3E" />
              <stop offset="35%" stopColor="#2A201A" />
              <stop offset="78%" stopColor="#140F0C" />
              <stop offset="100%" stopColor="#080605" />
            </>
          )}
        </radialGradient>
      </defs>
      <circle
        cx="50"
        cy="50"
        r="39"
        fill={`url(#${gradId})`}
        stroke={isWhite ? '#8E6D3F' : '#D4B475'}
        strokeWidth="3.5"
      />
      <circle
        cx="50"
        cy="50"
        r="32"
        fill="none"
        stroke={isWhite ? 'rgba(255,255,255,0.55)' : 'rgba(212,180,117,0.4)'}
        strokeWidth="1.5"
      />
      <text
        x="50"
        y="65"
        textAnchor="middle"
        fontSize="44"
        fontWeight="700"
        fill={isWhite ? '#24180F' : '#F4E5C3'}
      >
        {UNICODE_SOLID[type]}
      </text>
    </svg>
  );
};
