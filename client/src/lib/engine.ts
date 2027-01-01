import { Chess, type Square } from 'chess.js';
import {
  buildCoachExplanation,
  buildGameReviewReport,
  classifyMove,
  cpToWinProb,
  detectOpening,
  detectTacticalMotives,
  type AnalyzedMove,
  type GameReviewReport,
  type WdlStats,
} from '@sah/shared';
import { stockfishClient, type StockfishLine } from './stockfishWorker';

/**
 * Unified chess engine layer:
 * 1. Primary: real Stockfish 19 WASM in a Web Worker (`/stockfish/stockfish.js` + `.wasm`),
 *    cached by the PWA service worker for strong offline analysis & bots.
 * 2. Fallback: fast in-browser alpha-beta engine with piece-square tables if WASM is unavailable.
 */

export interface EngineEval {
  bestMoveUci: string;
  bestMoveSan: string;
  evalCp: number; // from White's perspective
  mate?: number;
  wdl?: WdlStats;
  depth: number;
  pv: string[];
  lines?: StockfishLine[];
  source: 'stockfish-wasm' | 'local-ab';
}

const PIECE_VAL: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Piece-square tables (from White's perspective, index 0 = a8 .. 63 = h1)
const PST_PAWN = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 27, 27, 10,  5,  5,
  0,  0,  0, 24, 24,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-20,-20, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0,
];
const PST_KNIGHT = [
 -50,-40,-30,-30,-30,-30,-40,-50,
 -40,-20,  0,  0,  0,  0,-20,-40,
 -30,  0, 10, 15, 15, 10,  0,-30,
 -30,  5, 15, 20, 20, 15,  5,-30,
 -30,  0, 15, 20, 20, 15,  0,-30,
 -30,  5, 10, 15, 15, 10,  5,-30,
 -40,-20,  0,  5,  5,  0,-20,-40,
 -50,-40,-30,-30,-30,-30,-40,-50,
];
const PST_BISHOP = [
 -20,-10,-10,-10,-10,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5, 10, 10,  5,  0,-10,
 -10,  5,  5, 10, 10,  5,  5,-10,
 -10,  0, 10, 10, 10, 10,  0,-10,
 -10, 10, 10, 10, 10, 10, 10,-10,
 -10,  5,  0,  0,  0,  0,  5,-10,
 -20,-10,-10,-10,-10,-10,-10,-20,
];
const PST_ROOK = [
  0,  0,  0,  0,  0,  0,  0,  0,
  5, 10, 10, 10, 10, 10, 10,  5,
 -5,  0,  0,  0,  0,  0,  0, -5,
 -5,  0,  0,  0,  0,  0,  0, -5,
 -5,  0,  0,  0,  0,  0,  0, -5,
 -5,  0,  0,  0,  0,  0,  0, -5,
 -5,  0,  0,  0,  0,  0,  0, -5,
  0,  0,  0,  5,  5,  0,  0,  0,
];
const PST_QUEEN = [
 -20,-10,-10, -5, -5,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5,  5,  5,  5,  0,-10,
  -5,  0,  5,  5,  5,  5,  0, -5,
   0,  0,  5,  5,  5,  5,  0, -5,
 -10,  5,  5,  5,  5,  5,  0,-10,
 -10,  0,  5,  0,  0,  0,  0,-10,
 -20,-10,-10, -5, -5,-10,-10,-20,
];
const PST_KING = [
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -20,-30,-30,-40,-40,-30,-30,-20,
 -10,-20,-20,-20,-20,-20,-20,-10,
  20, 20,  0,  0,  0,  0, 20, 20,
  20, 30, 10,  0,  0, 10, 30, 20,
];

function pstValue(type: string, idx: number, color: 'w' | 'b'): number {
  const tableIdx = color === 'w' ? idx : 63 - idx;
  switch (type) {
    case 'p': return PST_PAWN[tableIdx];
    case 'n': return PST_KNIGHT[tableIdx];
    case 'b': return PST_BISHOP[tableIdx];
    case 'r': return PST_ROOK[tableIdx];
    case 'q': return PST_QUEEN[tableIdx];
    case 'k': return PST_KING[tableIdx];
    default: return 0;
  }
}

