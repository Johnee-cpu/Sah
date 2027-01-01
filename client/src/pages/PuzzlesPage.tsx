import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Flag, Flame, Lightbulb, Puzzle, RotateCw, Swords, Timer, Zap, CheckCircle2, XCircle } from 'lucide-react';
import { BUNDLED_PUZZLES, hasFeature, type PuzzleItem } from '@sah/shared';
import lichessPuzzlesRaw from '../data/lichess-puzzles.json';
import { ChessBoard } from '../components/ChessBoard';
import { TierBadge } from '../components/TierBadge';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';
import { playChessSound } from '../lib/audio';
import { triggerHaptic } from '../lib/haptics';
import { loadOfflineStats, recordOfflinePuzzleAttempt } from '../lib/offlineArchive';
import { formatMoveForSpeech, speakQueued, waitForSpeechIdle } from '../lib/voice';

type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard';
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
      if (diff === 'hard' && p.rating <= 1650) return false;
      return true;
    });
  }, []);

  useEffect(() => {
    if (mode === 'retry') return;
    const filtered = filterCatalog(theme, difficulty);
    setPuzzles(filtered.length ? filtered : LICHESS_PUZZLES);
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
        setDailyNotice('Live from Lichess');
        setDailyLoading(false);
        return;
      }
      throw new Error('Malformed daily puzzle response');
    } catch {
      const dayNum = Math.floor(Date.now() / 86_400_000);
      const fallback = LICHESS_PUZZLES[dayNum % LICHESS_PUZZLES.length] ?? LICHESS_PUZZLES[0];
      loadPuzzle(fallback);
      setDailyNotice('Offline fallback (featured puzzle)');
      setDailyLoading(false);
    }
  }, [loadPuzzle]);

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
        if (sessionActive) {
          setTimeout(() => nextPuzzle(), 450);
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

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Mode Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wider uppercase text-[var(--text-on-wood)] flex items-center gap-2">
            <Puzzle size={22} className="text-[var(--brass-bright)]" /> {t.puzzles.title}
          </h1>
          <p className="font-body text-sm text-[var(--text-muted-wood)]">{t.puzzles.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'rated', label: t.puzzles.rated, icon: Puzzle },
            { id: 'daily', label: t.puzzles.daily, icon: Flame },
            { id: 'storm', label: t.puzzles.storm, icon: Zap },
            { id: 'streak', label: t.puzzles.streak, icon: Flame },
            { id: 'rush3', label: t.puzzles.rush3, icon: Timer },
            { id: 'survival', label: t.puzzles.survival, icon: Timer },
            { id: 'battle', label: t.puzzles.battle, icon: Swords },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => startMode(m.id as PuzzleMode)}
                className={`px-3 py-1.5 flex items-center gap-1.5 cursor-pointer transition ${
                  mode === m.id ? 'sah-btn-active' : 'sah-btn'
                }`}
              >
                <Icon size={13} /> {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Featured Row: Live Daily Puzzle & Puzzle Rush (3:00) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => startMode('daily')}
          className={`sah-card px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-[var(--card-hover)] ${
            mode === 'daily' ? 'border-[var(--forest)]' : ''
          }`}
        >
          <div className="min-w-0">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-[var(--forest)] flex items-center gap-1.5">
              <Flame size={13} /> {dailyLoading ? 'Loading Daily…' : 'Lichess Puzzle of the Day'}
            </div>
            <div className="font-body text-xs text-[var(--ink-muted)] truncate">
              {dailyNotice || 'Live daily tactical challenge with offline fallback'}
            </div>
          </div>
          <span className="sah-btn px-2.5 py-1 text-[11px] shrink-0">Play Daily</span>
        </button>

        <button
          type="button"
          onClick={() => startMode(mode === 'rush3' ? 'rated' : 'rush3')}
          className={`sah-card px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-[var(--card-hover)] ${
            mode === 'rush3' ? 'border-[var(--forest)]' : ''
          }`}
        >
          <div className="min-w-0">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-[var(--forest)] flex items-center gap-1.5">
              <Timer size={13} /> Puzzle Rush (3:00 Streak)
            </div>
            <div className="font-body text-xs text-[var(--ink-muted)]">
              Ascending ratings • 3 strikes • Best: <strong className="sah-clock text-[var(--ink)]">{rushBest}</strong>
            </div>
          </div>
          <span className="sah-btn-active px-2.5 py-1 text-[11px] shrink-0">
            {mode === 'rush3' ? 'Switch to Rated' : 'Start Rush'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Sticky non-jumping board column */}
        <div className="lg:col-span-7 lg:sticky lg:top-0 max-w-[min(580px,calc(100vh-205px))] mx-auto w-full space-y-2.5">
          <ChessBoard
            fen={chess.fen()}
            orientation={orientation}
            onMove={handleMove}
            interactive={feedback !== 'solved' && feedback !== 'resigned'}
            allowedColor={chess.turn()}
            palette={settings.boardPalette}
            pieceSet={settings.pieceSet}
            moveInput={settings.moveInput}
            showCoordinates={settings.showCoordinates}
            showLegalMoves={settings.showLegalMoves}
            arrows={hintArrow}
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

        <div className="lg:col-span-5 space-y-4">
          <div className="sah-card p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-[var(--ink)]">{currentPuzzle.title || t.puzzles.tacticalPuzzle}</h2>
                <p className="font-body text-sm text-[var(--ink-muted)]">
                  {chess.turn() === 'w' ? t.common.white : t.common.black} {t.play.toMove} • {t.common.rating} <span className="sah-clock font-bold text-[var(--ink)]">{currentPuzzle.rating}</span>
                </p>
              </div>
              <div className="text-right text-xs px-2.5 py-1.5 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]">
                <div className="font-display text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">{user ? t.puzzles.yourPuzzle : 'Local Rating'}</div>
                <div className="sah-clock font-bold text-sm text-[var(--ink)]">{user ? user.ratings.puzzle : offlinePuzzleRating}</div>
              </div>
            </div>

            {feedback === 'solved' && (
              <div className="p-3 rounded-[4px] bg-[var(--forest)] text-[#F5EBD6] border border-[var(--brass-bright)] flex items-center justify-between text-xs">
                <span className="font-display font-bold flex items-center gap-1.5">
                  <CheckCircle2 size={16} /> {t.puzzles.solved} {lastDelta !== null ? `(${lastDelta >= 0 ? '+' : ''}${lastDelta})` : ''}
                </span>
                <button onClick={nextPuzzle} className="sah-btn px-3 py-1">{t.common.next}</button>
              </div>
            )}
            {feedback === 'wrong' && (
              <div className="p-3 rounded-[4px] bg-red-900/15 border border-red-800/40 flex items-center justify-between text-xs">
                <span className="font-display font-bold text-red-900 flex items-center gap-1.5">
                  <XCircle size={16} /> {t.puzzles.notBestMove}
                </span>
                <button onClick={() => setFeedback('idle')} className="sah-btn px-3 py-1">{t.common.retry}</button>
              </div>
            )}

            {feedback === 'resigned' && (
              <div className="p-3 rounded-[4px] bg-red-900/15 border border-red-800/40 flex items-center justify-between text-xs">
                <span className="font-display font-bold text-red-900 flex items-center gap-1.5">
                  <Flag size={15} /> {t.common.resign} {lastDelta !== null ? `(${lastDelta >= 0 ? '+' : ''}${lastDelta})` : ''}
                </span>
                <button onClick={nextPuzzle} className="sah-btn-active px-3 py-1">{t.common.next}</button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {currentPuzzle.themes.map((th) => (
                <span key={th} className="px-2 py-0.5 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] text-[11px] font-body text-[var(--ink)]">
                  #{th}
                </span>
              ))}
            </div>

            {showSolution && (
              <div className="p-2.5 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] text-xs font-mono-num text-[var(--ink)]">
                <span className="font-display font-bold uppercase text-[var(--forest)] mr-1.5">Solution:</span>
                {currentPuzzle.moves.slice(stepIdx).join(' ')}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button onClick={() => setShowHint(true)} className="sah-btn py-2 flex items-center justify-center gap-1.5">
                <Lightbulb size={14} className="text-[var(--forest)]" /> {t.common.hint}
              </button>
              <button
                onClick={() => {
                  setShowHint(true);
                  setShowSolution((v) => !v);
                }}
                className="sah-btn py-2 flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 size={14} className="text-[var(--forest)]" /> {showSolution ? 'Hide Solution' : 'Show Solution'}
              </button>
              <button onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))} className="sah-btn py-2 flex items-center justify-center gap-1.5">
                <RotateCw size={14} /> {t.common.flip}
              </button>
              <button onClick={nextPuzzle} className="sah-btn-active py-2">
                {t.puzzles.nextPuzzle}
              </button>
              <button
                onClick={() => openInAnalyze({ initialFen: currentPuzzle.fen, moves: [] })}
                className="sah-btn py-2 col-span-2"
              >
                {t.puzzles.analyze}
              </button>
              {feedback !== 'solved' && feedback !== 'resigned' && (
                <button
                  onClick={resignPuzzle}
                  className="sah-btn py-2 col-span-2 text-[var(--danger)] flex items-center justify-center gap-1.5"
                >
                  <Flag size={14} /> {t.common.resign}
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">Difficulty</div>
                <button
                  type="button"
                  onClick={() => startMode(mode === 'retry' ? 'rated' : 'retry')}
                  disabled={missedQueue.length === 0 && mode !== 'retry'}
                  className={`px-2 py-0.5 text-[10px] ${mode === 'retry' ? 'sah-btn-active' : 'sah-btn'}`}
                >
                  Retry Missed ({missedQueue.length})
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: 'all' as const, label: 'All' },
                  { id: 'easy' as const, label: 'Easy <1100' },
                  { id: 'medium' as const, label: 'Med 1100–1650' },
                  { id: 'hard' as const, label: 'Hard >1650' },
                ]).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      if (mode === 'retry') setMode('rated');
                      setDifficulty(d.id);
                    }}
                    className={`px-2.5 py-1 text-[11px] cursor-pointer ${
                      difficulty === d.id && mode !== 'retry' ? 'sah-btn-active' : 'sah-btn'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">{t.puzzles.filterByTheme}</div>
              <div className="flex flex-wrap gap-1.5">
                {allThemes.slice(0, 12).map((th) => (
                  <button
                    key={th}
                    onClick={() => setTheme(th)}
                    className={`px-2.5 py-1 text-[11px] capitalize cursor-pointer ${
                      theme === th ? 'sah-btn-active' : 'sah-btn'
                    }`}
                  >
                    {th === 'all' ? t.common.all : th}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {!rushUnlimited && (
            <div className="sah-card p-4 flex items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-display font-bold flex items-center gap-2 text-[var(--ink)]">{t.puzzles.rushLimitsTitle} <TierBadge tier="plus" /></div>
                <p className="font-body text-[var(--ink-muted)]">{t.puzzles.rushLimitsDesc}</p>
              </div>
              <button onClick={() => setActiveTab('settings')} className="sah-btn px-3 py-1.5 shrink-0">
                {t.puzzles.switchTier}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
