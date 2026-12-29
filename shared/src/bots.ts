import type { TierId } from './tiers.js';

export interface BotPersonality {
  id: string;
  name: string;
  rating: number;
  engineType: 'stockfish' | 'maia';
  skillLevel: number; // 0..20 for Stockfish depth/blunder calibration
  depth: number;
  styleTag: string;
  description: string;
  avatarEmoji: string;
  requiredTier: TierId;
  quips: {
    start: string[];
    goodMove: string[];
    blunder: string[];
    win: string[];
    lose: string[];
  };
}

export const BOT_PERSONALITIES: BotPersonality[] = [
  {
    id: 'milo',
    name: 'Milo',
    rating: 400,
    engineType: 'stockfish',
    skillLevel: 1,
    depth: 1,
    styleTag: 'Beginner',
    description: 'Just learned how the knight moves. Plays casually and leaves pieces hanging.',
    avatarEmoji: '🐣',
    requiredTier: 'free',
    quips: {
      start: ['Good luck! I promise not to forget castling.'],
      goodMove: ['Ooh, shiny move!'],
      blunder: ['Wait... was my queen standing there?'],
      win: ['Whoa, I won? Let’s play again!'],
      lose: ['GG! You taught me something.'],
    },
  },
  {
    id: 'nora',
    name: 'Nora',
    rating: 750,
    engineType: 'stockfish',
    skillLevel: 3,
    depth: 2,
    styleTag: 'Friendly',
    description: 'Loves active bishops and developing quickly, with occasional tactical oversights.',
    avatarEmoji: '🌿',
    requiredTier: 'free',
    quips: {
      start: ['Let’s build a calm, principled game!'],
      goodMove: ['Nice pressure along that diagonal.'],
      blunder: ['Oops, I missed your tactic!'],
      win: ['Fun game! Watch those back ranks.'],
      lose: ['Well played! Sharp finish.'],
    },
  },
  {
    id: 'maia-1100',
    name: 'Maia 1100',
    rating: 1100,
    engineType: 'maia',
    skillLevel: 6,
    depth: 3,
    styleTag: 'Human-like',
    description: 'Calibrated to mimic realistic 1100-rated human moves, plans, and practical errors.',
    avatarEmoji: '🧠',
    requiredTier: 'free',
    quips: {
      start: ['Playing human-style chess at ~1100 strength.'],
      goodMove: ['Solid practical choice.'],
      blunder: ['That looked natural — until it wasn’t!'],
      win: ['Time to check the Game Review!'],
      lose: ['Clean calculation on your side.'],
    },
  },
  {
    id: 'tomas',
    name: 'Tomas',
    rating: 1200,
    engineType: 'stockfish',
    skillLevel: 7,
    depth: 4,
    styleTag: 'Tactical',
    description: 'Hunts for forks and pins. Plays sharp openings and forces complications.',
    avatarEmoji: '⚡',
    requiredTier: 'free',
    quips: {
      start: ['Keep an eye on your undefended pieces!'],
      goodMove: ['Respect! You spotted the threat.'],
      blunder: ['Careful — I jumped on that tactic too fast!'],
      win: ['Tactics flow from a superior position.'],
      lose: ['You out-calculated me fair and square.'],
    },
  },
  {
    id: 'elena',
    name: 'Elena',
    rating: 1450,
    engineType: 'stockfish',
    skillLevel: 9,
    depth: 5,
    styleTag: 'Positional',
    description: 'Values pawn structure, outposts, and trading into favorable endgames.',
    avatarEmoji: '🏛️',
    requiredTier: 'plus',
    quips: {
      start: ['Every pawn push leaves a square behind.'],
      goodMove: ['Very harmonious piece placement.'],
      blunder: ['I weakened my light squares too early.'],
      win: ['Small advantages add up!'],
      lose: ['Excellent positional squeeze.'],
    },
  },
  {
    id: 'maia-1500',
    name: 'Maia 1500',
    rating: 1500,
    engineType: 'maia',
    skillLevel: 10,
    depth: 5,
    styleTag: 'Human-like',
    description: 'Emulates strong club-player instincts with balanced risk and practical sacrifices.',
    avatarEmoji: '♟️',
    requiredTier: 'plus',
    quips: {
      start: ['Ready for a classic club-level fight?'],
      goodMove: ['Most club players would play that too.'],
      blunder: ['Oof, classic tunnel vision.'],
      win: ['Practical chess pays off!'],
      lose: ['Impressive accuracy today.'],
    },
  },
  {
    id: 'viktor',
    name: 'Viktor',
    rating: 1800,
    engineType: 'stockfish',
    skillLevel: 13,
    depth: 7,
    styleTag: 'Attacker',
    description: 'Attacks kings ruthlessly with pawn storms and exchange sacrifices.',
    avatarEmoji: '🔥',
    requiredTier: 'plus',
    quips: {
      start: ['Castle safely if you can.'],
      goodMove: ['A resilient defense!'],
      blunder: ['The attack fizzled out.'],
      win: ['The king could not escape the storm.'],
      lose: ['Bravo — you refuted my sacrifice.'],
    },
  },
  {
    id: 'maia-1900',
    name: 'Maia 1900',
    rating: 1900,
    engineType: 'maia',
    skillLevel: 14,
    depth: 8,
    styleTag: 'Human-like',
    description: 'Strong human-style opponent mirroring expert tournament players.',
    avatarEmoji: '🎯',
    requiredTier: 'pro',
    quips: {
      start: ['Expert-level human instincts active.'],
      goodMove: ['Deep prophylactic idea.'],
      blunder: ['Rare slip in a tense position.'],
      win: ['Tough game — review the critical moment!'],
      lose: ['Masterful conversion!'],
    },
  },
  {
    id: 'oracle',
    name: 'Stockfish Max',
    rating: 3200,
    engineType: 'stockfish',
    skillLevel: 20,
    depth: 12,
    styleTag: 'Engine',
    description: 'Full-strength local engine for sparring and opening stress-testing.',
    avatarEmoji: '👑',
    requiredTier: 'pro',
    quips: {
      start: ['Depth online. Show me your best preparation.'],
      goodMove: ['Best move.'],
      blunder: ['Evaluation unchanged.'],
      win: ['GG. Load the Game Review to study the key lines.'],
      lose: ['Improbable outcome! Well played.'],
    },
  },
];

/** 12 offline Stockfish difficulty levels (Lichess-style selector) */
export const STOCKFISH_LEVELS = Array.from({ length: 12 }, (_, idx) => {
  const level = idx + 1;
  return {
    level,
    rating: 400 + idx * 230,
    depth: Math.min(12, 1 + Math.floor(idx * 0.95)),
    skillLevel: Math.min(20, Math.round((idx / 11) * 20)),
  };
});