export function evaluateStaticCp(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -15000 : 15000;
  }
  if (chess.isDraw()) return 0;

  const board = chess.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (!piece) continue;
      const idx = r * 8 + f;
      const val = (PIECE_VAL[piece.type] ?? 0) + pstValue(piece.type, idx, piece.color);
      score += piece.color === 'w' ? val : -val;
    }
  }
  return score;
}

function moveOrderScore(move: { captured?: string; promotion?: string; san: string }): number {
  let s = 0;
  if (move.captured) s += 100 + (PIECE_VAL[move.captured] ?? 0);
  if (move.promotion) s += 800;
  if (move.san.includes('+')) s += 40;
  if (move.san.includes('#')) s += 10000;
  return s;
}

function alphaBeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateStaticCp(chess);
  }
  const moves = chess.moves({ verbose: true }).sort((a, b) => moveOrderScore(b) - moveOrderScore(a));
  if (moves.length === 0) return evaluateStaticCp(chess);

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = alphaBeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = alphaBeta(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function analyzePositionLocal(fen: string, depth = 2): EngineEval {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true }).sort((a, b) => moveOrderScore(b) - moveOrderScore(a));
  if (moves.length === 0) {
    return {
      bestMoveUci: '',
      bestMoveSan: '',
      evalCp: evaluateStaticCp(chess),
      depth: 0,
      pv: [],
      source: 'local-ab',
    };
  }

  const maxDepth = Math.max(1, Math.min(3, depth));
  const maximizing = chess.turn() === 'w';
  let bestMove = moves[0];
  let bestVal = maximizing ? -Infinity : Infinity;

  for (const m of moves) {
    chess.move(m);
    const val = alphaBeta(chess, maxDepth - 1, -Infinity, Infinity, !maximizing);
    chess.undo();
    if (maximizing ? val > bestVal : val < bestVal) {
      bestVal = val;
      bestMove = m;
    }
  }

  return {
    bestMoveUci: `${bestMove.from}${bestMove.to}${bestMove.promotion || ''}`,
    bestMoveSan: bestMove.san,
    evalCp: bestVal,
    depth: maxDepth,
    pv: [bestMove.san],
    source: 'local-ab',
  };
}

/**
 * Streaming deep Stockfish 19 WASM analysis with automatic fallback to local alpha-beta.
 */
export async function analyzeWithStockfish(params: {
  fen: string;
  depth?: number;
  multiPv?: number;
  onUpdate?: (ev: EngineEval) => void;
}): Promise<EngineEval> {
  const res = await stockfishClient.search({
    fen: params.fen,
    depth: params.depth ?? 14,
    multiPv: params.multiPv ?? 3,
    skillLevel: 20,
    onUpdate: params.onUpdate
      ? (lines, depth) => {
          const top = lines[0];
          if (!top) return;
          params.onUpdate!({
            bestMoveUci: top.pvUci[0] || '',
            bestMoveSan: top.pvSan[0] || '',
            evalCp: top.evalCp,
            mate: top.mate,
            wdl: top.wdl,
            depth,
            pv: top.pvSan,
            lines,
            source: 'stockfish-wasm',
          });
        }
      : undefined,
  });

  if (res) {
    return {
      bestMoveUci: res.bestMoveUci,
      bestMoveSan: res.bestMoveSan,
      evalCp: res.evalCp,
      mate: res.mate,
      wdl: res.wdl,
      depth: res.depth,
      pv: res.lines[0]?.pvSan ?? (res.bestMoveSan ? [res.bestMoveSan] : []),
      lines: res.lines,
      source: 'stockfish-wasm',
    };
  }

  // Fallback if Stockfish WASM couldn't load (or was cancelled)
  return analyzePositionLocal(params.fen, 2);
}

/**
 * Synchronous fallback bot move picker (kept for reliability if WASM is unavailable).
 */
