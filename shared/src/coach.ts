import type { MoveClassification, AnalyzedMove, GameReviewReport, TacticalMotive } from './types.js';
import { Chess } from 'chess.js';

/** Convert centipawns (from White's perspective) to winning probability 0..100 (Lichess logistic curve). */
export function cpToWinProb(cp: number): number {
  const clamped = Math.max(-1500, Math.min(1500, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

/** Convert win-probability loss (0..100) into per-move accuracy (0..100). */
export function moveAccuracyFromLoss(winProbLoss: number): number {
  if (winProbLoss <= 0) return 100;
  const raw = 103.1668 * Math.exp(-0.04354 * winProbLoss) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

export function classifyMove(params: {
  winProbLoss: number;
  isBook: boolean;
  isOnlyGoodMove: boolean;
  isSacrifice: boolean;
  evalBeforeCp: number;
  evalAfterCp: number;
  color: 'w' | 'b';
  san: string;
}): MoveClassification {
  const { winProbLoss, isBook, isOnlyGoodMove, isSacrifice, evalBeforeCp, evalAfterCp, color } = params;
  if (isBook) return 'book';

  const sideSign = color === 'w' ? 1 : -1;
  const beforeForSide = evalBeforeCp * sideSign;
  const afterForSide = evalAfterCp * sideSign;

  if (winProbLoss <= 1.2) {
    if (isSacrifice && afterForSide >= 120) return 'brilliant';
    if (isOnlyGoodMove && afterForSide >= -40 && beforeForSide <= 300) return 'great';
    return 'best';
  }
  if (winProbLoss <= 3.5) return 'excellent';
  if (winProbLoss <= 7.0) return 'good';
  if (winProbLoss <= 13.0) return 'inaccuracy';
  if (winProbLoss <= 22.0) {
    if (beforeForSide >= 250 && afterForSide < 120) return 'miss';
    return 'mistake';
  }
  return 'blunder';
}

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function countMaterial(fen: string, color: 'w' | 'b'): number {
  const boardPart = fen.split(' ')[0];
  let total = 0;
  for (const ch of boardPart) {
    if (ch === '/' || /\d/.test(ch)) continue;
    const isWhite = ch === ch.toUpperCase();
    if ((color === 'w' && isWhite) || (color === 'b' && !isWhite)) {
      total += PIECE_VALUES[ch.toLowerCase()] ?? 0;
    }
  }
  return total;
}

/**
 * Inspect the position after a move and detect concrete tactical/positional motives
 * for Coach badges and live blunder warnings.
 */
export function detectTacticalMotives(params: {
  fenBefore: string;
  fenAfter: string;
  san: string;
  color: 'w' | 'b';
}): TacticalMotive[] {
  const { fenBefore, fenAfter, san, color } = params;
  const motives: TacticalMotive[] = [];
  const oppColor = color === 'w' ? 'b' : 'w';

  const matDiffBefore = countMaterial(fenBefore, color) - countMaterial(fenBefore, oppColor);
  const matDiffAfter = countMaterial(fenAfter, color) - countMaterial(fenAfter, oppColor);
  if (Math.abs(matDiffAfter - matDiffBefore) >= 1) {
    motives.push('material');
  }

  let chessAfter: Chess | null = null;
  try {
    chessAfter = new Chess(fenAfter);
  } catch {
    chessAfter = null;
  }

  if (chessAfter) {
    // Hanging piece: any own non-king piece attacked by opponent with zero defenders
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const board = chessAfter.board();
    let foundHanging = false;
    let foundPassed = false;
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const piece = board[r][f];
        if (!piece || piece.color !== color) continue;
        const sq = `${files[f]}${8 - r}` as Parameters<Chess['isAttacked']>[0];
        if (piece.type !== 'k' && piece.type !== 'p' && !foundHanging) {
          if (chessAfter.isAttacked(sq, oppColor) && !chessAfter.isAttacked(sq, color)) {
            motives.push('hanging');
            foundHanging = true;
          }
        }
        // Passed pawn check (rank 5-7 for white, 2-4 for black)
        if (piece.type === 'p' && !foundPassed) {
          const rank = 8 - r;
          const advanced = color === 'w' ? rank >= 5 : rank <= 4;
          if (advanced) {
            let blocked = false;
            const step = color === 'w' ? -1 : 1;
            for (let rr = r + step; rr >= 0 && rr < 8; rr += step) {
              for (let df = -1; df <= 1; df++) {
                const ff = f + df;
                if (ff < 0 || ff > 7) continue;
                const p2 = board[rr][ff];
                if (p2 && p2.color === oppColor && p2.type === 'p') {
                  blocked = true;
                  break;
                }
              }
              if (blocked) break;
            }
            if (!blocked) {
              motives.push('passed-pawn');
              foundPassed = true;
            }
          }
        }
      }
    }

    // King safety: check, castling, or king off back rank early
    if (san.includes('+') || san.includes('#') || san === 'O-O' || san === 'O-O-O' || chessAfter.inCheck()) {
      motives.push('king-safety');
    } else {
      const matTotal = countMaterial(fenAfter, 'w') + countMaterial(fenAfter, 'b');
      if (matTotal >= 34) {
        const kingSq = board.flat().find((p) => p && p.color === color && p.type === 'k')?.square;
        if (kingSq) {
          const kingRank = Number(kingSq[1]);
          const exposed = color === 'w' ? kingRank >= 3 : kingRank <= 6;
          if (exposed) motives.push('king-safety');
        }
      }
    }
  }

  // Center control
  const destMatch = san.match(/([a-h][1-8])[+#]?$/);
  if (destMatch && ['d4', 'e4', 'd5', 'e5', 'c4', 'f4', 'c5', 'f5'].includes(destMatch[1])) {
    if (['d4', 'e4', 'd5', 'e5'].includes(destMatch[1])) {
      motives.push('center');
    }
  }

  return Array.from(new Set(motives));
}

/** Generate concise, human-friendly plain-English Coach explanations. */
export function buildCoachExplanation(params: {
  fenBefore: string;
  fenAfter: string;
  san: string;
  color: 'w' | 'b';
  classification: MoveClassification;
  bestMoveSan?: string;
  evalBeforeCp: number;
  evalAfterCp: number;
}): string {
  const { fenBefore, fenAfter, san, color, classification, bestMoveSan, evalBeforeCp, evalAfterCp } = params;
  const matBefore = countMaterial(fenBefore, color);
  const matAfter = countMaterial(fenAfter, color);
  const oppColor = color === 'w' ? 'b' : 'w';
  const oppBefore = countMaterial(fenBefore, oppColor);
  const oppAfter = countMaterial(fenAfter, oppColor);
  const wonMaterial = oppBefore - oppAfter;
  const lostMaterial = matBefore - matAfter;
  const isCheck = san.includes('+');
  const isMate = san.includes('#');
  const isCastle = san === 'O-O' || san === 'O-O-O';

  let chessAfter: Chess | null = null;
  try {
    chessAfter = new Chess(fenAfter);
  } catch {
    chessAfter = null;
  }

  if (isMate) return `${san} delivers checkmate — game over!`;

  if (classification === 'book') {
    return `${san} follows established opening theory, fighting for center control and smooth development.`;
  }
  if (classification === 'brilliant') {
    return `${san} is a bold sacrifice that seizes the initiative and improves your winning chances.`;
  }
  if (classification === 'great') {
    return `${san} finds the critical move in a sharp position, keeping your advantage intact.`;
  }
  if (isCastle && (classification === 'best' || classification === 'excellent' || classification === 'good')) {
    return `Castling (${san}) tucks your king to safety and brings a rook into the game.`;
  }
  if (classification === 'best' || classification === 'excellent' || classification === 'good') {
    if (wonMaterial >= 3) {
      return `${san} wins material cleanly (${wonMaterial} points) while staying tactically sound.`;
    }
    if (isCheck) {
      return `${san} gives check with tempo, disrupting your opponent's coordination.`;
    }
    if (chessAfter) {
      const center = ['e4', 'd4', 'e5', 'd5'];
      const toMatch = san.match(/([a-h][1-8])[+#]?$/);
      if (toMatch && center.includes(toMatch[1])) {
        return `${san} contests a key central square and keeps your pieces active.`;
      }
    }
    return `${san} is a strong, accurate continuation that maintains a healthy position.`;
  }

  const diffCp = Math.abs(evalAfterCp - evalBeforeCp);
  const swing = (diffCp / 100).toFixed(1);
  const better = bestMoveSan ? ` ${bestMoveSan} was stronger here.` : '';

  if (classification === 'inaccuracy') {
    return `${san} is slightly imprecise (eval shift ~${swing}).${better}`;
  }
  if (classification === 'miss') {
    return `${san} misses a tactical chance to push your advantage further.${better}`;
  }
  if (classification === 'mistake') {
    if (lostMaterial > 0 && wonMaterial === 0) {
      return `${san} misplaces a piece and risks material (swing ~${swing}).${better}`;
    }
    return `${san} gives up significant momentum or threatens a key square (swing ~${swing}).${better}`;
  }
  // blunder
  if (isCheck) {
    return `${san} checks, but leaves your position vulnerable to a sharp reply (swing ~${swing}).${better}`;
  }
  return `${san} is a serious blunder that flips the evaluation (swing ~${swing}).${better}`;
}

export function estimatePerformanceElo(accuracy: number, opponentAvg = 1500): number {
  const adj = (accuracy - 75) * 26;
  return Math.max(400, Math.min(3100, Math.round(opponentAvg + adj)));
}

export function emptyCounts(): Record<MoveClassification, number> {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    book: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
    miss: 0,
  };
}

export function buildGameReviewReport(
  moves: AnalyzedMove[],
  whiteRating = 1500,
  blackRating = 1500
): GameReviewReport {
  const wAcc: number[] = [];
  const bAcc: number[] = [];
  const phase = {
    opening: { w: [] as number[], b: [] as number[] },
    middlegame: { w: [] as number[], b: [] as number[] },
    endgame: { w: [] as number[], b: [] as number[] },
  };
  const counts = { w: emptyCounts(), b: emptyCounts() };

  for (const m of moves) {
    counts[m.color][m.classification] += 1;
    const acc = m.classification === 'book' ? 98 : moveAccuracyFromLoss(m.winProbLoss);
    (m.color === 'w' ? wAcc : bAcc).push(acc);

    const mat = countMaterial(m.fenAfter, 'w') + countMaterial(m.fenAfter, 'b');
    const bucket = m.ply <= 18 ? 'opening' : mat <= 22 ? 'endgame' : 'middlegame';
    phase[bucket][m.color].push(acc);
  }

  const avg = (arr: number[], fallback = 0) =>
    arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)) : fallback;

  const whiteAccuracy = avg(wAcc, 100);
  const blackAccuracy = avg(bAcc, 100);

  return {
    whiteAccuracy,
    blackAccuracy,
    whiteEstElo: estimatePerformanceElo(whiteAccuracy, blackRating),
    blackEstElo: estimatePerformanceElo(blackAccuracy, whiteRating),
    phaseAccuracy: {
      opening: { w: avg(phase.opening.w, whiteAccuracy), b: avg(phase.opening.b, blackAccuracy) },
      middlegame: { w: avg(phase.middlegame.w, whiteAccuracy), b: avg(phase.middlegame.b, blackAccuracy) },
      endgame: { w: avg(phase.endgame.w, whiteAccuracy), b: avg(phase.endgame.b, blackAccuracy) },
    },
    counts,
    moves,
  };
}
