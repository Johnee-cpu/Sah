import type { TierId } from './tiers.js';

export type TimeClass = 'ultrabullet' | 'bullet' | 'blitz' | 'rapid' | 'classical' | 'daily';

export type VariantId =
  | 'standard'
  | 'chess960'
  | 'odds'
  | 'crazyhouse'
  | 'atomic'
  | 'koth'
  | 'threecheck';

export interface UserRatings {
  ultrabullet: number;
  bullet: number;
  blitz: number;
  rapid: number;
  classical: number;
  daily: number;
  puzzle: number;
}

export interface UserPublic {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  isGuest: boolean;
  tier: TierId;
  country?: string;
  title?: string | null;
  bio?: string | null;
  avatarColor: string;
  ratings: UserRatings;
  ratingRd?: Partial<UserRatings>;
  streakDays?: number;
  createdAt: string;
}

export interface TimeControl {
  label: string;
  timeClass: TimeClass;
  initialMs: number;
  incrementMs: number;
  daysPerMove?: number;
}

export const PRESET_TIME_CONTROLS: TimeControl[] = [
  { label: '¼+0', timeClass: 'ultrabullet', initialMs: 15_000, incrementMs: 0 },
  { label: '1+0', timeClass: 'bullet', initialMs: 60_000, incrementMs: 0 },
  { label: '1+1', timeClass: 'bullet', initialMs: 60_000, incrementMs: 1_000 },
  { label: '3+0', timeClass: 'blitz', initialMs: 180_000, incrementMs: 0 },
  { label: '3+2', timeClass: 'blitz', initialMs: 180_000, incrementMs: 2_000 },
  { label: '5+0', timeClass: 'blitz', initialMs: 300_000, incrementMs: 0 },
  { label: '10+0', timeClass: 'rapid', initialMs: 600_000, incrementMs: 0 },
  { label: '1 day', timeClass: 'daily', initialMs: 86_400_000, incrementMs: 0, daysPerMove: 1 },
  { label: '3 days', timeClass: 'daily', initialMs: 259_200_000, incrementMs: 0, daysPerMove: 3 },
];

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'
  | 'miss';

export interface AnalyzedMove {
  ply: number;
  san: string;
  uci: string;
  color: 'w' | 'b';
  fenBefore: string;
  fenAfter: string;
  evalBeforeCp: number;
  evalAfterCp: number;
  bestMoveUci?: string;
  bestMoveSan?: string;
  classification: MoveClassification;
  winProbLoss: number;
  explanation: string;
  motives?: TacticalMotive[];
  timeSpentMs?: number;
}

export interface GameReviewReport {
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteEstElo: number;
  blackEstElo: number;
  phaseAccuracy: {
    opening: { w: number; b: number };
    middlegame: { w: number; b: number };
    endgame: { w: number; b: number };
  };
  counts: {
    w: Record<MoveClassification, number>;
    b: Record<MoveClassification, number>;
  };
  moves: AnalyzedMove[];
}

export interface GameRecord {
  id: string;
  whiteId: string | null;
  blackId: string | null;
  whiteName: string;
  blackName: string;
  whiteRating: number;
  blackRating: number;
  whiteDelta?: number;
  blackDelta?: number;
  variant: VariantId;
  timeClass: TimeClass;
  timeControl: string;
  initialFen: string;
  pgn: string;
  moves: string[];
  moveTimesMs?: number[];
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination?: string;
  rated: boolean;
  isDaily?: boolean;
  status: 'active' | 'finished' | 'aborted';
  whiteClockMs: number;
  blackClockMs: number;
  turn: 'w' | 'b';
  createdAt: string;
  updatedAt: string;
}

export interface LiveChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  channel: 'player' | 'spectator';
}

export interface PuzzleItem {
  id: string;
  fen: string;
  moves: string[]; // UCI moves; moves[0] is opponent's setup move (or player move when single-step)
  rating: number;
  themes: string[];
  title?: string;
  source?: string;
}

export interface StudyChapter {
  id: string;
  studyId: string;
  title: string;
  fen: string;
  pgn: string;
  notes: string;
  order: number;
}

export interface StudyItem {
  id: string;
  title: string;
  description: string;
  ownerId: string;
  ownerName: string;
  isPublic: boolean;
  tags: string[];
  chapters: StudyChapter[];
  createdAt: string;
  updatedAt: string;
}

export interface TournamentItem {
  id: string;
  name: string;
  format: 'arena' | 'swiss' | 'daily';
  variant: VariantId;
  timeClass: TimeClass;
  timeControl: string;
  status: 'upcoming' | 'live' | 'finished';
  roundsTotal: number;
  currentRound: number;
  startsAt: string;
  endsAt?: string | null;
  clubId?: string | null;
  participantCount: number;
  joined?: boolean;
  standings?: Array<{
    userId: string;
    username: string;
    rating: number;
    score: number;
    wins: number;
    losses: number;
    draws: number;
    streak: number;
  }>;
}

export interface ClubItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  ownerId: string;
  memberCount: number;
  joined?: boolean;
  voteChessFen?: string | null;
  voteChessMoves?: string | null;
  announcements?: Array<{ id: string; author: string; text: string; createdAt: string }>;
}

export interface BroadcastSummary {
  id: string;
  name: string;
  description: string;
  url: string;
  tier?: number;
  image?: string;
  ongoing: boolean;
  source: 'sah' | 'lichess';
}

export type TacticalMotive = 'hanging' | 'king-safety' | 'passed-pawn' | 'center' | 'material';

export interface WdlStats {
  win: number;  // 0..1000 (from White's perspective)
  draw: number; // 0..1000
  loss: number; // 0..1000
}

export type ThemeMode = 'dark' | 'light' | 'amoled' | 'high-contrast';
export type WoodThemeId = 'walnut' | 'oak' | 'maple' | 'ebony' | 'mahogany';
export type BoardPalette = 'wood' | 'emerald' | 'walnut' | 'slate' | 'ice' | 'mahogany' | 'high-contrast';
export type PieceSetId = 'staunton' | 'ivory-ebony' | 'merida' | 'modern' | 'classic' | 'minimal';
export type MoveInputMode = 'both' | 'drag' | 'tap' | 'release';
export type LanguageCode = 'en' | 'de' | 'it' | 'ru' | 'zh' | 'hi' | 'pl' | 'hr' | 'sr' | 'fr' | 'es' | 'cs';

