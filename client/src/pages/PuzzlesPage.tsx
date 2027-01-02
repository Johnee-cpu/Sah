import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Flag,
  Flame,
  Lightbulb,
  Microscope,
  Puzzle,
  RotateCw,
  Swords,
  Target,
  Timer,
  Zap,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { BUNDLED_PUZZLES, hasFeature, type PuzzleItem } from '@sah/shared';
import lichessPuzzlesRaw from '../data/lichess-puzzles.json';
import { ChessBoard } from '../components/ChessBoard';
import { ChessPiece } from '../components/PieceSVGs';
import { TierBadge } from '../components/TierBadge';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';
import { playChessSound } from '../lib/audio';
import { triggerHaptic } from '../lib/haptics';
import { loadOfflineStats, recordOfflinePuzzleAttempt } from '../lib/offlineArchive';
import { formatMoveForSpeech, speakQueued, waitForSpeechIdle } from '../lib/voice';

type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard' | 'veryhard';

function shufflePuzzles<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
interface MissedPuzzleEntry {
  id: string;
  missedAt: number;
  intervalMs: number;
  dueAt: number;
}

const MISSED_KEY = 'sah_missed_puzzles';
function loadMissedQueue(): MissedPuzzleEntry[] {
  try {
    const raw = localStorage.getItem(MISSED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function saveMissedQueue(entries: MissedPuzzleEntry[]): void {
  try {
    localStorage.setItem(MISSED_KEY, JSON.stringify(entries.slice(0, 120)));
  } catch {
    // ignore
  }
}

const LICHESS_PUZZLES: PuzzleItem[] = (() => {
  const raw = lichessPuzzlesRaw as PuzzleItem[];
  const valid: PuzzleItem[] = [];
  for (const p of raw) {
    if (!p || !p.fen || !Array.isArray(p.moves) || p.moves.length < 2) continue;
    try {
      const c = new Chess(p.fen);
      const setup = c.move({
        from: p.moves[0].slice(0, 2),
        to: p.moves[0].slice(2, 4),
        promotion: p.moves[0][4] || undefined,
      });
      if (setup) valid.push(p);
    } catch {
      // skip invalid FEN/setup move
    }
  }
  return valid.length ? valid : BUNDLED_PUZZLES;
})();

type PuzzleMode = 'rated' | 'daily' | 'rush3' | 'rush5' | 'survival' | 'storm' | 'streak' | 'battle' | 'retry';

export const PuzzlesPage: React.FC = () => {
  const { user, settings, effectiveTier, openInAnalyze, setActiveTab } = useApp();
  const t = getPack(settings.language);
  const [puzzles, setPuzzles] = useState<PuzzleItem[]>(LICHESS_PUZZLES);
  const [mode, setMode] = useState<PuzzleMode>('rated');
  const [theme, setTheme] = useState('all');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [missedQueue, setMissedQueue] = useState<MissedPuzzleEntry[]>(() => loadMissedQueue());
  const [offlinePuzzleRating, setOfflinePuzzleRating] = useState<number>(() => loadOfflineStats().puzzleRating);
  const [index, setIndex] = useState(0);
  const [stepIdx, setStepIdx] = useState(1);
  const [chess, setChess] = useState<Chess>(() => new Chess(LICHESS_PUZZLES[0].fen));
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong' | 'solved' | 'resigned'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [jumpNext, setJumpNext] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('sah_puzzle_jump_next');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const toggleJumpNext = (checked: boolean) => {
    setJumpNext(checked);
    try {
      localStorage.setItem('sah_puzzle_jump_next', checked ? '1' : '0');
    } catch {
      // ignore
    }
  };
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [ratedEnabled, setRatedEnabled] = useState<boolean>(true);

  // Rush / Storm / Streak / Battle state
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState<number | null>(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [oppBattleScore, setOppBattleScore] = useState(0);
  const [lastDelta, setLastDelta] = useState<number | null>(null);
  const [rushBest, setRushBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('sah_puzzle_rush_best') || '0') || 0;
    } catch {
      return 0;
    }
  });
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailyNotice, setDailyNotice] = useState('');

  const updateRushBest = useCallback((nextScore: number) => {
    setRushBest((prev) => {
      if (nextScore > prev) {
        try {
          localStorage.setItem('sah_puzzle_rush_best', String(nextScore));
        } catch {
          // ignore storage errors
        }
        return nextScore;
      }
      return prev;
    });
  }, []);

  const recordMissed = useCallback((id: string) => {
    setMissedQueue((prev) => {
      const existing = prev.find((e) => e.id === id);
      const nextInterval = existing ? Math.min(7 * 86_400_000, Math.round(existing.intervalMs * 0.5)) : 10 * 60_000;
      const entry: MissedPuzzleEntry = {
        id,
        missedAt: Date.now(),
        intervalMs: Math.max(60_000, nextInterval),
        dueAt: Date.now() + 60_000,
      };
      const next = [entry, ...prev.filter((e) => e.id !== id)];
      saveMissedQueue(next);
      return next;
    });
  }, []);

  const markMissedSolved = useCallback((id: string) => {
    setMissedQueue((prev) => {
      const next = prev.filter((e) => e.id !== id);
      saveMissedQueue(next);
      return next;
    });
  }, []);

  const filterCatalog = useCallback((th: string, diff: DifficultyFilter) => {
    return LICHESS_PUZZLES.filter((p) => {
      if (th !== 'all' && !p.themes.includes(th)) return false;
      if (diff === 'easy' && p.rating >= 1100) return false;
      if (diff === 'medium' && (p.rating < 1100 || p.rating > 1650)) return false;
      if (diff === 'hard' && (p.rating <= 1650 || p.rating > 2000)) return false;
      if (diff === 'veryhard' && p.rating <= 2000) return false;
      return true;
    });
  }, []);

  useEffect(() => {
    if (mode === 'retry') return;
    const filtered = filterCatalog(theme, difficulty);
    const pool = filtered.length ? filtered : LICHESS_PUZZLES;
    setPuzzles(shufflePuzzles(pool));
    setIndex(0);
  }, [theme, difficulty, mode, filterCatalog]);

  const currentPuzzle = puzzles[index % puzzles.length] ?? LICHESS_PUZZLES[0];

  const loadPuzzle = useCallback((pz: PuzzleItem) => {
    const c = new Chess(pz.fen);
    let nextStepIdx = 0;
    if (pz.moves.length >= 2) {
      const setupUci = pz.moves[0];
      try {
        const applied = c.move({
          from: setupUci.slice(0, 2),
          to: setupUci.slice(2, 4),
          promotion: setupUci[4] || undefined,
        });
        if (applied) {
          nextStepIdx = 1;
        }
      } catch {
        // leave at initial FEN if setup fails
      }
    }
    setChess(c);
    setOrientation(c.turn());
    setStepIdx(nextStepIdx);
    setFeedback('idle');
    setShowHint(false);
    setShowSolution(false);
    setLastDelta(null);
  }, []);

  useEffect(() => {
    if (currentPuzzle) loadPuzzle(currentPuzzle);
  }, [currentPuzzle, loadPuzzle]);

  useEffect(() => {
    if (!sessionActive || timeLeftSec === null) return;
    if (timeLeftSec <= 0) {
      setSessionActive(false);
      playChessSound('end', settings.soundEnabled);
      apiFetch('/api/puzzles/highscore', {
        method: 'POST',
        body: JSON.stringify({ mode, score }),
      }).catch(() => {});
      return;
    }
    const id = setInterval(() => {
      setTimeLeftSec((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
      if (mode === 'battle' && Math.random() < 0.085) {
        setOppBattleScore((s) => s + 1);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [sessionActive, timeLeftSec, mode, score, settings.soundEnabled]);

  const allThemes = useMemo(() => {
    const set = new Set<string>();
    for (const p of LICHESS_PUZZLES) for (const th of p.themes) set.add(th);
    return ['all', ...Array.from(set)];
  }, []);

  const loadDailyPuzzle = useCallback(async () => {
    setDailyLoading(true);
    setDailyNotice('');
    try {
      const res = await fetch('https://lichess.org/api/puzzle/daily');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const pgn: string | undefined = data?.game?.pgn;
      const solution: string[] | undefined = data?.puzzle?.solution;
      if (pgn && Array.isArray(solution) && solution.length > 0) {
        const c = new Chess();
        c.loadPgn(pgn);
        const fenAfterGame = c.fen();
        const dailyItem: PuzzleItem = {
          id: data?.puzzle?.id ? `lichess-daily-${data.puzzle.id}` : 'lichess-daily',
          fen: fenAfterGame,
          moves: solution,
          rating: Number(data?.puzzle?.rating) || 1500,
          themes: Array.isArray(data?.puzzle?.themes) ? data.puzzle.themes : ['daily'],
          title: 'Lichess Puzzle of the Day',
        };
        setChess(new Chess(fenAfterGame));
        setOrientation(c.turn());
        setStepIdx(0);
        setFeedback('idle');
        setShowHint(false);
        setShowSolution(false);
        setLastDelta(null);
        setPuzzles([dailyItem, ...LICHESS_PUZZLES]);
        setIndex(0);
        setDailyNotice(t.puzzles.liveFromLichess);
        setDailyLoading(false);
        return;
      }
      throw new Error('Malformed daily puzzle response');
    } catch {
      const dayNum = Math.floor(Date.now() / 86_400_000);
      const fallback = LICHESS_PUZZLES[dayNum % LICHESS_PUZZLES.length] ?? LICHESS_PUZZLES[0];
      loadPuzzle(fallback);
      setDailyNotice(t.puzzles.offlineFallback);
      setDailyLoading(false);
    }
  }, [loadPuzzle, t.puzzles.liveFromLichess, t.puzzles.offlineFallback]);

  const startMode = (m: PuzzleMode) => {
    setMode(m);
    setScore(0);
    setStrikes(0);
    setOppBattleScore(0);
    setDailyNotice('');
    if (m === 'rush3' || m === 'storm' || m === 'battle') {
      if (m === 'rush3') {
        const sorted = [...LICHESS_PUZZLES].sort((a, b) => a.rating - b.rating);
        const startIdx = sorted.findIndex((p) => p.rating >= 850);
        setPuzzles(sorted);
        setIndex(startIdx >= 0 ? startIdx : 0);
      } else {
        setIndex(Math.floor(Math.random() * puzzles.length));
      }
      setTimeLeftSec(180);
      setSessionActive(true);
    } else if (m === 'rush5') {
      setIndex(Math.floor(Math.random() * puzzles.length));
      setTimeLeftSec(300);
      setSessionActive(true);
    } else if (m === 'survival' || m === 'streak') {
      setIndex(Math.floor(Math.random() * puzzles.length));
      setTimeLeftSec(null);
      setSessionActive(true);
    } else if (m === 'retry') {
      const ids = new Set(missedQueue.map((e) => e.id));
      const queueItems = LICHESS_PUZZLES.filter((p) => ids.has(p.id));
      setPuzzles(queueItems.length ? queueItems : LICHESS_PUZZLES);
      setIndex(0);
      setTimeLeftSec(null);
      setSessionActive(false);
    } else {
      const filtered = filterCatalog(theme, difficulty);
      setPuzzles(filtered.length ? filtered : LICHESS_PUZZLES);
      setIndex(Math.floor(Math.random() * Math.max(1, filtered.length)));
      setTimeLeftSec(null);
      setSessionActive(false);
    }
    if (m === 'daily') {
      void loadDailyPuzzle();
    }
  };

  const nextPuzzle = () => {
    setIndex((i) => (i + 1) % puzzles.length);
  };

  const resignPuzzle = () => {
    if (feedback === 'solved' || feedback === 'resigned') return;
    playChessSound('end', settings.soundEnabled);
    triggerHaptic('error', settings.hapticsEnabled);
    setFeedback('resigned');
    setShowHint(true);
    recordMissed(currentPuzzle.id);
    setOfflinePuzzleRating(recordOfflinePuzzleAttempt(false, currentPuzzle.rating).puzzleRating);
    if (sessionActive) {
      setSessionActive(false);
      apiFetch('/api/puzzles/highscore', {
        method: 'POST',
        body: JSON.stringify({ mode, score }),
      }).catch(() => {});
    } else if (mode === 'rated' || mode === 'daily') {
      apiFetch<{ ratingDelta: number }>(`/api/puzzles/${currentPuzzle.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ solved: false }),
      })
        .then((r) => setLastDelta(r.ratingDelta))
        .catch(() => {});
    }
  };

  const handleMove = (mv: { from: Square; to: Square; promotion?: string }) => {
    if (feedback === 'solved' || feedback === 'resigned') return false;
    const expectedUci = currentPuzzle.moves[stepIdx];
    const playedUci = `${mv.from}${mv.to}${mv.promotion || ''}`;
    const c = new Chess(chess.fen());
    const legal = c.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
    if (!legal) return false;

    const match =
      expectedUci &&
      (playedUci === expectedUci ||
        `${mv.from}${mv.to}` === expectedUci.slice(0, 4) ||
        c.isCheckmate());

    if (match) {
      setShowHint(false);
      setChess(c);
      playChessSound(c.isCheckmate() ? 'end' : 'move', settings.soundEnabled);
      triggerHaptic(c.isCheckmate() ? 'success' : 'move', settings.hapticsEnabled);
      if (settings.spokenMovesEnabled) {
        const spoken = formatMoveForSpeech(legal, settings.language, c.turn(), c.inCheck(), c.isCheckmate(), c.isDraw(), false);
        void speakQueued(spoken, settings.language, true, settings.speechRate);
      }
      const nextStep = stepIdx + 1;
      if (nextStep >= currentPuzzle.moves.length || c.isCheckmate()) {
        setFeedback('solved');
        triggerHaptic('success', settings.hapticsEnabled);
        markMissedSolved(currentPuzzle.id);
        setOfflinePuzzleRating(recordOfflinePuzzleAttempt(true, currentPuzzle.rating).puzzleRating);
        setScore((s) => {
          const next = s + 1;
          if (mode === 'rush3') updateRushBest(next);
          return next;
        });
        if (mode === 'rated' || mode === 'daily') {
          apiFetch<{ ratingDelta: number }>(`/api/puzzles/${currentPuzzle.id}/attempt`, {
            method: 'POST',
            body: JSON.stringify({ solved: true }),
          })
            .then((r) => setLastDelta(r.ratingDelta))
            .catch(() => {});
        }
        if (sessionActive || jumpNext) {
          setTimeout(() => nextPuzzle(), sessionActive ? 450 : 750);
        }
      } else {
        setFeedback('correct');
        const replyUci = currentPuzzle.moves[nextStep];
        void (async () => {
          if (settings.spokenMovesEnabled) {
            await waitForSpeechIdle(settings.moveSpeechPauseMs);
          } else {
            await new Promise((r) => setTimeout(r, 320));
          }
          const c2 = new Chess(c.fen());
          const reply = c2.move({
            from: replyUci.slice(0, 2),
            to: replyUci.slice(2, 4),
            promotion: replyUci[4] || undefined,
          });
          setChess(c2);
          setStepIdx(nextStep + 1);
          if (reply && settings.spokenMovesEnabled) {
            const spokenReply = formatMoveForSpeech(reply, settings.language, c2.turn(), c2.inCheck(), c2.isCheckmate(), c2.isDraw(), true);
            void speakQueued(spokenReply, settings.language, true, settings.speechRate);
          }
        })();
      }
      return true;
    }

    playChessSound('error', settings.soundEnabled);
    triggerHaptic('error', settings.hapticsEnabled);
    recordMissed(currentPuzzle.id);
    setOfflinePuzzleRating(recordOfflinePuzzleAttempt(false, currentPuzzle.rating).puzzleRating);
    setFeedback('wrong');
    if (mode === 'streak') {
      setSessionActive(false);
    } else if (mode === 'rush3' || mode === 'rush5' || mode === 'survival' || mode === 'battle') {
      const nextStrikes = strikes + 1;
      setStrikes(nextStrikes);
      if (nextStrikes >= 3) {
        setSessionActive(false);
      }
    }
    if (mode === 'rated') {
      apiFetch<{ ratingDelta: number }>(`/api/puzzles/${currentPuzzle.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ solved: false }),
      })
        .then((r) => setLastDelta(r.ratingDelta))
        .catch(() => {});
    }
    return false;
  };

  const hintArrow =
    showHint && currentPuzzle.moves[stepIdx]
      ? [{ from: currentPuzzle.moves[stepIdx].slice(0, 2), to: currentPuzzle.moves[stepIdx].slice(2, 4), color: '#10b981' }]
      : [];

  const rushUnlimited = hasFeature(effectiveTier, 'unlimitedPuzzleRush');

  useEffect(() => {
    setViewPly(null);
  }, [currentPuzzle.id, stepIdx]);

  const puzzleTimeline = useMemo(() => {
    const fens: string[] = [currentPuzzle.fen];
    const sans: string[] = [];
    const lastMoves: Array<{ from: string; to: string } | null> = [null];
    const revealAll = showSolution || feedback === 'solved' || feedback === 'resigned';
    const limit = revealAll ? currentPuzzle.moves.length : Math.min(stepIdx, currentPuzzle.moves.length);
    const baseParts = currentPuzzle.fen.split(' ');
    const startTurn = baseParts[1] === 'b' ? 'b' : 'w';
    const startMoveNum = Math.max(1, Number(baseParts[5]) || 1);
    try {
      const c = new Chess(currentPuzzle.fen);
      for (let i = 0; i < limit; i++) {
        const uci = currentPuzzle.moves[i];
        if (!uci || uci.length < 4) break;
        const m = c.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4] || undefined,
        });
        if (!m) break;
        sans.push(m.san);
        fens.push(c.fen());
        lastMoves.push({ from: m.from, to: m.to });
      }
    } catch {
      // ignore invalid puzzle line
    }
    // Build 2-column rows [moveNum, whitePlyIdx | null, blackPlyIdx | null]
    const rows: Array<{ moveNum: number; whiteIdx: number | null; blackIdx: number | null }> = [];
    let moveNum = startMoveNum;
    let i = 0;
    if (startTurn === 'b' && sans.length > 0) {
      rows.push({ moveNum, whiteIdx: null, blackIdx: 0 });
      moveNum++;
      i = 1;
    }
    while (i < sans.length) {
      const whiteIdx = i;
      const blackIdx = i + 1 < sans.length ? i + 1 : null;
      rows.push({ moveNum, whiteIdx, blackIdx });
      moveNum++;
      i += 2;
    }
    return { fens, sans, lastMoves, rows };
  }, [currentPuzzle, stepIdx, showSolution, feedback]);

  const maxPly = puzzleTimeline.fens.length - 1;
  const activePly = viewPly === null ? maxPly : Math.max(0, Math.min(viewPly, maxPly));
  const activeFen = viewPly === null ? chess.fen() : (puzzleTimeline.fens[activePly] ?? chess.fen());
  const activeLastMove = puzzleTimeline.lastMoves[activePly] ?? null;
  const displayRating = user ? user.ratings.puzzle : offlinePuzzleRating;
  const turnSide = chess.turn();

  return (
    <div className="max-w-[1380px] mx-auto space-y-3.5">
      {/* Compact Header & Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-xl font-bold tracking-wider uppercase text-[var(--text-on-wood)] flex items-center gap-2">
            <Puzzle size={20} className="text-[var(--wood-accent)]" /> {t.puzzles.title}
          </h1>
          {dailyNotice && (
            <span className="px-2 py-0.5 rounded-[4px] bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)] font-display text-[10px]">
              {dailyNotice}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'rated', label: t.puzzles.rated, icon: Puzzle },
            { id: 'daily', label: dailyLoading ? t.puzzles.dailyLoading : t.puzzles.daily, icon: Flame },
            { id: 'storm', label: t.puzzles.storm, icon: Zap },
            { id: 'streak', label: t.puzzles.streak, icon: Flame },
            { id: 'rush3', label: `${t.puzzles.rush3} (${rushBest})`, icon: Timer },
            { id: 'survival', label: t.puzzles.survival, icon: Timer },
            { id: 'battle', label: t.puzzles.battle, icon: Swords },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => startMode(m.id as PuzzleMode)}
                className={`px-3 py-2 min-h-[36px] flex items-center gap-1.5 cursor-pointer transition ${
                  mode === m.id ? 'sah-btn-active' : 'sah-btn'
                }`}
              >
                <Icon size={13} /> {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Lichess Reference Layout in SAH Wood & Parchment Theme */}
      <div className="grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_285px] xl:grid-cols-[260px_minmax(0,1fr)_315px] gap-4 items-start">
        {/* LEFT RAIL: Meta, Rated + Big Rating, Themes, Jump-to-next + Difficulty */}
        <aside className="space-y-3 order-2 lg:order-1">
          {/* Card 1: Puzzle Metadata */}
          <div className="sah-card p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] flex items-center justify-center shrink-0 text-[var(--forest)]">
                <Target size={19} />
              </div>
              <div className="min-w-0">
                <div className="font-display text-xs font-bold text-[var(--ink)] truncate">
                  {t.puzzles.puzzleLabel} <span className="text-[var(--forest)]">#{currentPuzzle.id.slice(0, 8)}</span>
                </div>
                <div className="font-body text-xs text-[var(--ink-muted)]">
                  {t.puzzles.ratingLabel}{' '}
                  <strong className="sah-clock text-[var(--ink)]">
                    {feedback === 'solved' || feedback === 'resigned' ? currentPuzzle.rating : t.puzzles.hidden}
                  </strong>
                </div>
                <div className="font-body text-[11px] text-[var(--ink-muted)] truncate">
                  {currentPuzzle.title || t.puzzles.tacticalPuzzle}
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-[var(--brass)]/40 flex flex-wrap gap-1">
              {currentPuzzle.themes.slice(0, 4).map((th) => (
                <span
                  key={th}
                  className="px-1.5 py-0.5 rounded-[3px] bg-[var(--parchment-alt)] border border-[var(--brass)]/70 text-[10px] font-body text-[var(--ink)]"
                >
                  #{th}
                </span>
              ))}
            </div>
          </div>

          {/* Card 2: Rated Toggle + Large Rating Display */}
          <div className="sah-card p-3.5 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={ratedEnabled}
                onClick={() => setRatedEnabled((v) => !v)}
                className={`relative w-10 h-5 rounded-full border transition cursor-pointer ${
                  ratedEnabled
                    ? 'bg-[var(--forest)] border-[var(--brass-bright)]'
                    : 'bg-[var(--parchment-alt)] border-[var(--brass)]'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3.5 h-3.5 rounded-full transition-all ${
                    ratedEnabled ? 'left-5 bg-[var(--accent-fg)]' : 'left-0.5 bg-[var(--ink-muted)]'
                  }`}
                />
              </button>
              <span className="font-display text-xs font-bold text-[var(--ink)]">
                {ratedEnabled ? t.puzzles.rated : t.puzzles.casual}
              </span>
              {lastDelta !== null && (
                <span
                  className={`ml-auto sah-clock text-xs font-bold ${
                    lastDelta >= 0 ? 'text-[var(--forest)]' : 'text-[var(--danger)]'
                  }`}
                >
                  {lastDelta >= 0 ? `+${lastDelta}` : lastDelta}
                </span>
              )}
            </label>
            <div className="text-center py-1">
              <div className="sah-clock text-4xl font-bold tracking-tight text-[var(--ink)]">
                {displayRating}
              </div>
              <div className="font-display text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                {user ? t.puzzles.yourPuzzle : t.puzzles.localRating}
              </div>
            </div>
          </div>

          {/* Card 3: Puzzle Themes */}
          <div className="sah-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-xs font-bold text-[var(--forest)]">{t.puzzles.themesHeader}</div>
              <button
                type="button"
                onClick={() => startMode(mode === 'retry' ? 'rated' : 'retry')}
                disabled={missedQueue.length === 0 && mode !== 'retry'}
                className={`px-3 py-1.5 min-h-[34px] text-[11px] cursor-pointer disabled:opacity-45 ${
                  mode === 'retry' ? 'sah-btn-active' : 'sah-btn'
                }`}
              >
                {t.puzzles.missed} ({missedQueue.length})
              </button>
            </div>
            <p className="font-body text-xs text-[var(--ink-muted)] leading-snug">
              {t.puzzles.themesDesc}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {allThemes.slice(0, 10).map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => setTheme(th)}
                  className={`px-2.5 py-1.5 min-h-[34px] text-[11px] capitalize cursor-pointer ${
                    theme === th ? 'sah-btn-active' : 'sah-btn'
                  }`}
                >
                  {th === 'all' ? t.common.all : th}
                </button>
              ))}
            </div>
          </div>

          {/* Card 4: Jump to Next Immediately + Difficulty Level */}
          <div className="sah-card p-3.5 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={jumpNext}
                onClick={() => toggleJumpNext(!jumpNext)}
                className={`relative w-10 h-5 rounded-full border shrink-0 transition cursor-pointer ${
                  jumpNext
                    ? 'bg-[var(--forest)] border-[var(--brass-bright)]'
                    : 'bg-[var(--parchment-alt)] border-[var(--brass)]'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3.5 h-3.5 rounded-full transition-all ${
                    jumpNext ? 'left-5 bg-[var(--accent-fg)]' : 'left-0.5 bg-[var(--ink-muted)]'
                  }`}
                />
              </button>
              <span className="font-body text-xs font-semibold text-[var(--ink)] leading-tight">
                {t.puzzles.jumpNextImmediate}
              </span>
            </label>

            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-xs text-[var(--ink-muted)] shrink-0">{t.puzzles.difficultyLabel}</span>
              <select
                value={difficulty}
                onChange={(e) => {
                  if (mode === 'retry') setMode('rated');
                  setDifficulty(e.target.value as DifficultyFilter);
                }}
                aria-label={t.puzzles.difficultyLabel}
                className="flex-1 min-w-0 min-h-[38px] px-3 py-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] text-xs font-body text-[var(--ink)] cursor-pointer"
              >
                <option value="all">{t.puzzles.diffAll}</option>
                <option value="easy">{t.puzzles.diffEasy}</option>
                <option value="medium">{t.puzzles.diffMedium}</option>
                <option value="hard">{t.puzzles.diffHard}</option>
                <option value="veryhard">{t.puzzles.diffExpert}</option>
              </select>
            </div>
          </div>

          {!rushUnlimited && (
            <div className="sah-card p-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-display text-[11px] font-bold flex items-center gap-1.5 text-[var(--ink)]">
                  {t.puzzles.rushLimitsTitle} <TierBadge tier="plus" />
                </div>
              </div>
              <button onClick={() => setActiveTab('settings')} className="sah-btn px-2.5 py-1.5 min-h-[34px] text-[10px] shrink-0">
                {t.puzzles.switchTier}
              </button>
            </div>
          )}
        </aside>

        {/* CENTER COLUMN: Hero Chess Board */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-0 max-w-[min(700px,calc(100vh-145px))] mx-auto w-full space-y-2.5">
          <ChessBoard
            fen={activeFen}
            orientation={orientation}
            onMove={handleMove}
            interactive={viewPly === null && feedback !== 'solved' && feedback !== 'resigned'}
            allowedColor={chess.turn()}
            lastMove={activeLastMove}
            palette={settings.boardPalette}
            pieceSet={settings.pieceSet}
            moveInput={settings.moveInput}
            showCoordinates={settings.showCoordinates}
            showLegalMoves={settings.showLegalMoves}
            arrows={viewPly === null ? hintArrow : []}
          />

          {(sessionActive || timeLeftSec === 0 || strikes >= 3) && (
            <div className="sah-card px-4 py-2.5 flex items-center justify-between text-xs font-semibold">
              <span className="font-display text-[var(--forest)] uppercase">{mode}</span>
              <span className="sah-clock text-base">{t.common.score}: {score}</span>
              {mode === 'battle' && <span className="sah-clock text-[var(--forest)]">{t.puzzles.opp}: {oppBattleScore}</span>}
              {timeLeftSec !== null && (
                <span className="sah-clock text-sm">
                  {Math.floor(timeLeftSec / 60)}:{String(timeLeftSec % 60).padStart(2, '0')}
                </span>
              )}
              {(mode === 'rush3' || mode === 'rush5' || mode === 'survival' || mode === 'battle') && (
                <span className="text-[var(--danger)]">{'✕'.repeat(strikes)}{'○'.repeat(Math.max(0, 3 - strikes))}</span>
              )}
            </div>
          )}
        </div>

        {/* RIGHT RAIL: Move List + Your Turn / Actions + Replay Bar (Lichess style) */}
        <div className="order-3 sah-card flex flex-col overflow-hidden lg:min-h-[480px] xl:min-h-[540px]">
          {/* Move List Header */}
          <div className="px-3.5 py-2.5 bg-[var(--parchment-alt)] border-b border-[var(--brass)] flex items-center justify-between">
            <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[var(--ink)]">
              {t.puzzles.movesHeader}
            </span>
            <span className="sah-clock text-[11px] text-[var(--ink-muted)]">
              {puzzleTimeline.sans.length} {t.puzzles.plyUnit}
            </span>
          </div>

          {/* Scrollable 2-Column Move Table */}
          <div className="flex-1 overflow-y-auto max-h-[260px] lg:max-h-[300px] divide-y divide-[var(--brass)]/25 text-xs">
            {puzzleTimeline.rows.length === 0 ? (
              <div className="p-4 text-center font-body text-xs text-[var(--ink-muted)]">
                {t.puzzles.makeBestMove}
              </div>
            ) : (
              puzzleTimeline.rows.map((row) => (
                <div key={row.moveNum} className="grid grid-cols-[36px_1fr_1fr] items-center">
                  <span className="px-2 py-1.5 text-center sah-clock text-[11px] text-[var(--ink-muted)] bg-[var(--parchment-alt)]/60">
                    {row.moveNum}
                  </span>
                  {row.whiteIdx !== null ? (
                    <button
                      type="button"
                      onClick={() => setViewPly(row.whiteIdx! + 1 === maxPly ? null : row.whiteIdx! + 1)}
                      className={`px-2.5 py-1.5 text-left sah-clock font-semibold cursor-pointer transition ${
                        activePly === row.whiteIdx + 1
                          ? 'bg-[var(--forest)] text-[var(--accent-fg)]'
                          : 'text-[var(--ink)] hover:bg-[var(--parchment-alt)]'
                      }`}
                    >
                      {puzzleTimeline.sans[row.whiteIdx]}
                    </button>
                  ) : (
                    <span className="px-2.5 py-1.5 text-[var(--ink-muted)]">…</span>
                  )}
                  {row.blackIdx !== null ? (
                    <button
                      type="button"
                      onClick={() => setViewPly(row.blackIdx! + 1 === maxPly ? null : row.blackIdx! + 1)}
                      className={`px-2.5 py-1.5 text-left sah-clock font-semibold cursor-pointer transition ${
                        activePly === row.blackIdx + 1
                          ? 'bg-[var(--forest)] text-[var(--accent-fg)]'
                          : 'text-[var(--ink)] hover:bg-[var(--parchment-alt)]'
                      }`}
                    >
                      {puzzleTimeline.sans[row.blackIdx]}
                    </button>
                  ) : (
                    <span className="px-2.5 py-1.5" />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Turn Prompt / Feedback Box */}
          <div className="p-4 border-t border-[var(--brass)] bg-[var(--parchment)] space-y-3">
            {feedback === 'solved' ? (
              <div className="p-3 rounded-[4px] bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)] space-y-2 text-center">
                <div className="font-display font-bold text-sm flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={17} /> {t.puzzles.solved}{' '}
                  {lastDelta !== null ? `(${lastDelta >= 0 ? '+' : ''}${lastDelta})` : ''}
                </div>
                <button
                  type="button"
                  onClick={nextPuzzle}
                  className="sah-btn w-full py-2 min-h-[38px] text-xs font-bold cursor-pointer"
                >
                  {t.puzzles.jumpNextPuzzle}
                </button>
              </div>
            ) : feedback === 'wrong' ? (
              <div className="p-3 rounded-[4px] bg-red-900/15 border border-red-800/40 space-y-2 text-center">
                <div className="font-display font-bold text-xs text-red-900 flex items-center justify-center gap-1.5">
                  <XCircle size={16} /> {t.puzzles.notBestMove}
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback('idle')}
                  className="sah-btn px-3 py-1.5 min-h-[36px] text-xs cursor-pointer"
                >
                  {t.common.retry}
                </button>
              </div>
            ) : feedback === 'resigned' ? (
              <div className="p-3 rounded-[4px] bg-red-900/15 border border-red-800/40 space-y-2 text-center">
                <div className="font-display font-bold text-xs text-red-900 flex items-center justify-center gap-1.5">
                  <Flag size={15} /> {t.common.resign}{' '}
                  {lastDelta !== null ? `(${lastDelta >= 0 ? '+' : ''}${lastDelta})` : ''}
                </div>
                <button
                  type="button"
                  onClick={nextPuzzle}
                  className="sah-btn-active w-full py-2 min-h-[38px] text-xs cursor-pointer"
                >
                  {t.puzzles.jumpNextPuzzle}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 justify-center py-1">
                <div className="w-11 h-11 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] flex items-center justify-center shrink-0">
                  <ChessPiece color={turnSide} type="k" set={settings.pieceSet} className="w-9 h-9" />
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-[var(--ink)]">{t.puzzles.yourTurn}</div>
                  <div className="font-body text-xs text-[var(--ink-muted)]">
                    {turnSide === 'w' ? t.puzzles.findBestMoveWhite : t.puzzles.findBestMoveBlack}
                  </div>
                </div>
              </div>
            )}

            {showSolution && (
              <div className="p-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] text-[11px] font-mono-num text-[var(--ink)]">
                <span className="font-display font-bold uppercase text-[var(--forest)] mr-1">{t.puzzles.solutionLabel}</span>
                {currentPuzzle.moves.slice(stepIdx).join(' ')}
              </div>
            )}

            {/* Lichess-style Hint / Solution / Jump actions */}
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="font-display text-[11px] font-bold uppercase text-[var(--forest)] hover:bg-[var(--parchment-alt)] px-3 py-2 min-h-[36px] rounded-[4px] flex items-center gap-1.5 cursor-pointer transition"
              >
                <Lightbulb size={14} /> {t.puzzles.getHint}
              </button>
              <span className="text-[var(--brass)]">•</span>
              <button
                type="button"
                onClick={() => {
                  setShowHint(true);
                  setShowSolution((v) => !v);
                }}
                className="font-display text-[11px] font-bold uppercase text-[var(--forest)] hover:bg-[var(--parchment-alt)] px-3 py-2 min-h-[36px] rounded-[4px] cursor-pointer transition"
              >
                {showSolution ? t.puzzles.hideSolution : t.puzzles.viewSolution}
              </button>
            </div>

            {feedback !== 'solved' && feedback !== 'resigned' && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={nextPuzzle}
                  className="sah-btn-active py-2 min-h-[38px] text-[11px] cursor-pointer"
                >
                  {t.puzzles.jumpNext}
                </button>
                <button
                  type="button"
                  onClick={resignPuzzle}
                  className="sah-btn py-2 min-h-[38px] text-[11px] text-[var(--danger)] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Flag size={13} /> {t.common.resign}
                </button>
              </div>
            )}
          </div>

          {/* Bottom Replay & Utility Control Bar */}
          <div className="px-2 py-2 bg-[var(--parchment-alt)] border-t border-[var(--brass)] flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                title={t.analyze.startPos}
                onClick={() => setViewPly(0)}
                disabled={activePly <= 0}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[4px] text-[var(--ink)] hover:bg-[var(--parchment)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronsLeft size={17} />
              </button>
              <button
                type="button"
                title={t.analyze.prevMove}
                onClick={() => setViewPly(Math.max(0, activePly - 1))}
                disabled={activePly <= 0}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[4px] text-[var(--ink)] hover:bg-[var(--parchment)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                title={t.analyze.nextMove}
                onClick={() => {
                  const next = Math.min(maxPly, activePly + 1);
                  setViewPly(next === maxPly ? null : next);
                }}
                disabled={activePly >= maxPly}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[4px] text-[var(--ink)] hover:bg-[var(--parchment)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight size={17} />
              </button>
              <button
                type="button"
                title={t.analyze.endPos}
                onClick={() => setViewPly(null)}
                disabled={viewPly === null}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[4px] text-[var(--ink)] hover:bg-[var(--parchment)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronsRight size={17} />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title={t.common.flip}
                onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[4px] text-[var(--ink)] hover:bg-[var(--parchment)] cursor-pointer"
              >
                <RotateCw size={16} />
              </button>
              <button
                type="button"
                title={t.puzzles.analyze}
                onClick={() => openInAnalyze({ initialFen: currentPuzzle.fen, moves: [] })}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[4px] text-[var(--ink)] hover:bg-[var(--parchment)] cursor-pointer"
              >
                <Microscope size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
