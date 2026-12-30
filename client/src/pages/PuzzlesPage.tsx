import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Flag, Flame, Lightbulb, Puzzle, RotateCw, Swords, Timer, Zap, CheckCircle2, XCircle } from 'lucide-react';
import { BUNDLED_PUZZLES, hasFeature, type PuzzleItem } from '@sah/shared';
import { ChessBoard } from '../components/ChessBoard';
import { TierBadge } from '../components/TierBadge';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';
import { playChessSound } from '../lib/audio';
import { formatMoveForSpeech, speakQueued, waitForSpeechIdle } from '../lib/voice';

type PuzzleMode = 'rated' | 'daily' | 'rush3' | 'rush5' | 'survival' | 'storm' | 'streak' | 'battle';

export const PuzzlesPage: React.FC = () => {
  const { user, settings, effectiveTier, openInAnalyze, setActiveTab } = useApp();
  const t = getPack(settings.language);
  const [puzzles, setPuzzles] = useState<PuzzleItem[]>(BUNDLED_PUZZLES);
  const [mode, setMode] = useState<PuzzleMode>('rated');
  const [theme, setTheme] = useState('all');
  const [index, setIndex] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [chess, setChess] = useState<Chess>(() => new Chess(BUNDLED_PUZZLES[0].fen));
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong' | 'solved' | 'resigned'>('idle');
  const [showHint, setShowHint] = useState(false);

  // Rush / Storm / Streak / Battle state
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState<number | null>(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [oppBattleScore, setOppBattleScore] = useState(0);
  const [lastDelta, setLastDelta] = useState<number | null>(null);

  useEffect(() => {
    apiFetch<{ puzzles: PuzzleItem[] }>(`/api/puzzles${theme !== 'all' ? `?theme=${encodeURIComponent(theme)}` : ''}`)
      .then((res) => {
        if (res.puzzles?.length) {
          setPuzzles(res.puzzles);
          setIndex(0);
        }
      })
      .catch(() => {
        const filtered =
          theme === 'all' ? BUNDLED_PUZZLES : BUNDLED_PUZZLES.filter((p) => p.themes.includes(theme));
        setPuzzles(filtered.length ? filtered : BUNDLED_PUZZLES);
        setIndex(0);
      });
  }, [theme]);

  const currentPuzzle = puzzles[index % puzzles.length] ?? BUNDLED_PUZZLES[0];

  const loadPuzzle = useCallback((pz: PuzzleItem) => {
    const c = new Chess(pz.fen);
    setChess(c);
    setOrientation(c.turn());
    setStepIdx(0);
    setFeedback('idle');
    setShowHint(false);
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
    for (const p of BUNDLED_PUZZLES) for (const th of p.themes) set.add(th);
    return ['all', ...Array.from(set)];
  }, []);

  const startMode = (m: PuzzleMode) => {
    setMode(m);
    setScore(0);
    setStrikes(0);
    setOppBattleScore(0);
    setIndex(Math.floor(Math.random() * puzzles.length));
    if (m === 'rush3' || m === 'storm' || m === 'battle') {
      setTimeLeftSec(180);
      setSessionActive(true);
    } else if (m === 'rush5') {
      setTimeLeftSec(300);
      setSessionActive(true);
    } else if (m === 'survival' || m === 'streak') {
      setTimeLeftSec(null);
      setSessionActive(true);
    } else {
      setTimeLeftSec(null);
      setSessionActive(false);
    }
    if (m === 'daily') {
      apiFetch<{ puzzle: PuzzleItem }>('/api/puzzles/daily')
        .then((r) => loadPuzzle(r.puzzle))
        .catch(() => loadPuzzle(BUNDLED_PUZZLES[0]));
    }
  };

  const nextPuzzle = () => {
    setIndex((i) => (i + 1) % puzzles.length);
  };

  const resignPuzzle = () => {
    if (feedback === 'solved' || feedback === 'resigned') return;
    playChessSound('end', settings.soundEnabled);
    setFeedback('resigned');
    setShowHint(true);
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
      if (settings.spokenMovesEnabled) {
        const spoken = formatMoveForSpeech(legal, settings.language, c.turn(), c.inCheck(), c.isCheckmate(), c.isDraw(), false);
        void speakQueued(spoken, settings.language, true, settings.speechRate);
      }
      const nextStep = stepIdx + 1;
      if (nextStep >= currentPuzzle.moves.length || c.isCheckmate()) {
        setFeedback('solved');
        setScore((s) => s + 1);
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
              {user && (
                <div className="text-right text-xs px-2.5 py-1.5 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]">
                  <div className="font-display text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">{t.puzzles.yourPuzzle}</div>
                  <div className="sah-clock font-bold text-sm text-[var(--ink)]">{user.ratings.puzzle}</div>
                </div>
              )}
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

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button onClick={() => setShowHint(true)} className="sah-btn py-2 flex items-center justify-center gap-1.5">
                <Lightbulb size={14} className="text-[var(--forest)]" /> {t.common.hint}
              </button>
              <button onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))} className="sah-btn py-2 flex items-center justify-center gap-1.5">
                <RotateCw size={14} /> {t.common.flip}
              </button>
              <button onClick={nextPuzzle} className="sah-btn-active py-2">
                {t.puzzles.nextPuzzle}
              </button>
              <button
                onClick={() => openInAnalyze({ initialFen: currentPuzzle.fen, moves: [] })}
                className="sah-btn py-2"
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