export function pickBotMove(
  fen: string,
  opts: { skillLevel: number; depth: number; engineType?: 'stockfish' | 'maia' }
): { from: Square; to: Square; promotion?: string; san: string } | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  const maximizing = chess.turn() === 'w';
  const searchDepth = opts.skillLevel >= 14 ? 2 : 1;

  const scored = moves.map((m) => {
    chess.move(m);
    let score = alphaBeta(chess, searchDepth - 1, -Infinity, Infinity, !maximizing);
    chess.undo();
    if (opts.engineType === 'maia') {
      if (m.san === 'O-O' || m.san === 'O-O-O') score += maximizing ? 25 : -25;
      if (['e4', 'd4', 'e5', 'd5'].includes(m.to)) score += maximizing ? 12 : -12;
    }
    return { move: m, score };
  });

  scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));

  const randomness = Math.max(0, 1 - opts.skillLevel / 20);
  let chosen = scored[0].move;
  if (randomness > 0.08 && scored.length > 1) {
    const poolSize = Math.min(scored.length, Math.max(2, Math.ceil(randomness * 7)));
    const pickIdx = Math.floor(Math.pow(Math.random(), 1.8) * poolSize);
    chosen = scored[pickIdx].move;
  }

  return {
    from: chosen.from as Square,
    to: chosen.to as Square,
    promotion: chosen.promotion,
    san: chosen.san,
  };
}

/**
 * Async bot move picker powered by real Stockfish 19 WASM (`Skill Level` 0..20).
 * For `maia` human-like bots, requests MultiPV=4 and softly picks among sensible candidate moves.
 */
export async function pickBotMoveAsync(
  fen: string,
  opts: {
    skillLevel: number;
    depth: number;
    engineType?: 'stockfish' | 'maia';
  }
): Promise<{ from: Square; to: Square; promotion?: string; san: string; source: 'stockfish-wasm' | 'local-ab' } | null> {
  const isMaia = opts.engineType === 'maia';
  const targetDepth = Math.max(1, Math.min(14, opts.depth || 6));
  const movetimeMs = Math.min(1800, 220 + targetDepth * 110);

  const res = await stockfishClient.search({
    fen,
    movetimeMs,
    multiPv: isMaia ? 4 : 1,
    skillLevel: opts.skillLevel,
  });

  if (res && res.bestMoveUci) {
    let chosenUci = res.bestMoveUci;
    if (isMaia && res.lines.length > 1) {
      const topEval = res.lines[0].evalCp;
      const turnSign = fen.split(' ')[1] === 'b' ? -1 : 1;
      const plausible = res.lines.filter((l) => (topEval - l.evalCp) * turnSign <= 90 && l.pvUci[0]);
      if (plausible.length > 1) {
        const pick = plausible[Math.floor(Math.pow(Math.random(), 1.6) * plausible.length)];
        chosenUci = pick.pvUci[0];
      }
    }

    const chess = new Chess(fen);
    try {
      const m = chess.move({
        from: chosenUci.slice(0, 2),
        to: chosenUci.slice(2, 4),
        promotion: chosenUci.length > 4 ? chosenUci[4] : undefined,
      });
      if (m) {
        return {
          from: m.from as Square,
          to: m.to as Square,
          promotion: m.promotion,
          san: m.san,
          source: 'stockfish-wasm',
        };
      }
    } catch {
      // fall through to local fallback
    }
  }

  const fb = pickBotMove(fen, opts);
  return fb ? { ...fb, source: 'local-ab' } : null;
}

/**
 * Run full post-game review returning accuracy %, phase splits, move badges, motives, and Coach notes.
 * Uses real Stockfish 19 WASM when available (depth 10 per position by default, configurable)
 * for accurate blunder/brilliant detection; falls back gracefully to local alpha-beta otherwise.
 */
