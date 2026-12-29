import type { VariantId } from './types.js';

export interface VariantDefinition {
  id: VariantId;
  name: string;
  shortName: string;
  description: string;
  playableV1: boolean;
}

/**
 * Variant registry. Standard, Chess960, and Odds Chess are fully playable in v1.
 * The remaining variants are cleanly stubbed in the registry for drop-in rule engines.
 */
export const VARIANTS: VariantDefinition[] = [
  {
    id: 'standard',
    name: 'Standard Chess',
    shortName: 'Standard',
    description: 'Classic FIDE rules of chess.',
    playableV1: true,
  },
  {
    id: 'chess960',
    name: 'Chess960 (Fischer Random)',
    shortName: 'Chess960',
    description: 'Randomized back rank with bishops on opposite colors and king between rooks.',
    playableV1: true,
  },
  {
    id: 'odds',
    name: 'Odds Chess',
    shortName: 'Odds',
    description: 'Balanced games with material handicap (pawn, knight, rook, or queen odds).',
    playableV1: true,
  },
  {
    id: 'crazyhouse',
    name: 'Crazyhouse',
    shortName: 'Crazyhouse',
    description: 'Captured pieces can be dropped back onto the board as your own.',
    playableV1: false,
  },
  {
    id: 'atomic',
    name: 'Atomic',
    shortName: 'Atomic',
    description: 'Captures trigger an explosion removing surrounding non-pawn pieces.',
    playableV1: false,
  },
  {
    id: 'koth',
    name: 'King of the Hill',
    shortName: 'KOTH',
    description: 'Win by bringing your king to e4, d4, e5, or d5.',
    playableV1: false,
  },
  {
    id: 'threecheck',
    name: 'Three-check',
    shortName: '3-Check',
    description: 'Win by checking your opponent three times.',
    playableV1: false,
  },
];

export const STANDARD_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/**
 * Generates a valid Chess960 starting FEN (all 960 Scharnagl positions).
 */
export function generateChess960Fen(seed?: number): string {
  const index =
    typeof seed === 'number'
      ? Math.abs(Math.floor(seed)) % 960
      : Math.floor(Math.random() * 960);

  const pieces = new Array<string>(8).fill('');

  // Scharnagl numbering
  let n = index;
  const b1 = n % 4;
  n = Math.floor(n / 4);
  pieces[b1 * 2 + 1] = 'b'; // light square bishop

  const b2 = n % 4;
  n = Math.floor(n / 4);
  pieces[b2 * 2] = 'b'; // dark square bishop

  const qIdx = n % 6;
  n = Math.floor(n / 6);
  let emptyCount = 0;
  for (let i = 0; i < 8; i++) {
    if (!pieces[i]) {
      if (emptyCount === qIdx) {
        pieces[i] = 'q';
        break;
      }
      emptyCount++;
    }
  }

  const knightTable: Array<[number, number]> = [
    [0, 1], [0, 2], [0, 3], [0, 4],
    [1, 2], [1, 3], [1, 4],
    [2, 3], [2, 4],
    [3, 4],
  ];
  const [kn1, kn2] = knightTable[n] ?? [0, 1];
  const empties = pieces.map((p, i) => (p === '' ? i : -1)).filter((i) => i >= 0);
  pieces[empties[kn1]] = 'n';
  pieces[empties[kn2]] = 'n';

  const remaining = pieces.map((p, i) => (p === '' ? i : -1)).filter((i) => i >= 0);
  pieces[remaining[0]] = 'r';
  pieces[remaining[1]] = 'k';
  pieces[remaining[2]] = 'r';

  const blackRank = pieces.join('');
  const whiteRank = blackRank.toUpperCase();

  return `${blackRank}/pppppppp/8/8/8/8/PPPPPPPP/${whiteRank} w KQkq - 0 1`;
}

export type OddsHandicap = 'pawn_f7' | 'knight_b1' | 'rook_a1' | 'queen_d1' | 'black_knight';

export const ODDS_OPTIONS: Array<{ id: OddsHandicap; label: string; description: string }> = [
  { id: 'pawn_f7', label: 'Pawn Odds (Black -f7)', description: 'Classic pawn-and-move handicap.' },
  { id: 'knight_b1', label: 'Knight Odds (White -Nb1)', description: 'White starts without queenside knight.' },
  { id: 'black_knight', label: 'Knight Odds (Black -Nb8)', description: 'Black starts without queenside knight.' },
  { id: 'rook_a1', label: 'Rook Odds (White -Ra1)', description: 'White starts without queenside rook.' },
  { id: 'queen_d1', label: 'Queen Odds (White -Qd1)', description: 'White starts without queen.' },
];

export function getOddsFen(handicap: OddsHandicap): string {
  switch (handicap) {
    case 'pawn_f7':
      return 'rnbqkbnr/ppppp1pp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    case 'knight_b1':
      return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1';
    case 'black_knight':
      return 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    case 'rook_a1':
      return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w KQk - 0 1';
    case 'queen_d1':
      return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1';
    default:
      return STANDARD_FEN;
  }
}

export function getInitialFenForVariant(variant: VariantId, oddsHandicap?: OddsHandicap): string {
  if (variant === 'chess960') return generateChess960Fen();
  if (variant === 'odds') return getOddsFen(oddsHandicap ?? 'knight_b1');
  return STANDARD_FEN;
}
