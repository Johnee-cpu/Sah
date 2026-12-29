import React, { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Film,
  Microscope,
  Play,
  RotateCcw,
  RotateCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  STANDARD_FEN,
  cpToWinProb,
  hasFeature,
  type AnalyzedMove,
  type GameRecord,
  type GameReviewReport,
  type MoveClassification,
} from '@sah/shared';
import { ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { TierBadge } from '../components/TierBadge';
import { analyzePositionLocal, runGameReview, type EngineEval } from '../lib/engine';
import { stockfishClient, type EngineStatus } from '../lib/stockfishWorker';
import { exportTextFile, recordGameReplayWebm, renderGameSnapshotPng } from '../lib/pgnGif';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/store';

const BADGE_COLORS: Record<MoveClassification, { label: string; color: string }> = {
  brilliant: { label: '!!', color: '#22d3ee' },
  great:     { label: '!',  color: '#38bdf8' },
  best:      { label: '★',  color: '#10b981' },
  excellent: { label: '✓',  color: '#34d399' },
  good:      { label: '○',  color: '#94a3b8' },
  book:      { label: '📖', color: '#d97706' },
  inaccuracy:{ label: '?!', color: '#f59e0b' },
  mistake:   { label: '?',  color: '#f97316' },
  miss:      { label: '✕',  color: '#fb7185' },
  blunder:   { label: '??', color: '#ef4444' },
};

export const AnalyzePage: React.FC = () => {
  const { settings, effectiveTier, pendingAnalysis, clearPendingAnalysis, setActiveTab } = useApp();

  const [initialFen, setInitialFen] = useState(STANDARD_FEN);
  const [moves, setMoves] = useState<string[]>([]);
  const [ply, setPly] = useState(0);
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [pgnInput, setPgnInput] = useState('');
  const [fenInput, setFenInput] = useState(STANDARD_FEN);
  const [showImport, setShowImport] = useState(false);
  const [recentGames, setRecentGames] = useState<GameRecord[]>([]);

  // Live Stockfish 19 engine eval & Review report
  const [engineOn, setEngineOn] = useState(true);
  const [targetDepth, setTargetDepth] = useState<number>(14);
  const [sfStatus, setSfStatus] = useState<EngineStatus>(stockfishClient.getStatus());
  const [liveEval, setLiveEval] = useState<EngineEval | null>(null);
  const [searching, setSearching] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewPct, setReviewPct] = useState(0);
  const [report, setReport] = useState<(GameReviewReport & { engineSource?: 'stockfish-wasm' | 'local-ab' }) | null>(null);
  const [retryMode, setRetryMode] = useState(false);
  const [retryMsg, setRetryMsg] = useState('');
  const [exportMsg, setExportMsg] = useState('');

  useEffect(() => stockfishClient.onStatusChange(setSfStatus), []);

  // Load pending game passed from Play / Puzzles / Learn / Watch
  useEffect(() => {
    if (!pendingAnalysis) return;
    setInitialFen(pendingAnalysis.initialFen || STANDARD_FEN);
    setMoves(pendingAnalysis.moves || []);
    setPly((pendingAnalysis.moves || []).length);
    setReport(null);
    clearPendingAnalysis();
  }, [pendingAnalysis, clearPendingAnalysis]);

  useEffect(() => {
    apiFetch<{ games: GameRecord[] }>('/api/games?limit=10')
      .then((d) => setRecentGames(d.games))
      .catch(() => {});
  }, []);

  const { currentChess, lastMove } = useMemo(() => {
    const c = new Chess(initialFen);
    let lm: { from: string; to: string } | null = null;
    for (let i = 0; i < Math.min(ply, moves.length); i++) {
      try {
        const m = c.move(moves[i]);
        if (m) lm = { from: m.from, to: m.to };
      } catch {
        break;
      }
    }
    return { currentChess: c, lastMove: lm };
  }, [initialFen, moves, ply]);

  const currentFen = currentChess.fen();

  // Streaming Stockfish 19 search whenever position/depth/toggle changes
  useEffect(() => {
    if (!engineOn || reviewing) {
      stockfishClient.stop();
      setSearching(false);
      if (!engineOn) setLiveEval(null);
      return;
    }

    let cancelled = false;
    // Instant local estimate so eval bar reacts with zero latency
    setLiveEval(analyzePositionLocal(currentFen, 2));
    setSearching(true);

    stockfishClient
      .search({
        fen: currentFen,
        depth: targetDepth,
        multiPv: 3,
        skillLevel: 20,
        onUpdate: (lines, depth) => {
          if (cancelled || lines.length === 0) return;
          const top = lines[0];
          setLiveEval({
            bestMoveUci: top.pvUci[0] || '',
            bestMoveSan: top.pvSan[0] || '',
            evalCp: top.evalCp,
            mate: top.mate,
            depth,
            pv: top.pvSan,
            lines,
            source: 'stockfish-wasm',
          });
        },
      })
      .then((res) => {
        if (cancelled) return;
        setSearching(false);
        if (res && res.bestMoveUci) {
          setLiveEval({
            bestMoveUci: res.bestMoveUci,
            bestMoveSan: res.bestMoveSan,
            evalCp: res.evalCp,
            mate: res.mate,
            depth: res.depth,
            pv: res.lines[0]?.pvSan ?? (res.bestMoveSan ? [res.bestMoveSan] : []),
            lines: res.lines,
            source: 'stockfish-wasm',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [engineOn, currentFen, targetDepth, reviewing]);

  const activeAnalyzed: AnalyzedMove | null =
    report && ply > 0 ? report.moves[ply - 1] ?? null : null;

  const canSeeCoach = hasFeature(effectiveTier, 'coachExplanations');

  const triggerGameReview = async () => {
    if (moves.length === 0) return;
    stockfishClient.stop();
    setReviewing(true);
    setReviewPct(0);
    setRetryMode(false);
    try {
      const res = await runGameReview(initialFen, moves, {
        depth: Math.min(12, Math.max(8, targetDepth - 4)),
        onProgress: setReviewPct,
      });
      setReport(res);
    } finally {
      setReviewing(false);
    }
  };

  const handleLoadPgn = () => {
    try {
      const c = new Chess();
      c.loadPgn(pgnInput);
      const hist = c.history();
      setInitialFen(STANDARD_FEN);
      setMoves(hist);
      setPly(hist.length);
      setReport(null);
      setShowImport(false);
    } catch {
      setExportMsg('Could not parse PGN — check formatting.');
    }
  };

  const handleLoadFen = () => {
    try {
      new Chess(fenInput);
      setInitialFen(fenInput);
      setMoves([]);
      setPly(0);
      setReport(null);
      setShowImport(false);
    } catch {
      setExportMsg('Invalid FEN string.');
    }
  };

  const handleBoardMove = (mv: { from: Square; to: Square; promotion?: string }) => {
    if (retryMode && activeAnalyzed?.bestMoveUci) {
      const played = `${mv.from}${mv.to}${mv.promotion || ''}`;
      if (played.slice(0, 4) === activeAnalyzed.bestMoveUci.slice(0, 4)) {
        setRetryMsg(`Spot on! ${activeAnalyzed.bestMoveSan} is the best move.`);
      } else {
        setRetryMsg(`Try again! Look for a stronger move than ${played}.`);
      }
      return false;
    }

    const base = new Chess(currentChess.fen());
    const moved = base.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
    if (!moved) return false;
    const truncated = moves.slice(0, ply);
    setMoves([...truncated, moved.san]);
    setPly(truncated.length + 1);
    setReport(null);
    return true;
  };

  const jumpToNextMistake = () => {
    if (!report) return;
    const idx = report.moves.findIndex(
      (m, i) => i >= ply && (m.classification === 'mistake' || m.classification === 'blunder' || m.classification === 'inaccuracy')
    );
    const target = idx >= 0 ? idx : report.moves.findIndex((m) => m.classification === 'mistake' || m.classification === 'blunder');
    if (target >= 0) {
      setPly(target + 1);
      setRetryMode(true);
      setRetryMsg(`Find the better move on ply ${target + 1} (instead of ${report.moves[target].san}).`);
    }
  };

  const exportPgn = () => {
    const c = new Chess(initialFen);
    for (const m of moves) c.move(m);
    exportTextFile('sah-game.pgn', c.pgn() || moves.join(' '));
  };

  const exportSnapshot = () => {
    const url = renderGameSnapshotPng(initialFen, moves.slice(0, ply), 'Sah Analysis');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sah-board.png';
    a.click();
  };

  const exportVideoReplay = async () => {
    if (moves.length === 0) return;
    setExportMsg('Recording replay clip…');
    const blob = await recordGameReplayWebm(initialFen, moves, 'Sah Replay');
    if (!blob) {
      setExportMsg('Replay recording unavailable in this browser.');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sah-replay.webm';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setExportMsg('Replay downloaded!');
  };

  const arrowList =
    engineOn && liveEval?.bestMoveUci && !retryMode
      ? [{ from: liveEval.bestMoveUci.slice(0, 2), to: liveEval.bestMoveUci.slice(2, 4), color: '#10b981' }]
      : [];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Microscope size={24} className="text-[var(--accent)]" /> Analyze &amp; Game Review
          </h1>
          <p className="text-xs text-[var(--fg-muted)] flex flex-wrap items-center gap-2 mt-0.5">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold ${
              sfStatus === 'ready'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : sfStatus === 'loading'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                  : 'border-[var(--border)] bg-[var(--bg-elev)] text-[var(--fg-muted)]'
            }`}>
              <Cpu size={11} />
              {sfStatus === 'ready'
                ? `Stockfish 19 WASM${liveEval?.source === 'stockfish-wasm' ? ` • d${liveEval.depth}` : ''}${searching ? '…' : ''}`
                : sfStatus === 'loading'
                  ? 'Loading Stockfish 19…'
                  : 'Local Engine Fallback'}
            </span>
            <span>Unlimited offline analysis + Game Review, phase splits &amp; Coach notes.</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={targetDepth}
            onChange={(e) => setTargetDepth(Number(e.target.value))}
            className="sah-input px-2.5 py-1.5"
            title="Target Stockfish depth"
          >
            <option value={10}>Depth 10 (Fast)</option>
            <option value={14}>Depth 14 (Strong)</option>
            <option value={18}>Depth 18 (Deep)</option>
          </select>
          <button
            onClick={() => setEngineOn((v) => !v)}
            className={`sah-btn-ghost px-3 py-1.5 ${engineOn ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`}
          >
            Engine: {engineOn ? 'ON' : 'OFF'}
          </button>
          <button onClick={() => setShowImport((v) => !v)} className="sah-btn-ghost px-3 py-1.5 flex items-center gap-1.5">
            <Upload size={13} /> Import PGN/FEN
          </button>
          <button
            onClick={triggerGameReview}
            disabled={reviewing || moves.length === 0}
            className="sah-btn-primary px-4 py-1.5 flex items-center gap-1.5"
          >
            <Sparkles size={13} /> {reviewing ? `Reviewing ${reviewPct}%` : 'Run Game Review'}
          </button>
        </div>
      </div>

      {showImport && (
        <div className="sah-card p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <div className="font-bold">Load PGN</div>
            <textarea rows={3} value={pgnInput} onChange={(e) => setPgnInput(e.target.value)} placeholder="1. e4 e5 2. Nf3 Nc6 ..." className="sah-input w-full p-2.5 font-mono-num" />
            <button onClick={handleLoadPgn} className="sah-btn-primary px-3 py-1.5">Load PGN</button>
          </div>
          <div className="space-y-2">
            <div className="font-bold">Board Editor / Load FEN</div>
            <input value={fenInput} onChange={(e) => setFenInput(e.target.value)} className="sah-input w-full px-3 py-2 font-mono-num" />
            <div className="flex gap-2">
              <button onClick={handleLoadFen} className="sah-btn-primary px-3 py-1.5">Load FEN</button>
              <button onClick={() => setFenInput(STANDARD_FEN)} className="sah-btn-ghost px-3 py-1.5">Reset Start</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Board + Eval Bar */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-stretch gap-2.5 max-w-[620px] mx-auto w-full">
            <EvalBar evalCp={liveEval?.evalCp ?? 0} orientation={orientation} />
            <div className="flex-1 min-w-0">
              <ChessBoard
                fen={currentChess.fen()}
                orientation={orientation}
                onMove={handleBoardMove}
                lastMove={lastMove}
                arrows={arrowList}
                palette={settings.boardPalette}
                pieceSet={settings.pieceSet}
                showCoordinates={settings.showCoordinates}
                showLegalMoves={settings.showLegalMoves}
              />
            </div>
          </div>

          {/* Playback Controls */}
          <div className="max-w-[620px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <button onClick={() => setPly(0)} className="sah-btn-ghost p-2" title="Start"><RotateCcw size={14} /></button>
              <button onClick={() => setPly((p) => Math.max(0, p - 1))} className="sah-btn-ghost p-2" title="Prev"><ChevronLeft size={16} /></button>
              <span className="font-mono-num px-2 text-[var(--fg-muted)]">{ply} / {moves.length}</span>
              <button onClick={() => setPly((p) => Math.min(moves.length, p + 1))} className="sah-btn-ghost p-2" title="Next"><ChevronRight size={16} /></button>
              <button onClick={() => setPly(moves.length)} className="sah-btn-ghost p-2" title="End"><Play size={14} /></button>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))} className="sah-btn-ghost px-2.5 py-1.5 flex items-center gap-1"><RotateCw size={13} /> Flip</button>
              <button onClick={exportPgn} className="sah-btn-ghost px-2.5 py-1.5 flex items-center gap-1"><Download size={13} /> PGN</button>
              <button onClick={exportSnapshot} className="sah-btn-ghost px-2.5 py-1.5">PNG</button>
              <button onClick={exportVideoReplay} className="sah-btn-ghost px-2.5 py-1.5 flex items-center gap-1"><Film size={13} /> Replay</button>
            </div>
          </div>
          {exportMsg && <p className="text-center text-xs text-[var(--accent)]">{exportMsg}</p>}
        </div>

        {/* Review & Move List Panel */}
        <div className="lg:col-span-5 space-y-3.5">
          {/* Active Coach Explanation */}
          {activeAnalyzed && (
            <div className="sah-card p-4 space-y-2 border-[var(--border)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs text-[#0b0f14]"
                    style={{ backgroundColor: BADGE_COLORS[activeAnalyzed.classification].color }}
                  >
                    {BADGE_COLORS[activeAnalyzed.classification].label}
                  </span>
                  <div>
                    <div className="font-bold text-sm">{activeAnalyzed.san}</div>
                    <div className="text-[11px] capitalize text-[var(--fg-muted)]">{activeAnalyzed.classification}</div>
                  </div>
                </div>
                <span className="font-mono-num text-xs text-[var(--fg-muted)]">
                  Eval {(activeAnalyzed.evalAfterCp / 100).toFixed(2)}
                </span>
              </div>

              {canSeeCoach ? (
                <p className="text-xs text-[var(--fg)] leading-relaxed bg-[var(--bg-elev)] p-2.5 rounded-xl border border-[var(--border-subtle)]">
                  {activeAnalyzed.explanation}
                </p>
              ) : (
                <div className="p-2.5 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <span className="text-[var(--fg-muted)] flex items-center gap-1.5"><TierBadge tier="pro" locked /> Coach explanations</span>
                  <button onClick={() => setActiveTab('settings')} className="text-[var(--accent)] font-semibold cursor-pointer">Try Pro Demo</button>
                </div>
              )}

              {retryMode && retryMsg && (
                <div className="text-xs font-medium text-[var(--gold)]">{retryMsg}</div>
              )}
            </div>
          )}

          {/* Live Stockfish MultiPV Top Lines */}
          {engineOn && liveEval?.lines && liveEval.lines.length > 0 && (
            <div className="sah-card p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <span className="flex items-center gap-1.5"><Cpu size={12} className="text-[var(--accent)]" /> Top Engine Lines (d{liveEval.depth})</span>
                <span className="font-mono-num text-[10px]">Stockfish 19</span>
              </div>
              <div className="space-y-1">
                {liveEval.lines.slice(0, 3).map((ln) => {
                  const scoreLabel = ln.mate !== undefined
                    ? `${ln.mate > 0 ? '+' : '-'}M${Math.abs(ln.mate)}`
                    : `${ln.evalCp >= 0 ? '+' : ''}${(ln.evalCp / 100).toFixed(2)}`;
                  return (
                    <button
                      key={ln.multipv}
                      onClick={() => {
                        const san = ln.pvSan[0];
                        if (!san) return;
                        const c = new Chess(currentFen);
                        const m = c.move(san);
                        if (m) {
                          setMoves([...moves.slice(0, ply), m.san]);
                          setPly(ply + 1);
                          setReport(null);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-elev)] hover:bg-[var(--card-hover)] flex items-center gap-2.5 text-xs font-mono-num cursor-pointer text-left"
                    >
                      <span className={`font-bold w-12 shrink-0 ${ln.evalCp >= 0 ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`}>
                        {scoreLabel}
                      </span>
                      <span className="truncate text-[var(--fg)]">{ln.pvSan.slice(0, 6).join(' ')}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Game Review Summary Card */}
          {report && (
            <div className="sah-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
                  Game Review
                  {report.engineSource === 'stockfish-wasm' && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px]">SF19</span>
                  )}
                </h3>
                <button onClick={jumpToNextMistake} className="text-xs text-[var(--accent)] font-semibold cursor-pointer">
                  Retry Mistakes →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)]">
                  <div className="text-[11px] text-[var(--fg-muted)]">White Accuracy</div>
                  <div className="font-mono-num text-2xl font-extrabold text-[var(--accent)]">{report.whiteAccuracy}%</div>
                  <div className="text-[10px] text-[var(--fg-muted)]">Est. Elo {report.whiteEstElo}</div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)]">
                  <div className="text-[11px] text-[var(--fg-muted)]">Black Accuracy</div>
                  <div className="font-mono-num text-2xl font-extrabold text-[var(--gold)]">{report.blackAccuracy}%</div>
                  <div className="text-[10px] text-[var(--fg-muted)]">Est. Elo {report.blackEstElo}</div>
                </div>
              </div>

              {/* Phase Accuracy Split */}
              <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                {(['opening', 'middlegame', 'endgame'] as const).map((ph) => (
                  <div key={ph} className="p-2 rounded-lg bg-[var(--bg)] border border-[var(--border-subtle)]">
                    <div className="capitalize text-[var(--fg-muted)]">{ph}</div>
                    <div className="font-mono-num font-bold mt-0.5">
                      {Math.round(report.phaseAccuracy[ph].w)} / {Math.round(report.phaseAccuracy[ph].b)}
                    </div>
                  </div>
                ))}
              </div>

              {/* SVG Evaluation Graph */}
              <svg viewBox="0 0 240 52" className="w-full h-14 rounded-lg bg-[var(--bg)] border border-[var(--border-subtle)]">
                <line x1="0" y1="26" x2="240" y2="26" stroke="var(--border)" strokeDasharray="3 3" />
                <polyline
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  points={report.moves
                    .map((m, i) => {
                      const x = (i / Math.max(1, report.moves.length - 1)) * 236 + 2;
                      const wp = cpToWinProb(m.evalAfterCp);
                      const y = 50 - (wp / 100) * 48;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
              </svg>
            </div>
          )}

          {/* Move List */}
          <div className="sah-card p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-[var(--fg-muted)]">Moves</span>
              {liveEval && <span className="font-mono-num text-[var(--accent)]">Best: {liveEval.bestMoveSan}</span>}
            </div>
            <div className="max-h-56 overflow-y-auto grid grid-cols-2 gap-1 font-mono-num text-xs">
              {moves.length === 0 ? (
                <div className="col-span-2 py-6 text-center text-[var(--fg-muted)] font-sans">
                  Make moves on the board, import a PGN, or pick a recent game below.
                </div>
              ) : (
                moves.map((m, idx) => {
                  const am = report?.moves[idx];
                  const active = ply === idx + 1;
                  return (
                    <button
                      key={`${idx}-${m}`}
                      onClick={() => { setPly(idx + 1); setRetryMode(false); }}
                      className={`px-2 py-1 rounded-lg text-left flex items-center justify-between cursor-pointer ${
                        active ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-bold' : 'bg-[var(--bg-elev)] hover:bg-[var(--card-hover)]'
                      }`}
                    >
                      <span>{idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}{m}</span>
                      {am && (
                        <span
                          className="text-[10px] font-bold"
                          style={{ color: active ? 'inherit' : BADGE_COLORS[am.classification].color }}
                        >
                          {BADGE_COLORS[am.classification].label}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Load Recent Archive Games */}
          {recentGames.length > 0 && (
            <div className="sah-card p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">Recent Games</div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {recentGames.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      setInitialFen(g.initialFen || STANDARD_FEN);
                      setMoves(g.moves || []);
                      setPly((g.moves || []).length);
                      setReport(null);
                    }}
                    className="w-full p-2.5 rounded-xl bg-[var(--bg-elev)] hover:bg-[var(--card-hover)] text-xs flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate font-medium">{g.whiteName} vs {g.blackName}</span>
                    <span className="font-mono-num text-[var(--fg-muted)] ml-2 shrink-0">{g.result} • {g.timeControl}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