export async function runGameReview(
  initialFen: string,
  sanMoves: string[],
  opts: {
    whiteRating?: number;
    blackRating?: number;
    moveTimesMs?: number[];
    depth?: number;
    onProgress?: (pct: number, engineSource?: 'stockfish-wasm' | 'local-ab') => void;
  } = {}
): Promise<GameReviewReport & { engineSource: 'stockfish-wasm' | 'local-ab' }> {
  const chess = new Chess(initialFen);
  const analyzed: AnalyzedMove[] = [];
  const playedSans: string[] = [];

  const sfReady = await stockfishClient.init();
  const source: 'stockfish-wasm' | 'local-ab' = sfReady ? 'stockfish-wasm' : 'local-ab';
  const reviewDepth = opts.depth ?? (sfReady ? 10 : 2);

  // Cache evaluations so evalBefore(i+1) reuses evalAfter(i) and runs 2x faster!
  let cachedEval: { evalCp: number; bestMoveUci: string; bestMoveSan: string } | null = null;

  for (let i = 0; i < sanMoves.length; i++) {
    const san = sanMoves[i];
    const fenBefore = chess.fen();
    const color = chess.turn();

    const beforeEval =
      cachedEval ??
      (sfReady
        ? (await stockfishClient.search({ fen: fenBefore, depth: reviewDepth, multiPv: 1, skillLevel: 20 })) ??
          analyzePositionLocal(fenBefore, 2)
        : analyzePositionLocal(fenBefore, 2));

    const moved = chess.move(san);
    if (!moved) break;
    playedSans.push(moved.san);

    const fenAfter = chess.fen();
    const afterEval =
      chess.isGameOver()
        ? { evalCp: evaluateStaticCp(chess), bestMoveUci: '', bestMoveSan: '' }
        : sfReady
          ? (await stockfishClient.search({ fen: fenAfter, depth: reviewDepth, multiPv: 1, skillLevel: 20 })) ??
            analyzePositionLocal(fenAfter, 2)
          : analyzePositionLocal(fenAfter, 2);

    cachedEval = afterEval;

    const isBook = i < 10 && Boolean(detectOpening(playedSans));
    const sideSign = color === 'w' ? 1 : -1;
    const winBefore = color === 'w' ? cpToWinProb(beforeEval.evalCp) : 100 - cpToWinProb(beforeEval.evalCp);
    const winAfter = color === 'w' ? cpToWinProb(afterEval.evalCp) : 100 - cpToWinProb(afterEval.evalCp);
    const winProbLoss = Math.max(0, winBefore - winAfter);

    const isSacrifice = Boolean(
      moved.captured === undefined &&
        !moved.san.includes('+') &&
        i > 6 &&
        winProbLoss <= 1.2 &&
        ['Q', 'R', 'B', 'N'].includes(moved.piece.toUpperCase()) &&
        (afterEval.evalCp - beforeEval.evalCp) * sideSign >= 80
    );

    const classification = classifyMove({
      winProbLoss,
      isBook,
      isOnlyGoodMove: beforeEval.bestMoveSan === moved.san && winProbLoss <= 1.0 && Math.abs(beforeEval.evalCp) > 150,
      isSacrifice,
      evalBeforeCp: beforeEval.evalCp,
      evalAfterCp: afterEval.evalCp,
      color,
      san: moved.san,
    });

    const explanation = buildCoachExplanation({
      fenBefore,
      fenAfter,
      san: moved.san,
      color,
      classification,
      bestMoveSan: beforeEval.bestMoveSan !== moved.san ? beforeEval.bestMoveSan : undefined,
      evalBeforeCp: beforeEval.evalCp,
      evalAfterCp: afterEval.evalCp,
    });

    const motives = detectTacticalMotives({
      fenBefore,
      fenAfter,
      san: moved.san,
      color,
    });

    analyzed.push({
      ply: i + 1,
      san: moved.san,
      uci: `${moved.from}${moved.to}${moved.promotion || ''}`,
      color,
      fenBefore,
      fenAfter,
      evalBeforeCp: beforeEval.evalCp,
      evalAfterCp: afterEval.evalCp,
      bestMoveUci: beforeEval.bestMoveUci,
      bestMoveSan: beforeEval.bestMoveSan,
      classification,
      winProbLoss: Number(winProbLoss.toFixed(2)),
      explanation,
      motives,
      timeSpentMs: opts.moveTimesMs?.[i],
    });

    opts.onProgress?.(Math.round(((i + 1) / sanMoves.length) * 100), source);
    await new Promise((r) => setTimeout(r, 0));
  }

  return {
    ...buildGameReviewReport(analyzed, opts.whiteRating ?? 1500, opts.blackRating ?? 1500),
    engineSource: source,
  };
}
