import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Film,
  Microscope,
  Pause,
  Play,
  RotateCw,
  SkipBack,
  SkipForward,
  Sparkles,
  Swords,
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
  type TacticalMotive,
} from '@sah/shared';
import { ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { TierBadge } from '../components/TierBadge';
import { analyzePositionLocal, runGameReview, type EngineEval } from '../lib/engine';
import { stockfishClient, type EngineStatus } from '../lib/stockfishWorker';
import { exportTextFile, recordGameReplayWebm, renderGameSnapshotPng } from '../lib/pgnGif';
import { loadOfflineGames, mergeGameArchives } from '../lib/offlineArchive';
import { useBoardShortcuts } from '../lib/useBoardShortcuts';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';
import { formatMoveForSpeech, speakImmediate } from '../lib/voice';

const MOTIVE_LABELS: Record<TacticalMotive, string> = {
  hanging: 'Hanging Piece',
  'king-safety': 'King Safety',
  'passed-pawn': 'Passed Pawn',
  center: 'Center',
  material: 'Material',
};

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
  const { settings, effectiveTier, pendingAnalysis, clearPendingAnalysis, openInPlay, setActiveTab } = useApp();
  const t = getPack(settings.language);

  const [initialFen, setInitialFen] = useState(STANDARD_FEN);
  const [moves, setMoves] = useState<string[]>([]);
  const [ply, setPly] = useState(0);
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [pgnInput, setPgnInput] = useState('');
  const [fenInput, setFenInput] = useState(STANDARD_FEN);
  const [showImport, setShowImport] = useState(false);
  const [recentGames, setRecentGames] = useState<GameRecord[]>([]);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showHintArrow, setShowHintArrow] = useState(true);

  // Live Stockfish 19 engine eval & Review report
  const [engineOn, setEngineOn] = useState(true);
  const [targetDepth, setTargetDepth] = useState<number>(settings.engineDepth || 14);
  const [sfStatus, setSfStatus] = useState<EngineStatus>(stockfishClient.getStatus());
  const [liveEval, setLiveEval] = useState<EngineEval | null>(null);
  const [searching, setSearching] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewPct, setReviewPct] = useState(0);
  const [report, setReport] = useState<(GameReviewReport & { engineSource?: 'stockfish-wasm' | 'local-ab' }) | null>(null);
  const [retryMode, setRetryMode] = useState(false);
  const [retryMsg, setRetryMsg] = useState('');
  const [exportMsg, setExportMsg] = useState('');
  const prevPlyRef = useRef<number>(0);

  useEffect(() => stockfishClient.onStatusChange(setSfStatus), []);
  useEffect(() => {
    setTargetDepth(settings.engineDepth || 14);
  }, [settings.engineDepth]);

  // Load pending game passed from Play / Puzzles / Learn / Watch / Buffer
  useEffect(() => {
    if (!pendingAnalysis) return;
    setInitialFen(pendingAnalysis.initialFen || STANDARD_FEN);
    setMoves(pendingAnalysis.moves || []);
    setPly((pendingAnalysis.moves || []).length);
    setReport(null);
    setAutoPlay(false);
    clearPendingAnalysis();
  }, [pendingAnalysis, clearPendingAnalysis]);

  // Merge backend archive + offline IndexedDB/localStorage archive
  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ games: GameRecord[] }>('/api/games?limit=15').then((d) => d.games).catch(() => [] as GameRecord[]),
      loadOfflineGames(30),
    ]).then(([remote, local]) => {
      if (active) setRecentGames(mergeGameArchives(remote, local, 30));
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-play replay loop
  useEffect(() => {
    if (!autoPlay) return;
    if (ply >= moves.length) {
      setAutoPlay(false);
      return;
    }
    const id = setTimeout(() => {
      setPly((p) => Math.min(moves.length, p + 1));
    }, 950);
    return () => clearTimeout(id);
  }, [autoPlay, ply, moves.length]);

  useBoardShortcuts({
    onPrev: () => { setAutoPlay(false); setPly((p) => Math.max(0, p - 1)); },
    onNext: () => { setAutoPlay(false); setPly((p) => Math.min(moves.length, p + 1)); },
    onStart: () => { setAutoPlay(false); setPly(0); },
    onEnd: () => { setAutoPlay(false); setPly(moves.length); },
    onFlip: () => setOrientation((o) => (o === 'w' ? 'b' : 'w')),
    onHint: () => setShowHintArrow((v) => !v),
    onTogglePlay: () => {
      if (moves.length === 0) return;
      if (ply >= moves.length) {
        setPly(0);
        setAutoPlay(true);
      } else {
        setAutoPlay((v) => !v);
      }
    },
  });

  const { currentChess, lastMove, lastVerboseMove } = useMemo(() => {
    const c = new Chess(initialFen);
    let lm: { from: string; to: string } | null = null;
    let lvm: ReturnType<Chess['move']> | null = null;
    for (let i = 0; i < Math.min(ply, moves.length); i++) {
      try {
        const m = c.move(moves[i]);
        if (m) {
          lm = { from: m.from, to: m.to };
          lvm = m;
        }
      } catch {
        break;
      }
    }
    return { currentChess: c, lastMove: lm, lastVerboseMove: lvm };
  }, [initialFen, moves, ply]);

  const currentFen = currentChess.fen();

  // Announce stepped moves aloud for blind/vision-impaired users during game review
  useEffect(() => {
    if (prevPlyRef.current === ply) return;
    prevPlyRef.current = ply;
    if (!settings.spokenMovesEnabled) return;
    if (ply === 0) {
      void speakImmediate(t.speech.noMovesYet, settings.language, true, settings.speechRate);
    } else if (lastVerboseMove) {
      const spoken = formatMoveForSpeech(
        lastVerboseMove,
        settings.language,
        currentChess.turn(),
        currentChess.inCheck(),
        currentChess.isCheckmate(),
        currentChess.isDraw(),
        false
      );
      void speakImmediate(spoken, settings.language, true, settings.speechRate);
    }
  }, [ply, lastVerboseMove, currentChess, settings.spokenMovesEnabled, settings.language, settings.speechRate, t.speech.noMovesYet]);

  // Streaming Stockfish 19 search whenever position/depth/toggle changes
  // IMPORTANT: Preserve previous `lines` array while recalculating so the right panel NEVER collapses/jumps!
  useEffect(() => {
    if (!engineOn || reviewing) {
      stockfishClient.stop();
      setSearching(false);
      if (!engineOn) setLiveEval(null);
      return;
    }

    let cancelled = false;
    const instant = analyzePositionLocal(currentFen, 2);
    setLiveEval((prev) => ({
      ...instant,
      lines: prev?.lines,
    }));
    setSearching(true);

    stockfishClient
      .search({
        fen: currentFen,
        depth: settings.engineMovetimeMs > 0 ? undefined : targetDepth,
        movetimeMs: settings.engineMovetimeMs > 0 ? settings.engineMovetimeMs : undefined,
        hashMb: settings.engineHashMb || 32,
        multiPv: settings.engineMultiPv || 3,
        skillLevel: 20,
        onUpdate: (lines, depth) => {
          if (cancelled || lines.length === 0) return;
          const top = lines[0];
          setLiveEval({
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
            wdl: res.wdl,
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
  }, [engineOn, currentFen, targetDepth, reviewing, settings.engineHashMb, settings.engineMovetimeMs, settings.engineMultiPv]);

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
      setExportMsg(t.analyze.pgnError);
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
      setExportMsg(t.analyze.fenError);
    }
  };

  const handleBoardMove = (mv: { from: Square; to: Square; promotion?: string }) => {
    if (retryMode && activeAnalyzed?.bestMoveUci) {
      const played = `${mv.from}${mv.to}${mv.promotion || ''}`;
      if (played.slice(0, 4) === activeAnalyzed.bestMoveUci.slice(0, 4)) {
        setRetryMsg(`✓ ${activeAnalyzed.bestMoveSan}`);
      } else {
        setRetryMsg(`✕ ${played}`);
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
      setRetryMsg(`#${target + 1}: ${report.moves[target].san}`);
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
    setExportMsg(t.analyze.recordingReplay);
    const blob = await recordGameReplayWebm(initialFen, moves, 'Sah Replay');
    if (!blob) {
      setExportMsg(t.analyze.replayUnavailable);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sah-replay.webm';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setExportMsg(t.analyze.replayDownloaded);
  };

  const arrowList =
    engineOn && showHintArrow && liveEval?.bestMoveUci && !retryMode
      ? [{ from: liveEval.bestMoveUci.slice(0, 2), to: liveEval.bestMoveUci.slice(2, 4), color: '#10b981' }]
      : [];

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-wider uppercase text-[var(--text-on-wood)] flex items-center gap-2">
            <Microscope size={24} className="text-[var(--wood-accent)] shrink-0" /> {t.analyze.title}
          </h1>
          <div className="font-body text-sm text-[var(--text-muted-wood)] flex items-center gap-2 mt-0.5 min-h-[24px] overflow-hidden">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border font-display text-[10px] font-bold tracking-wider uppercase whitespace-nowrap shrink-0 sah-clock ${
              sfStatus === 'ready'
                ? 'border-[var(--brass-bright)] bg-[var(--forest)] text-[var(--accent-fg)]'
                : sfStatus === 'loading'
                  ? 'border-[var(--brass)] bg-[var(--parchment-alt)] text-[var(--ink)]'
                  : 'border-[var(--brass)] bg-[var(--parchment)] text-[var(--ink)]'
            }`}>
              <Cpu size={11} />
              {sfStatus === 'ready'
                ? `Stockfish 19 • d${String(liveEval?.depth ?? 0).padStart(2, '0')}${searching ? '…' : ' '}`
                : sfStatus === 'loading'
                  ? t.analyze.loadingSf
                  : t.analyze.localFallback}
            </span>
            <span className="truncate">{t.analyze.subtitle}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
          <select
            value={targetDepth}
            onChange={(e) => setTargetDepth(Number(e.target.value))}
            className="sah-input px-2.5 py-1.5"
            aria-label={t.analyze.engine}
          >
            <option value={10}>{t.analyze.depthFast}</option>
            <option value={14}>{t.analyze.depthStrong}</option>
            <option value={18}>{t.analyze.depthDeep}</option>
          </select>
          <button
            onClick={() => setEngineOn((v) => !v)}
            className={`px-3 py-1.5 ${engineOn ? 'sah-btn-active' : 'sah-btn'}`}
          >
            {t.analyze.engine}: {engineOn ? t.common.on : t.common.off}
          </button>
          <button onClick={() => setShowImport((v) => !v)} className="sah-btn px-3 py-1.5 flex items-center gap-1.5">
            <Upload size={13} /> {t.analyze.importPgnFen}
          </button>
          <button
            onClick={triggerGameReview}
            disabled={reviewing || moves.length === 0}
            className="sah-btn-active px-4 py-1.5 flex items-center gap-1.5"
          >
            <Sparkles size={13} /> {reviewing ? `${t.analyze.reviewing} ${reviewPct}%` : t.analyze.runGameReview}
          </button>
        </div>
      </div>

      {showImport && (
        <div className="sah-card p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <div className="font-bold">{t.analyze.loadPgn}</div>
            <textarea rows={3} value={pgnInput} onChange={(e) => setPgnInput(e.target.value)} placeholder="1. e4 e5 2. Nf3 Nc6 ..." className="sah-input w-full p-2.5 font-mono-num" />
            <button onClick={handleLoadPgn} className="sah-btn-primary px-3 py-1.5">{t.analyze.loadPgn}</button>
          </div>
          <div className="space-y-2">
            <div className="font-bold">{t.analyze.boardEditor}</div>
            <input value={fenInput} onChange={(e) => setFenInput(e.target.value)} className="sah-input w-full px-3 py-2 font-mono-num" />
            <div className="flex gap-2">
              <button onClick={handleLoadFen} className="sah-btn-primary px-3 py-1.5">{t.analyze.loadFen}</button>
              <button onClick={() => setFenInput(STANDARD_FEN)} className="sah-btn-ghost px-3 py-1.5">{t.analyze.resetStart}</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Sticky, Fixed-Size Board + Eval Bar Column (never jumps when stepping moves!) */}
        <div className="lg:col-span-7 lg:sticky lg:top-0 space-y-3">
          <div className="flex items-stretch gap-2.5 max-w-[min(760px,calc(100vh-165px))] mx-auto w-full">
            <EvalBar evalCp={liveEval?.evalCp ?? 0} orientation={orientation} wdl={liveEval?.wdl} />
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

          {/* Playback Controls + Auto-Play Replay */}
          <div className="max-w-[min(760px,calc(100vh-165px))] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => { setAutoPlay(false); setPly(0); }} className="sah-btn-ghost p-2" title={t.analyze.startPos} aria-label={t.analyze.startPos}><SkipBack size={14} /></button>
              <button type="button" onClick={() => { setAutoPlay(false); setPly((p) => Math.max(0, p - 1)); }} className="sah-btn-ghost p-2" title={t.analyze.prevMove} aria-label={t.analyze.prevMove}><ChevronLeft size={16} /></button>
              <button
                type="button"
                onClick={() => {
                  if (moves.length === 0) return;
                  if (ply >= moves.length) {
                    setPly(0);
                    setAutoPlay(true);
                  } else {
                    setAutoPlay((v) => !v);
                  }
                }}
                disabled={moves.length === 0}
                className={`${autoPlay ? 'sah-btn-active' : 'sah-btn'} p-2`}
                title={autoPlay ? 'Pause replay (Space)' : 'Auto-play replay (Space)'}
                aria-label={autoPlay ? 'Pause replay' : 'Auto-play replay'}
              >
                {autoPlay ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <span className="font-mono-num px-1.5 min-w-[46px] text-center text-[var(--fg-muted)]">{ply} / {moves.length}</span>
              <button type="button" onClick={() => { setAutoPlay(false); setPly((p) => Math.min(moves.length, p + 1)); }} className="sah-btn-ghost p-2" title={t.analyze.nextMove} aria-label={t.analyze.nextMove}><ChevronRight size={16} /></button>
              <button type="button" onClick={() => { setAutoPlay(false); setPly(moves.length); }} className="sah-btn-ghost p-2" title={t.analyze.endPos} aria-label={t.analyze.endPos}><SkipForward size={14} /></button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => openInPlay({ initialFen: currentFen, orientation })}
                className="sah-btn px-2.5 py-1.5 flex items-center gap-1"
                title="Play Stockfish/Bot from this position"
              >
                <Swords size={13} /> Play Here
              </button>
              <button type="button" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))} className="sah-btn-ghost px-2.5 py-1.5 flex items-center gap-1" title="Flip (F)"><RotateCw size={13} /> {t.common.flip}</button>
              <button type="button" onClick={exportPgn} className="sah-btn-ghost px-2.5 py-1.5 flex items-center gap-1"><Download size={13} /> PGN</button>
              <button type="button" onClick={exportSnapshot} className="sah-btn-ghost px-2.5 py-1.5">PNG</button>
              <button type="button" onClick={exportVideoReplay} className="sah-btn-ghost px-2.5 py-1.5 flex items-center gap-1"><Film size={13} /> {t.analyze.replay}</button>
            </div>
          </div>
          <div className="min-h-[16px] text-center text-xs text-[var(--accent)]">{exportMsg}</div>
        </div>

        {/* Review & Move List Panel (fixed-height cards prevent any vertical reflow) */}
        <div className="lg:col-span-5 space-y-3.5">
          {/* Active Coach Explanation — stays mounted with consistent min-height whenever report exists */}
          {report && (
            <div className="sah-card p-4 space-y-2 border-[var(--border)] min-h-[118px] flex flex-col justify-center">
              {activeAnalyzed ? (
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs text-[#0b0f14] shrink-0"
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
                    <div className="space-y-1.5">
                      <p className="text-xs text-[var(--fg)] leading-relaxed bg-[var(--bg-elev)] p-2.5 rounded-xl border border-[var(--border-subtle)] min-h-[42px]">
                        {activeAnalyzed.explanation}
                      </p>
                      {activeAnalyzed.motives && activeAnalyzed.motives.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {activeAnalyzed.motives.map((m) => (
                            <span
                              key={m}
                              className="px-1.5 py-0.5 rounded-[3px] font-display text-[9px] uppercase tracking-wider bg-[var(--parchment-alt)] text-[var(--ink)] border border-[var(--brass)]/60"
                            >
                              {MOTIVE_LABELS[m]}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)] flex items-center justify-between text-xs min-h-[42px]">
                      <span className="text-[var(--fg-muted)] flex items-center gap-1.5"><TierBadge tier="pro" locked /> {t.analyze.coachExplanations}</span>
                      <button onClick={() => setActiveTab('settings')} className="text-[var(--accent)] font-semibold cursor-pointer">{t.analyze.tryProDemo}</button>
                    </div>
                  )}

                  {retryMode && retryMsg && (
                    <div className="text-xs font-medium text-[var(--gold)]">{retryMsg}</div>
                  )}
                </>
              ) : (
                <div className="text-xs text-[var(--fg-muted)] text-center py-4">{t.analyze.startPosSummary}</div>
              )}
            </div>
          )}

          {/* Live Stockfish MultiPV Top Lines — always mounted with fixed 3-row height so stepping moves never jumps */}
          {engineOn && (
            <div className="sah-card p-3.5 space-y-1.5 min-h-[146px]">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <span className="flex items-center gap-1.5">
                  <Cpu size={12} className="text-[var(--accent)]" /> {t.analyze.topEngineLines} (d{liveEval?.depth ?? 0})
                </span>
                <span className="font-mono-num text-[10px]">Stockfish 19</span>
              </div>
              <div className="space-y-1">
                {Array.from({ length: Math.max(1, Math.min(5, settings.engineMultiPv || 3)) }).map((_, slotIdx) => {
                  const ln = liveEval?.lines?.[slotIdx];
                  if (!ln) {
                    return (
                      <div
                        key={`placeholder-${slotIdx}`}
                        className="w-full h-[30px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-elev)]/60 flex items-center text-xs text-[var(--fg-muted)] font-mono-num"
                      >
                        {slotIdx === 0 ? t.analyze.calculatingLines : '—'}
                      </div>
                    );
                  }
                  const scoreLabel = ln.mate !== undefined
                    ? `${ln.mate > 0 ? '+' : '-'}M${Math.abs(ln.mate)}`
                    : `${ln.evalCp >= 0 ? '+' : ''}${(ln.evalCp / 100).toFixed(2)}`;
                  return (
                    <button
                      key={ln.multipv}
                      type="button"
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
                      className="w-full h-[30px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-elev)] hover:bg-[var(--card-hover)] flex items-center gap-2.5 text-xs font-mono-num cursor-pointer text-left"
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
                  {t.analyze.gameReview}
                  {report.engineSource === 'stockfish-wasm' && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px]">SF19</span>
                  )}
                </h3>
                <button onClick={jumpToNextMistake} className="text-xs text-[var(--accent)] font-semibold cursor-pointer">
                  {t.analyze.retryMistakes}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)]">
                  <div className="text-[11px] text-[var(--fg-muted)]">{t.analyze.whiteAccuracy}</div>
                  <div className="font-mono-num text-2xl font-extrabold text-[var(--accent)]">{report.whiteAccuracy}%</div>
                  <div className="text-[10px] text-[var(--fg-muted)]">{t.analyze.estElo} {report.whiteEstElo}</div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)]">
                  <div className="text-[11px] text-[var(--fg-muted)]">{t.analyze.blackAccuracy}</div>
                  <div className="font-mono-num text-2xl font-extrabold text-[var(--gold)]">{report.blackAccuracy}%</div>
                  <div className="text-[10px] text-[var(--fg-muted)]">{t.analyze.estElo} {report.blackEstElo}</div>
                </div>
              </div>

              {/* Phase Accuracy Split */}
              <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                {([
                  { key: 'opening' as const, label: t.analyze.opening },
                  { key: 'middlegame' as const, label: t.analyze.middlegame },
                  { key: 'endgame' as const, label: t.analyze.endgame },
                ]).map((ph) => (
                  <div key={ph.key} className="p-2 rounded-lg bg-[var(--bg)] border border-[var(--border-subtle)]">
                    <div className="text-[var(--fg-muted)]">{ph.label}</div>
                    <div className="font-mono-num font-bold mt-0.5">
                      {Math.round(report.phaseAccuracy[ph.key].w)} / {Math.round(report.phaseAccuracy[ph.key].b)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Interactive SVG Evaluation Graph (click any point to jump to that ply) */}
              <svg
                viewBox="0 0 240 60"
                className="w-full h-16 rounded-lg bg-[var(--bg)] border border-[var(--border-subtle)] cursor-pointer select-none"
                role="img"
                aria-label="Interactive evaluation chart"
                onClick={(e) => {
                  if (!report.moves.length) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  const targetIdx = Math.round(ratio * (report.moves.length - 1));
                  setAutoPlay(false);
                  setPly(targetIdx + 1);
                  setRetryMode(false);
                }}
              >
                <line x1="0" y1="30" x2="240" y2="30" stroke="var(--border)" strokeDasharray="3 3" />
                <polyline
                  fill="none"
                  stroke="var(--forest)"
                  strokeWidth="2"
                  points={report.moves
                    .map((m, i) => {
                      const x = (i / Math.max(1, report.moves.length - 1)) * 232 + 4;
                      const wp = cpToWinProb(m.evalAfterCp);
                      const y = 56 - (wp / 100) * 52;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
                {ply > 0 && report.moves[ply - 1] && (() => {
                  const activeX = ((ply - 1) / Math.max(1, report.moves.length - 1)) * 232 + 4;
                  return (
                    <line x1={activeX} y1="2" x2={activeX} y2="58" stroke="var(--brass-bright)" strokeWidth="1.5" strokeDasharray="2 2" />
                  );
                })()}
                {report.moves.map((m, i) => {
                  const x = (i / Math.max(1, report.moves.length - 1)) * 232 + 4;
                  const wp = cpToWinProb(m.evalAfterCp);
                  const y = 56 - (wp / 100) * 52;
                  const isNotable =
                    m.classification === 'blunder' ||
                    m.classification === 'mistake' ||
                    m.classification === 'brilliant' ||
                    m.classification === 'great';
                  const isActive = ply === i + 1;
                  if (!isNotable && !isActive) return null;
                  return (
                    <circle
                      key={`dot-${i}`}
                      cx={x}
                      cy={y}
                      r={isActive ? 4 : 3}
                      fill={BADGE_COLORS[m.classification].color}
                      stroke="#1e1915"
                      strokeWidth={isActive ? 1.2 : 0.7}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setAutoPlay(false);
                        setPly(i + 1);
                        setRetryMode(false);
                      }}
                    >
                      <title>{`#${i + 1} ${m.san} (${m.classification})`}</title>
                    </circle>
                  );
                })}
              </svg>
            </div>
          )}

          {/* Move List */}
          <div className="sah-card p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-[var(--fg-muted)]">{t.common.moves}</span>
              <span className="font-mono-num text-[var(--accent)] min-h-[16px]">
                {liveEval?.bestMoveSan ? `${t.common.best}: ${liveEval.bestMoveSan}` : ''}
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto grid grid-cols-2 gap-1 font-mono-num text-xs">
              {moves.length === 0 ? (
                <div className="col-span-2 py-6 text-center text-[var(--fg-muted)] font-sans">
                  {t.analyze.movesEmpty}
                </div>
              ) : (
                moves.map((m, idx) => {
                  const am = report?.moves[idx];
                  const active = ply === idx + 1;
                  return (
                    <button
                      key={`${idx}-${m}`}
                      type="button"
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
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">{t.analyze.recentGames}</div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {recentGames.map((g) => (
                  <button
                    key={g.id}
                    type="button"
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
