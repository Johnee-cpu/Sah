import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  Bot,
  Clock,
  Copy,
  Flag,
  Handshake,
  Link2,
  Play,
  RotateCw,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  BOT_PERSONALITIES,
  ODDS_OPTIONS,
  PRESET_TIME_CONTROLS,
  STOCKFISH_LEVELS,
  VARIANTS,
  detectOpening,
  getInitialFenForVariant,
  hasFeature,
  type BotPersonality,
  type GameRecord,
  type LiveChatMessage,
  type OddsHandicap,
  type TimeControl,
  type TournamentItem,
  type VariantId,
} from '@sah/shared';
import { ChessBoard } from '../components/ChessBoard';
import { ClockWidget, formatClock } from '../components/ClockWidget';
import { TierBadge } from '../components/TierBadge';
import { useApp } from '../lib/store';
import { getSocket } from '../lib/socket';
import { apiFetch } from '../lib/api';
import { playChessSound } from '../lib/audio';
import { pickBotMoveAsync } from '../lib/engine';

type PlayMode = 'hub' | 'bot' | 'otb' | 'online' | 'clock' | 'tournaments';

export const PlayPage: React.FC = () => {
  const { user, settings, effectiveTier, openInAnalyze, setActiveTab } = useApp();

  const [mode, setMode] = useState<PlayMode>('hub');
  const [selectedTc, setSelectedTc] = useState<TimeControl>(PRESET_TIME_CONTROLS[4]); // 3+2
  const [selectedVariant, setSelectedVariant] = useState<VariantId>('standard');
  const [oddsHandicap, setOddsHandicap] = useState<OddsHandicap>('knight_b1');
  const [botPanelOpen, setBotPanelOpen] = useState(false);
  const [selectedBot, setSelectedBot] = useState<BotPersonality>(BOT_PERSONALITIES[2]); // Maia 1100
  const [customLevel, setCustomLevel] = useState<number>(4);
  const [useCustomLevel, setUseCustomLevel] = useState(false);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [rotateTop, setRotateTop] = useState(false);

  // Active local game state (bot / Pass & Play)
  const [chess, setChess] = useState<Chess>(() => new Chess());
  const [initialFen, setInitialFen] = useState<string>(() => new Chess().fen());
  const [moves, setMoves] = useState<string[]>([]);
  const [moveTimes, setMoveTimes] = useState<number[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [statusText, setStatusText] = useState('');
  const [botQuip, setBotQuip] = useState('');
  const [gameOver, setGameOver] = useState<{ result: '1-0' | '0-1' | '1/2-1/2'; reason: string } | null>(null);
  const [premoves, setPremoves] = useState<Array<{ from: Square; to: Square; promotion?: string }>>([]);
  const [whiteMs, setWhiteMs] = useState(180_000);
  const [blackMs, setBlackMs] = useState(180_000);
  const lastMoveTs = useRef<number>(Date.now());

  // Online matchmaking & room state
  const [queueing, setQueueing] = useState(false);
  const [challengeCode, setChallengeCode] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [onlineGame, setOnlineGame] = useState<GameRecord | null>(null);
  const [onlineColor, setOnlineColor] = useState<'w' | 'b' | null>(null);
  const [drawOfferBy, setDrawOfferBy] = useState<'w' | 'b' | null>(null);
  const [chatMessages, setChatMessages] = useState<LiveChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [onlineError, setOnlineError] = useState('');

  // Standalone OTB Digital Chess Clock
  const [clockBaseMin, setClockBaseMin] = useState(5);
  const [clockIncSec, setClockIncSec] = useState(3);
  const [clockDelaySec, setClockDelaySec] = useState(0);
  const [clockWhiteMs, setClockWhiteMs] = useState(300_000);
  const [clockBlackMs, setClockBlackMs] = useState(300_000);
  const [clockActive, setClockActive] = useState<'w' | 'b' | null>(null);
  const [clockMovesW, setClockMovesW] = useState(0);
  const [clockMovesB, setClockMovesB] = useState(0);

  // Tournaments
  const [tournaments, setTournaments] = useState<TournamentItem[]>([]);

  const opening = useMemo(() => detectOpening(moves), [moves]);

  // Socket event wiring
  useEffect(() => {
    const socket = getSocket();

    const onWaiting = () => {
      setQueueing(true);
      setOnlineError('');
    };
    const onMatched = (payload: { game: GameRecord; fen: string; myColor: 'w' | 'b' }) => {
      setQueueing(false);
      setChallengeCode(null);
      setOnlineGame(payload.game);
      setOnlineColor(payload.myColor);
      setOrientation(payload.myColor);
      const c = new Chess(payload.fen);
      setChess(c);
      setInitialFen(payload.game.initialFen);
      setMoves(payload.game.moves || []);
      setWhiteMs(payload.game.whiteClockMs);
      setBlackMs(payload.game.blackClockMs);
      setGameOver(null);
      setChatMessages([]);
      setMode('online');
      playChessSound('notify', settings.soundEnabled);
    };
    const onState = (payload: {
      game: GameRecord;
      fen: string;
      drawOfferBy?: 'w' | 'b' | null;
      lastMove?: { from: string; to: string; san: string };
    }) => {
      setOnlineGame(payload.game);
      setChess(new Chess(payload.fen));
      setMoves(payload.game.moves || []);
      setWhiteMs(payload.game.whiteClockMs);
      setBlackMs(payload.game.blackClockMs);
      setDrawOfferBy(payload.drawOfferBy ?? null);
      if (payload.lastMove) {
        setLastMove({ from: payload.lastMove.from, to: payload.lastMove.to });
        playChessSound(payload.lastMove.san.includes('x') ? 'capture' : 'move', settings.soundEnabled);
      }
      if (payload.game.status === 'finished') {
        setGameOver({
          result: payload.game.result as '1-0' | '0-1' | '1/2-1/2',
          reason: payload.game.termination || 'Game over',
        });
        playChessSound('end', settings.soundEnabled);
      }
    };
    const onChat = (msg: LiveChatMessage) => setChatMessages((prev) => [...prev.slice(-80), msg]);
    const onChCreated = (data: { code: string }) => setChallengeCode(data.code);
    const onChErr = (data: { error: string }) => setOnlineError(data.error);

    socket.on('queue:waiting', onWaiting);
    socket.on('queue:matched', onMatched);
    socket.on('game:state', onState);
    socket.on('game:chat', onChat);
    socket.on('challenge:created', onChCreated);
    socket.on('challenge:error', onChErr);
    socket.on('game:error', onChErr);

    // Check URL ?challenge=CODE
    const params = new URLSearchParams(window.location.search);
    const code = params.get('challenge');
    if (code) {
      setJoinCodeInput(code);
      socket.emit('challenge:accept', { code });
    }

    return () => {
      socket.off('queue:waiting', onWaiting);
      socket.off('queue:matched', onMatched);
      socket.off('game:state', onState);
      socket.off('game:chat', onChat);
      socket.off('challenge:created', onChCreated);
      socket.off('challenge:error', onChErr);
      socket.off('game:error', onChErr);
    };
  }, [settings.soundEnabled]);

  // Smooth clock ticker for active local or online games
  useEffect(() => {
    if ((mode !== 'bot' && mode !== 'otb' && mode !== 'online') || gameOver || moves.length < 2) return;
    if (selectedTc.timeClass === 'daily' && mode === 'online') return;
    const id = setInterval(() => {
      const turn = chess.turn();
      if (turn === 'w') setWhiteMs((ms) => Math.max(0, ms - 100));
      else setBlackMs((ms) => Math.max(0, ms - 100));
    }, 100);
    return () => clearInterval(id);
  }, [mode, gameOver, moves.length, chess, selectedTc.timeClass]);

  // Standalone OTB clock ticker
  useEffect(() => {
    if (mode !== 'clock' || !clockActive) return;
    const id = setInterval(() => {
      if (clockActive === 'w') setClockWhiteMs((v) => Math.max(0, v - 100));
      else setClockBlackMs((v) => Math.max(0, v - 100));
    }, 100);
    return () => clearInterval(id);
  }, [mode, clockActive]);

  const loadTournaments = useCallback(async () => {
    try {
      const data = await apiFetch<{ tournaments: TournamentItem[] }>('/api/social/tournaments');
      setTournaments(data.tournaments);
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    if (mode === 'tournaments') loadTournaments();
  }, [mode, loadTournaments]);

  const startLocalGame = (targetMode: 'bot' | 'otb') => {
    const fen = getInitialFenForVariant(selectedVariant, oddsHandicap);
    const fresh = new Chess(fen);
    setChess(fresh);
    setInitialFen(fen);
    setMoves([]);
    setMoveTimes([]);
    setLastMove(null);
    setGameOver(null);
    setPremoves([]);
    setWhiteMs(selectedTc.initialMs);
    setBlackMs(selectedTc.initialMs);
    setOrientation(targetMode === 'bot' ? playerColor : 'w');
    setMode(targetMode);
    lastMoveTs.current = Date.now();
    if (targetMode === 'bot') {
      const label = useCustomLevel
        ? `Stockfish Lvl ${customLevel}`
        : `${selectedBot.name} (${selectedBot.rating})`;
      setStatusText(`vs. ${label}`);
      setBotQuip(useCustomLevel ? 'Ready whenever you are.' : selectedBot.quips.start[0]);
    } else {
      setStatusText('Play in Person (Pass & Play)');
      setBotQuip('');
    }
  };

  const finishLocalGame = useCallback(
    (c: Chess, result: '1-0' | '0-1' | '1/2-1/2', reason: string, updatedMoves: string[]) => {
      setGameOver({ result, reason });
      playChessSound('end', settings.soundEnabled);
      if (mode === 'bot' && !useCustomLevel) {
        const userWon = (result === '1-0' && playerColor === 'w') || (result === '0-1' && playerColor === 'b');
        if (result !== '1/2-1/2') {
          setBotQuip(userWon ? selectedBot.quips.lose[0] : selectedBot.quips.win[0]);
        }
      }
      // Best-effort save to backend archive
      apiFetch('/api/games', {
        method: 'POST',
        body: JSON.stringify({
          whiteName: mode === 'bot' ? (playerColor === 'w' ? user?.username ?? 'You' : selectedBot.name) : 'White',
          blackName: mode === 'bot' ? (playerColor === 'b' ? user?.username ?? 'You' : selectedBot.name) : 'Black',
          whiteRating: mode === 'bot' ? (playerColor === 'w' ? user?.ratings.rapid ?? 1500 : selectedBot.rating) : 1500,
          blackRating: mode === 'bot' ? (playerColor === 'b' ? user?.ratings.rapid ?? 1500 : selectedBot.rating) : 1500,
          variant: selectedVariant,
          timeClass: selectedTc.timeClass,
          timeControl: selectedTc.label,
          initialFen,
          pgn: c.pgn(),
          moves: updatedMoves,
          moveTimesMs: moveTimes,
          result,
          termination: reason,
        }),
      }).catch(() => {});
    },
    [mode, useCustomLevel, playerColor, selectedBot, user, selectedVariant, selectedTc, initialFen, moveTimes, settings.soundEnabled]
  );

  // Bot auto-move effect (real Stockfish 19 WASM with Skill Level & MultiPV Maia selection)
  const [botThinking, setBotThinking] = useState(false);

  useEffect(() => {
    if (mode !== 'bot' || gameOver) {
      setBotThinking(false);
      return;
    }
    if (chess.turn() === playerColor) {
      setBotThinking(false);
      return;
    }

    let cancelled = false;
    setBotThinking(true);
    const fenSnapshot = chess.fen();

    const timer = setTimeout(async () => {
      const cfg = useCustomLevel
        ? {
            skillLevel: STOCKFISH_LEVELS[customLevel - 1]?.skillLevel ?? 6,
            depth: STOCKFISH_LEVELS[customLevel - 1]?.depth ?? 3,
            engineType: 'stockfish' as const,
          }
        : {
            skillLevel: selectedBot.skillLevel,
            depth: selectedBot.depth,
            engineType: selectedBot.engineType,
          };

      const best = await pickBotMoveAsync(fenSnapshot, cfg);
      if (cancelled) return;
      setBotThinking(false);
      if (!best) return;
      const next = new Chess(fenSnapshot);
      const m = next.move({ from: best.from, to: best.to, promotion: best.promotion || 'q' });
      if (!m) return;

      const updatedMoves = [...moves, m.san];
      setChess(next);
      setMoves(updatedMoves);
      setLastMove({ from: m.from, to: m.to });
      playChessSound(
        next.inCheck() ? 'check' : m.captured ? 'capture' : m.san.startsWith('O-O') ? 'castle' : 'move',
        settings.soundEnabled
      );

      if (next.isCheckmate()) {
        finishLocalGame(next, m.color === 'w' ? '1-0' : '0-1', 'Checkmate', updatedMoves);
      } else if (next.isDraw()) {
        finishLocalGame(next, '1/2-1/2', 'Draw', updatedMoves);
      } else if (premoves.length > 0) {
        const [pm, ...rest] = premoves;
        setPremoves(rest);
        setTimeout(() => {
          try {
            const pTest = new Chess(next.fen());
            const pmRes = pTest.move({ from: pm.from, to: pm.to, promotion: pm.promotion || 'q' });
            if (pmRes) {
              const mv2 = [...updatedMoves, pmRes.san];
              setChess(pTest);
              setMoves(mv2);
              setLastMove({ from: pmRes.from, to: pmRes.to });
              if (pTest.isCheckmate()) finishLocalGame(pTest, pmRes.color === 'w' ? '1-0' : '0-1', 'Checkmate', mv2);
              else if (pTest.isDraw()) finishLocalGame(pTest, '1/2-1/2', 'Draw', mv2);
            }
          } catch {
            // premove became illegal, discard silently
          }
        }, 120);
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mode, gameOver, chess, playerColor, useCustomLevel, customLevel, selectedBot, moves, premoves, settings.soundEnabled, finishLocalGame]);

  const handleBoardMove = (mv: { from: Square; to: Square; promotion?: string }) => {
    if (gameOver) return false;

    if (mode === 'online' && onlineGame) {
      getSocket().emit('game:move', {
        gameId: onlineGame.id,
        from: mv.from,
        to: mv.to,
        promotion: mv.promotion,
      });
      return true;
    }

    const next = new Chess(chess.fen());
    let res;
    try {
      res = next.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
    } catch {
      return false;
    }
    if (!res) return false;

    const spent = Date.now() - lastMoveTs.current;
    lastMoveTs.current = Date.now();
    const updatedMoves = [...moves, res.san];
    setChess(next);
    setMoves(updatedMoves);
    setMoveTimes((t) => [...t, spent]);
    setLastMove({ from: res.from, to: res.to });

    if (res.color === 'w') setWhiteMs((v) => v + selectedTc.incrementMs);
    else setBlackMs((v) => v + selectedTc.incrementMs);

    playChessSound(
      next.isCheckmate() ? 'end' : next.inCheck() ? 'check' : res.captured ? 'capture' : res.promotion ? 'promote' : res.san.startsWith('O-O') ? 'castle' : 'move',
      settings.soundEnabled
    );

    if (next.isCheckmate()) {
      finishLocalGame(next, res.color === 'w' ? '1-0' : '0-1', 'Checkmate', updatedMoves);
    } else if (next.isDraw()) {
      finishLocalGame(next, '1/2-1/2', next.isStalemate() ? 'Stalemate' : 'Draw', updatedMoves);
    }
    return true;
  };

  const joinQuickPair = (tc: TimeControl) => {
    setSelectedTc(tc);
    setOnlineError('');
    getSocket().emit('queue:join', {
      timeClass: tc.timeClass,
      timeControl: tc.label,
      initialMs: tc.initialMs,
      incrementMs: tc.incrementMs,
      variant: selectedVariant,
      rated: Boolean(user && !user.isGuest),
    });
  };

  const createChallengeLink = () => {
    setOnlineError('');
    getSocket().emit('challenge:create', {
      timeClass: selectedTc.timeClass,
      timeControl: selectedTc.label,
      initialMs: selectedTc.initialMs,
      incrementMs: selectedTc.incrementMs,
      variant: selectedVariant,
      oddsHandicap,
      rated: false,
      preferredColor: 'random',
    });
  };

  const canUseAllBots = hasFeature(effectiveTier, 'allBots');

  // --- STANDALONE DIGITAL OTB CLOCK ---
  if (mode === 'clock') {
    const pressSide = (side: 'w' | 'b') => {
      if (clockActive !== null && clockActive !== side) return;
      playChessSound('move', settings.soundEnabled);
      if (side === 'w') {
        if (clockActive === 'w') setClockWhiteMs((v) => v + clockIncSec * 1000);
        setClockMovesW((n) => n + 1);
        setClockActive('b');
      } else {
        if (clockActive === 'b') setClockBlackMs((v) => v + clockIncSec * 1000);
        setClockMovesB((n) => n + 1);
        setClockActive('w');
      }
    };
    const resetClock = () => {
      setClockActive(null);
      setClockWhiteMs(clockBaseMin * 60 * 1000);
      setClockBlackMs(clockBaseMin * 60 * 1000);
      setClockMovesW(0);
      setClockMovesB(0);
    };
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold flex items-center gap-2"><Clock size={20} className="text-[var(--accent)]" /> OTB Chess Clock</h1>
          <button onClick={() => setMode('hub')} className="sah-btn-ghost px-3 py-1.5 text-xs">Back</button>
        </div>

        <button
          onClick={() => pressSide('b')}
          className={`w-full h-48 rounded-2xl border-2 flex flex-col items-center justify-center rotate-180 transition cursor-pointer ${
            clockActive === 'b'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
              : clockBlackMs === 0
                ? 'bg-[var(--danger)] text-white border-[var(--danger)]'
                : 'bg-[var(--card)] text-[var(--fg)] border-[var(--border)]'
          }`}
        >
          <div className="font-mono-num text-5xl font-extrabold">{formatClock(clockBlackMs)}</div>
          <div className="text-xs opacity-75 mt-2">Black • Moves: {clockMovesB}</div>
        </button>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
            <label className="flex items-center gap-1">
              Min
              <input
                type="number"
                min={1}
                max={120}
                value={clockBaseMin}
                onChange={(e) => {
                  const m = Math.max(1, Number(e.target.value) || 1);
                  setClockBaseMin(m);
                  if (!clockActive) { setClockWhiteMs(m * 60000); setClockBlackMs(m * 60000); }
                }}
                className="sah-input w-14 px-2 py-1 text-xs"
              />
            </label>
            <label className="flex items-center gap-1">
              +Inc
              <input
                type="number"
                min={0}
                max={60}
                value={clockIncSec}
                onChange={(e) => setClockIncSec(Math.max(0, Number(e.target.value) || 0))}
                className="sah-input w-14 px-2 py-1 text-xs"
              />
            </label>
            <label className="flex items-center gap-1">
              Delay
              <input
                type="number"
                min={0}
                max={30}
                value={clockDelaySec}
                onChange={(e) => setClockDelaySec(Math.max(0, Number(e.target.value) || 0))}
                className="sah-input w-14 px-2 py-1 text-xs"
              />
            </label>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setClockActive(null)} className="sah-btn-ghost px-3 py-1.5 text-xs">Pause</button>
            <button onClick={resetClock} className="sah-btn-ghost px-3 py-1.5 text-xs">Reset</button>
          </div>
        </div>

        <button
          onClick={() => pressSide('w')}
          className={`w-full h-48 rounded-2xl border-2 flex flex-col items-center justify-center transition cursor-pointer ${
            clockActive === 'w'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
              : clockWhiteMs === 0
                ? 'bg-[var(--danger)] text-white border-[var(--danger)]'
                : 'bg-[var(--card)] text-[var(--fg)] border-[var(--border)]'
          }`}
        >
          <div className="font-mono-num text-5xl font-extrabold">{formatClock(clockWhiteMs)}</div>
          <div className="text-xs opacity-75 mt-2">White • Moves: {clockMovesW}</div>
        </button>
      </div>
    );
  }

  // --- TOURNAMENTS VIEW ---
  if (mode === 'tournaments') {
    const joinTournament = async (id: string) => {
      try {
        await apiFetch(`/api/social/tournaments/${id}/join`, { method: 'POST' });
        await loadTournaments();
      } catch (err) {
        setOnlineError(err instanceof Error ? err.message : 'Sign in to join tournaments');
      }
    };
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2"><Trophy size={20} className="text-[var(--gold)]" /> Arena &amp; Swiss Tournaments</h1>
            <p className="text-xs text-[var(--fg-muted)]">Compete in continuous Arenas or fair fixed-round Swiss events.</p>
          </div>
          <button onClick={() => setMode('hub')} className="sah-btn-ghost px-3 py-1.5 text-xs">Back</button>
        </div>

        {onlineError && <div className="text-xs text-[var(--danger)]">{onlineError}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tournaments.map((t) => (
            <div key={t.id} className="sah-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    t.status === 'live' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[var(--bg-elev)] text-[var(--fg-muted)]'
                  }`}>
                    {t.status} • {t.format}
                  </span>
                  <h2 className="font-bold text-base mt-1">{t.name}</h2>
                  <p className="text-xs text-[var(--fg-muted)]">{t.timeControl} • {t.variant} • {t.participantCount} players</p>
                </div>
                <button
                  onClick={() => joinTournament(t.id)}
                  className={t.joined ? 'sah-btn-ghost px-3 py-1.5 text-xs' : 'sah-btn-primary px-3 py-1.5 text-xs'}
                >
                  {t.joined ? 'Joined' : 'Join'}
                </button>
              </div>
              {t.standings && t.standings.length > 0 && (
                <div className="border-t border-[var(--border-subtle)] pt-2.5 space-y-1 text-xs">
                  {t.standings.slice(0, 4).map((s, idx) => (
                    <div key={s.userId} className="flex items-center justify-between py-0.5">
                      <span className="flex items-center gap-2">
                        <span className="font-mono-num text-[var(--fg-muted)] w-4">{idx + 1}.</span>
                        <span className="font-medium">{s.username}</span>
                        <span className="text-[var(--fg-muted)]">{s.rating}</span>
                      </span>
                      <span className="font-mono-num font-bold text-[var(--accent)]">{s.score} pts</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- ACTIVE GAME BOARD (BOT / OTB / ONLINE) ---
  if (mode === 'bot' || mode === 'otb' || mode === 'online') {
    const topColor = orientation === 'w' ? 'b' : 'w';
    const bottomColor = orientation;
    const isOnlinePlayer = mode === 'online' && onlineColor !== null;
    const allowedColor: 'w' | 'b' | 'both' =
      mode === 'otb' ? 'both' : mode === 'bot' ? playerColor : onlineColor ?? 'both';

    const topLabel =
      mode === 'online' && onlineGame
        ? topColor === 'w' ? `${onlineGame.whiteName} (${onlineGame.whiteRating})` : `${onlineGame.blackName} (${onlineGame.blackRating})`
        : mode === 'bot'
          ? useCustomLevel ? `Stockfish Lvl ${customLevel}` : `${selectedBot.avatarEmoji} ${selectedBot.name} (${selectedBot.rating})`
          : topColor === 'w' ? 'White' : 'Black';

    const bottomLabel =
      mode === 'online' && onlineGame
        ? bottomColor === 'w' ? `${onlineGame.whiteName} (${onlineGame.whiteRating})` : `${onlineGame.blackName} (${onlineGame.blackRating})`
        : mode === 'bot'
          ? user?.username ?? 'You'
          : bottomColor === 'w' ? 'White' : 'Black';

    const movePairs: Array<{ num: number; w: string; b?: string }> = [];
    for (let i = 0; i < moves.length; i += 2) {
      movePairs.push({ num: i / 2 + 1, w: moves[i], b: moves[i + 1] });
    }

    return (
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Board Column */}
        <div className="lg:col-span-7 xl:col-span-7 space-y-2.5">
          {/* Opponent Bar */}
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-sm truncate">{topLabel}</span>
              {botThinking && mode === 'bot' && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 animate-pulse">
                  SF19 thinking…
                </span>
              )}
              {opening && <span className="hidden sm:inline text-xs text-[var(--fg-muted)] truncate">• {opening.name}</span>}
            </div>
            <ClockWidget
              ms={topColor === 'w' ? whiteMs : blackMs}
              active={!gameOver && moves.length >= 2 && chess.turn() === topColor}
            />
          </div>

          {botQuip && mode === 'bot' && (
            <div className="px-3 py-1.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--fg-muted)] flex items-center gap-2">
              <span>{selectedBot.avatarEmoji}</span>
              <span className="italic">"{botQuip}"</span>
            </div>
          )}

          <div className="max-w-[530px] mx-auto w-full">
            <ChessBoard
              fen={chess.fen()}
              orientation={orientation}
              onMove={handleBoardMove}
              interactive={!gameOver}
              allowedColor={allowedColor}
              palette={settings.boardPalette}
              pieceSet={settings.pieceSet}
              moveInput={settings.moveInput}
              showCoordinates={settings.showCoordinates}
              showLegalMoves={settings.showLegalMoves}
              lastMove={lastMove}
              premoves={premoves}
              onPremove={settings.premoves ? (pm) => setPremoves((prev) => [...prev, pm]) : undefined}
              onClearPremoves={() => setPremoves([])}
              rotateTopPieces={mode === 'otb' && rotateTop}
            />
          </div>

          {/* Bottom Player Bar */}
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-sm truncate">{bottomLabel}</span>
              {premoves.length > 0 && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                  {premoves.length} premove(s)
                </span>
              )}
            </div>
            <ClockWidget
              ms={bottomColor === 'w' ? whiteMs : blackMs}
              active={!gameOver && moves.length >= 2 && chess.turn() === bottomColor}
            />
          </div>
        </div>

        {/* Right Side Panel */}
        <div className="lg:col-span-5 xl:col-span-5 space-y-3">
          <div className="sah-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-sm">{statusText || `${selectedTc.label} • ${selectedVariant}`}</h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  {gameOver ? `${gameOver.result} — ${gameOver.reason}` : `${chess.turn() === 'w' ? 'White' : 'Black'} to move`}
                </p>
              </div>
              <button onClick={() => setMode('hub')} className="sah-btn-ghost p-2" title="Back to Play Hub">
                <X size={16} />
              </button>
            </div>

            {gameOver && (
              <div className="p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--accent)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base text-[var(--accent)]">{gameOver.result}</span>
                  <span className="text-xs text-[var(--fg-muted)]">{gameOver.reason}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => openInAnalyze({ initialFen, moves, whiteName: bottomLabel, blackName: topLabel })}
                    className="sah-btn-primary py-2 flex items-center justify-center gap-1.5"
                  >
                    <Sparkles size={14} /> Game Review
                  </button>
                  <button
                    onClick={() => mode === 'online' ? setMode('hub') : startLocalGame(mode)}
                    className="sah-btn-ghost py-2 flex items-center justify-center gap-1.5"
                  >
                    <RotateCw size={14} /> New Game
                  </button>
                </div>
              </div>
            )}

            {/* Move List */}
            <div className="max-h-56 overflow-y-auto rounded-xl bg-[var(--bg)] border border-[var(--border-subtle)] p-2.5 font-mono-num text-xs space-y-1">
              {movePairs.length === 0 ? (
                <div className="text-[var(--fg-muted)] text-center py-6 font-sans">Moves will appear here.</div>
              ) : (
                movePairs.map((p) => (
                  <div key={p.num} className="grid grid-cols-12 gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--card)]">
                    <span className="col-span-2 text-[var(--fg-muted)]">{p.num}.</span>
                    <span className="col-span-5 font-medium">{p.w}</span>
                    <span className="col-span-5 font-medium text-[var(--fg-muted)]">{p.b ?? ''}</span>
                  </div>
                ))
              )}
            </div>

            {/* Game Controls */}
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5"
              >
                <RotateCw size={14} /> Flip
              </button>
              {mode === 'otb' && (
                <button
                  onClick={() => setRotateTop((r) => !r)}
                  className={`sah-btn-ghost px-3 py-2 ${rotateTop ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`}
                >
                  {rotateTop ? 'Rotate Top: ON' : 'Rotate Top'}
                </button>
              )}
              {(mode === 'bot' || mode === 'otb') && !gameOver && moves.length > 0 && (
                <button
                  onClick={() => {
                    const c = new Chess(chess.fen());
                    c.undo();
                    if (mode === 'bot' && c.turn() !== playerColor) c.undo();
                    setChess(c);
                    setMoves(c.history());
                  }}
                  className="sah-btn-ghost px-3 py-2"
                >
                  Takeback
                </button>
              )}
              {isOnlinePlayer && !gameOver && (
                <>
                  <button
                    onClick={() => onlineGame && getSocket().emit('game:draw-offer', { gameId: onlineGame.id })}
                    className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5"
                  >
                    <Handshake size={14} /> {drawOfferBy && drawOfferBy !== onlineColor ? 'Accept Draw' : 'Draw'}
                  </button>
                  <button
                    onClick={() => onlineGame && getSocket().emit('game:resign', { gameId: onlineGame.id })}
                    className="sah-btn-ghost px-3 py-2 text-[var(--danger)] flex items-center gap-1.5"
                  >
                    <Flag size={14} /> Resign
                  </button>
                </>
              )}
              {mode === 'bot' && !gameOver && (
                <button
                  onClick={() => finishLocalGame(chess, playerColor === 'w' ? '0-1' : '1-0', 'Resignation', moves)}
                  className="sah-btn-ghost px-3 py-2 text-[var(--danger)] flex items-center gap-1.5"
                >
                  <Flag size={14} /> Resign
                </button>
              )}
            </div>
          </div>

          {/* Online Chat */}
          {mode === 'online' && onlineGame && (
            <div className="sah-card p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">Game Chat</h3>
              <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs pr-1">
                {chatMessages.length === 0 && (
                  <p className="text-[var(--fg-muted)]">Say good luck!</p>
                )}
                {chatMessages.map((msg) => (
                  <div key={msg.id} className="leading-snug">
                    <span className="font-semibold text-[var(--accent)]">{msg.senderName}: </span>
                    <span>{msg.text}</span>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  getSocket().emit('game:chat', { gameId: onlineGame.id, text: chatInput.trim() });
                  setChatInput('');
                }}
                className="flex gap-2"
              >
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  className="sah-input flex-1 px-3 py-1.5 text-xs"
                />
                <button type="submit" className="sah-btn-primary px-3 py-1.5 text-xs">Send</button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- PLAY HUB (Default View) ---
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Hero */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Play Chess</h1>
          <p className="text-sm text-[var(--fg-muted)] mt-0.5">
            Instant matchmaking, offline Stockfish &amp; Maia bots, Chess960, Odds, Pass &amp; Play, and OTB clock.
          </p>
        </div>
        {/* Variant Selector */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {VARIANTS.filter((v) => v.playableV1).map((v) => (
            <button
              key={v.id}
              onClick={() => setSelectedVariant(v.id)}
              className={`px-3 py-1.5 rounded-full border font-medium transition cursor-pointer ${
                selectedVariant === v.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                  : 'bg-[var(--card)] text-[var(--fg)] border-[var(--border)] hover:bg-[var(--card-hover)]'
              }`}
            >
              {v.shortName}
            </button>
          ))}
        </div>
      </div>

      {selectedVariant === 'odds' && (
        <div className="sah-card p-3.5 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--gold)] mr-1">Handicap:</span>
          {ODDS_OPTIONS.map((o) => (
            <button
              key={o.id}
              onClick={() => setOddsHandicap(o.id)}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                oddsHandicap === o.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                  : 'bg-[var(--bg-elev)] border-[var(--border)] text-[var(--fg-muted)]'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      {/* Quick Pair Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">Quick Pair Online</h2>
          {queueing && (
            <button
              onClick={() => { getSocket().emit('queue:leave'); setQueueing(false); }}
              className="text-xs text-[var(--danger)] font-medium cursor-pointer"
            >
              Cancel search
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
          {PRESET_TIME_CONTROLS.map((tc) => (
            <button
              key={tc.label}
              onClick={() => joinQuickPair(tc)}
              className={`p-3.5 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                selectedTc.label === tc.label
                  ? 'bg-[var(--card-hover)] border-[var(--accent)]'
                  : 'bg-[var(--card)] border-[var(--border)] hover:bg-[var(--card-hover)]'
              }`}
            >
              <span className="font-mono-num text-lg font-extrabold text-[var(--fg)]">{tc.label}</span>
              <span className="text-[11px] capitalize text-[var(--fg-muted)]">{tc.timeClass}</span>
            </button>
          ))}
        </div>

        {queueing && (
          <div className="sah-card p-3.5 flex items-center justify-between border-[var(--accent)] text-sm">
            <span className="flex items-center gap-2.5">
              <Search size={16} className="text-[var(--accent)] animate-pulse" />
              Searching for a <strong>{selectedTc.label}</strong> ({selectedVariant}) opponent…
            </span>
            <span className="text-xs text-[var(--fg-muted)]">Open a 2nd browser tab to match instantly!</span>
          </div>
        )}
      </section>

      {/* Main Action Modes */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          onClick={() => setBotPanelOpen((o) => !o)}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <Bot size={20} />
          </div>
          <h3 className="font-bold text-base">Play Bots / Maia</h3>
          <p className="text-xs text-[var(--fg-muted)]">12 offline Stockfish levels + human-like Maia &amp; personalities.</p>
        </button>

        <button
          onClick={() => startLocalGame('otb')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
            <Users size={20} />
          </div>
          <h3 className="font-bold text-base">Play in Person</h3>
          <p className="text-xs text-[var(--fg-muted)]">Offline Pass &amp; Play on one screen with flip or rotate-top pieces.</p>
        </button>

        <button
          onClick={() => setMode('clock')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <Clock size={20} />
          </div>
          <h3 className="font-bold text-base">OTB Chess Clock</h3>
          <p className="text-xs text-[var(--fg-muted)]">Full-screen digital timer with increment &amp; delay modes.</p>
        </button>

        <button
          onClick={() => setMode('tournaments')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center">
            <Trophy size={20} />
          </div>
          <h3 className="font-bold text-base">Tournaments</h3>
          <p className="text-xs text-[var(--fg-muted)]">Hourly Blitz Arenas &amp; fixed-round Swiss events.</p>
        </button>
      </section>

      {/* Expandable Bot Selector */}
      {botPanelOpen && (
        <section className="sah-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-bold text-base">Choose Computer Opponent</h3>
              <p className="text-xs text-[var(--fg-muted)]">Runs 100% locally in your browser — works offline.</p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--fg-muted)]">Play as:</span>
              {(['w', 'b'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setPlayerColor(c)}
                  className={`px-3 py-1 rounded-lg border cursor-pointer ${
                    playerColor === c ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]' : 'bg-[var(--bg-elev)] border-[var(--border)]'
                  }`}
                >
                  {c === 'w' ? 'White' : 'Black'}
                </button>
              ))}
              <button onClick={() => startLocalGame('bot')} className="sah-btn-primary px-4 py-1.5 flex items-center gap-1.5">
                <Play size={13} /> Start
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              onClick={() => setUseCustomLevel(false)}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer ${!useCustomLevel ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)]'}`}
            >
              Personalities &amp; Maia
            </button>
            <button
              onClick={() => setUseCustomLevel(true)}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer ${useCustomLevel ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)]'}`}
            >
              Stockfish Levels (1–12)
            </button>
          </div>

          {useCustomLevel ? (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {STOCKFISH_LEVELS.map((l) => (
                <button
                  key={l.level}
                  onClick={() => setCustomLevel(l.level)}
                  className={`p-2.5 rounded-xl border text-center cursor-pointer ${
                    customLevel === l.level
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                      : 'bg-[var(--bg-elev)] border-[var(--border)]'
                  }`}
                >
                  <div className="font-bold text-sm">Lvl {l.level}</div>
                  <div className="text-[10px] opacity-80">~{l.rating}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {BOT_PERSONALITIES.map((b) => {
                const locked = b.requiredTier !== 'free' && !canUseAllBots;
                return (
                  <button
                    key={b.id}
                    onClick={() => {
                      if (locked) {
                        setActiveTab('settings');
                        return;
                      }
                      setSelectedBot(b);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
                      selectedBot.id === b.id && !locked
                        ? 'bg-[var(--card-hover)] border-[var(--accent)]'
                        : 'bg-[var(--bg-elev)] border-[var(--border)] hover:bg-[var(--card-hover)]'
                    }`}
                  >
                    <span className="text-2xl">{b.avatarEmoji}</span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-sm truncate">{b.name}</span>
                        <TierBadge tier={b.requiredTier} locked={locked} />
                      </div>
                      <div className="text-[11px] text-[var(--accent)] font-medium">
                        {b.rating} • {b.styleTag}
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)] line-clamp-2">{b.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Challenge by Link */}
      <section className="sah-card p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-sm flex items-center gap-2"><Link2 size={16} className="text-[var(--accent)]" /> Challenge a Friend by Link</h3>
          <p className="text-xs text-[var(--fg-muted)]">
            Create a private {selectedTc.label} ({selectedVariant}) invite code or join an existing match.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button onClick={createChallengeLink} className="sah-btn-primary px-4 py-2">
            Create Link
          </button>
          {challengeCode && (
            <button
              onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/?challenge=${challengeCode}`)}
              className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5 font-mono-num border-[var(--accent)] text-[var(--accent)]"
              title="Copy link"
            >
              <Copy size={13} /> Code: {challengeCode}
            </button>
          )}
          <input
            placeholder="Enter code…"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            className="sah-input px-3 py-2 w-28"
          />
          <button
            onClick={() => {
              if (!joinCodeInput.trim()) return;
              getSocket().emit('challenge:accept', { code: joinCodeInput.trim() });
            }}
            className="sah-btn-ghost px-3 py-2"
          >
            Join
          </button>
        </div>
      </section>
      {onlineError && <p className="text-xs text-[var(--danger)]">{onlineError}</p>}
    </div>
  );
};
