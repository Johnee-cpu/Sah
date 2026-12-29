import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  AlertTriangle,
  Bot,
  Clock,
  Copy,
  Flag,
  Handshake,
  Link2,
  Mic,
  MicOff,
  Play,
  RotateCw,
  Search,
  Share2,
  Sparkles,
  Trophy,
  Undo2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  BOT_PERSONALITIES,
  ODDS_OPTIONS,
  PRESET_TIME_CONTROLS,
  STOCKFISH_LEVELS,
  VARIANTS,
  cpToWinProb,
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
import { getPack } from '../lib/i18n';
import { getClientToken, getSocket } from '../lib/socket';
import { apiFetch } from '../lib/api';
import { playChessSound } from '../lib/audio';
import { analyzePositionLocal, pickBotMove, pickBotMoveAsync } from '../lib/engine';
import { formatMoveForSpeech, parseMoveTextOrSpeech, speakText, startVoiceRecognition } from '../lib/voice';

type PlayMode = 'hub' | 'bot' | 'otb' | 'online' | 'clock' | 'tournaments';

const START_COUNTS: Record<'p' | 'n' | 'b' | 'r' | 'q', number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const MAT_VALUES: Record<'p' | 'n' | 'b' | 'r' | 'q', number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const CAPTURED_GLYPHS_W: Record<'p' | 'n' | 'b' | 'r' | 'q', string> = { q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' };
const CAPTURED_GLYPHS_B: Record<'p' | 'n' | 'b' | 'r' | 'q', string> = { q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };

function computeCapturedAndMaterial(c: Chess) {
  const onBoardW: Record<'p' | 'n' | 'b' | 'r' | 'q', number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const onBoardB: Record<'p' | 'n' | 'b' | 'r' | 'q', number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const row of c.board()) {
    for (const cell of row) {
      if (!cell || cell.type === 'k') continue;
      if (cell.color === 'w') onBoardW[cell.type] += 1;
      else onBoardB[cell.type] += 1;
    }
  }
  let scoreW = 0;
  let scoreB = 0;
  let capturedByWhite = '';
  let capturedByBlack = '';
  for (const pt of ['q', 'r', 'b', 'n', 'p'] as const) {
    scoreW += onBoardW[pt] * MAT_VALUES[pt];
    scoreB += onBoardB[pt] * MAT_VALUES[pt];
    const lostB = Math.max(0, START_COUNTS[pt] - onBoardB[pt]);
    const lostW = Math.max(0, START_COUNTS[pt] - onBoardW[pt]);
    capturedByWhite += CAPTURED_GLYPHS_B[pt].repeat(lostB);
    capturedByBlack += CAPTURED_GLYPHS_W[pt].repeat(lostW);
  }
  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdv: Math.max(0, scoreW - scoreB),
    blackAdv: Math.max(0, scoreB - scoreW),
  };
}

interface BlunderAlert {
  severity: 'blunder' | 'mistake';
  playedSan: string;
  playedFrom: Square;
  playedTo: Square;
  bestSan: string;
  bestFrom?: Square;
  bestTo?: Square;
  evalAfterCp: number;
  winProbLoss: number;
  fenBefore: string;
  movesBefore: string[];
}

export const PlayPage: React.FC = () => {
  const { user, settings, effectiveTier, openInAnalyze, setActiveTab } = useApp();
  const t = getPack(settings.language);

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
  const [blunderAlertEnabled, setBlunderAlertEnabled] = useState(true);
  const [blunderAlert, setBlunderAlert] = useState<BlunderAlert | null>(null);

  // Voice & Accessibility state
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');
  const [typedMove, setTypedMove] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const stopVoiceRef = useRef<(() => void) | null>(null);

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
  const [challengeCode, setChallengeCode] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('sah_pending_challenge') || null;
    } catch {
      return null;
    }
  });
  const [linkCopied, setLinkCopied] = useState(false);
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

  // Refs to avoid cancelling bot searches or stale closures on reconnect
  const movesRef = useRef<string[]>([]);
  const premovesRef = useRef<Array<{ from: Square; to: Square; promotion?: string }>>([]);
  const soundEnabledRef = useRef(settings.soundEnabled);
  const challengeCodeRef = useRef<string | null>(challengeCode);
  const onlineGameIdRef = useRef<string | null>(null);
  const modeRef = useRef<PlayMode>(mode);

  movesRef.current = moves;
  premovesRef.current = premoves;
  soundEnabledRef.current = settings.soundEnabled;
  challengeCodeRef.current = challengeCode;
  onlineGameIdRef.current = onlineGame?.id ?? null;
  modeRef.current = mode;

  useEffect(() => {
    try {
      if (challengeCode) sessionStorage.setItem('sah_pending_challenge', challengeCode);
      else sessionStorage.removeItem('sah_pending_challenge');
    } catch {
      // ignore storage errors
    }
  }, [challengeCode]);

  const opening = useMemo(() => detectOpening(moves), [moves]);

  // Socket event wiring + reconnect/visibility recovery for challenge creators & active players
  useEffect(() => {
    const socket = getSocket();

    const onWaiting = () => {
      setQueueing(true);
      setOnlineError('');
    };
    const onMatched = (payload: { game: GameRecord; fen: string; myColor: 'w' | 'b' }) => {
      setQueueing(false);
      setChallengeCode(null);
      setOnlineError('');
      setBlunderAlert(null);
      setOnlineGame(payload.game);
      setOnlineColor(payload.myColor);
      setOrientation(payload.myColor);
      const c = new Chess(payload.fen);
      setChess(c);
      setInitialFen(payload.game.initialFen);
      setMoves(payload.game.moves || []);
      setWhiteMs(payload.game.whiteClockMs);
      setBlackMs(payload.game.blackClockMs);
      setGameOver(
        payload.game.status === 'finished'
          ? {
              result: payload.game.result as '1-0' | '0-1' | '1/2-1/2',
              reason: payload.game.termination || 'Game over',
            }
          : null
      );
      setChatMessages([]);
      setMode('online');
      playChessSound('notify', soundEnabledRef.current);
      // Clean ?challenge= param so refreshing doesn't re-trigger accept
      const url = new URL(window.location.href);
      if (url.searchParams.has('challenge')) {
        url.searchParams.delete('challenge');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    };
    const onState = (payload: {
      game: GameRecord;
      fen: string;
      myColor?: 'w' | 'b' | null;
      drawOfferBy?: 'w' | 'b' | null;
      lastMove?: { from: string; to: string; san: string };
      chat?: LiveChatMessage[];
    }) => {
      setOnlineGame(payload.game);
      if (payload.myColor === 'w' || payload.myColor === 'b') {
        setOnlineColor(payload.myColor);
        setOrientation(payload.myColor);
      }
      if (payload.chat) setChatMessages(payload.chat);
      setChess(new Chess(payload.fen));
      setMoves(payload.game.moves || []);
      setWhiteMs(payload.game.whiteClockMs);
      setBlackMs(payload.game.blackClockMs);
      setDrawOfferBy(payload.drawOfferBy ?? null);
      if (payload.lastMove) {
        setLastMove({ from: payload.lastMove.from, to: payload.lastMove.to });
        playChessSound(payload.lastMove.san.includes('x') ? 'capture' : 'move', soundEnabledRef.current);
      }
      if (payload.game.status === 'finished') {
        setGameOver({
          result: payload.game.result as '1-0' | '0-1' | '1/2-1/2',
          reason: payload.game.termination || 'Game over',
        });
        playChessSound('end', soundEnabledRef.current);
      }
    };
    const onChat = (msg: LiveChatMessage) => setChatMessages((prev) => [...prev.slice(-80), msg]);
    const onChCreated = (data: { code: string }) => {
      setChallengeCode(data.code);
      setOnlineError('');
    };
    const onChCleared = () => {
      setChallengeCode(null);
    };
    const onChErr = (data: { error: string }) => setOnlineError(data.error);

    const reclaimState = () => {
      const token = getClientToken();
      if (modeRef.current === 'online' && onlineGameIdRef.current) {
        socket.emit('game:rejoin', { gameId: onlineGameIdRef.current, clientToken: token });
      } else if (challengeCodeRef.current) {
        socket.emit('challenge:reclaim', { code: challengeCodeRef.current, clientToken: token });
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (!socket.connected) socket.connect();
        reclaimState();
      }
    };

    socket.on('queue:waiting', onWaiting);
    socket.on('queue:matched', onMatched);
    socket.on('game:state', onState);
    socket.on('game:chat', onChat);
    socket.on('challenge:created', onChCreated);
    socket.on('challenge:cleared', onChCleared);
    socket.on('challenge:error', onChErr);
    socket.on('game:error', onChErr);
    socket.on('connect', reclaimState);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Check URL ?challenge=CODE
    const params = new URLSearchParams(window.location.search);
    const code = params.get('challenge');
    if (code) {
      setJoinCodeInput(code);
      socket.emit('challenge:accept', { code, clientToken: getClientToken() });
    } else if (challengeCodeRef.current) {
      socket.emit('challenge:reclaim', { code: challengeCodeRef.current, clientToken: getClientToken() });
    }

    return () => {
      socket.off('queue:waiting', onWaiting);
      socket.off('queue:matched', onMatched);
      socket.off('game:state', onState);
      socket.off('game:chat', onChat);
      socket.off('challenge:created', onChCreated);
      socket.off('challenge:cleared', onChCleared);
      socket.off('challenge:error', onChErr);
      socket.off('game:error', onChErr);
      socket.off('connect', reclaimState);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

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
    setBlunderAlert(null);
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
      playChessSound('end', soundEnabledRef.current);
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
    [mode, useCustomLevel, playerColor, selectedBot, user, selectedVariant, selectedTc, initialFen, moveTimes]
  );
  const finishLocalGameRef = useRef(finishLocalGame);
  finishLocalGameRef.current = finishLocalGame;

  // Bot auto-move effect (real Stockfish 19 WASM with instant local alpha-beta fallback for mobile safety)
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

    const timer = setTimeout(async () => {
      let best: { from: Square; to: Square; promotion?: string; san: string } | null = null;
      try {
        best = await Promise.race([
          pickBotMoveAsync(fenSnapshot, cfg),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
        ]);
      } catch {
        best = null;
      }
      if (!best) {
        try {
          best = pickBotMove(fenSnapshot, cfg);
        } catch {
          best = null;
        }
      }
      if (cancelled) return;
      setBotThinking(false);
      if (!best) return;
      const next = new Chess(fenSnapshot);
      const m = next.move({ from: best.from, to: best.to, promotion: best.promotion || 'q' });
      if (!m) return;

      const updatedMoves = [...movesRef.current, m.san];
      setChess(next);
      setMoves(updatedMoves);
      setLastMove({ from: m.from, to: m.to });
      playChessSound(
        next.inCheck() ? 'check' : m.captured ? 'capture' : m.san.startsWith('O-O') ? 'castle' : 'move',
        soundEnabledRef.current
      );

      if (next.isCheckmate()) {
        finishLocalGameRef.current(next, m.color === 'w' ? '1-0' : '0-1', 'Checkmate', updatedMoves);
      } else if (next.isDraw()) {
        finishLocalGameRef.current(next, '1/2-1/2', 'Draw', updatedMoves);
      } else if (premovesRef.current.length > 0) {
        const [pm, ...rest] = premovesRef.current;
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
              if (pTest.isCheckmate()) finishLocalGameRef.current(pTest, pmRes.color === 'w' ? '1-0' : '0-1', 'Checkmate', mv2);
              else if (pTest.isDraw()) finishLocalGameRef.current(pTest, '1/2-1/2', 'Draw', mv2);
            }
          } catch {
            // premove became illegal, discard silently
          }
        }, 120);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mode, gameOver, chess, playerColor, useCustomLevel, customLevel, selectedBot]);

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

    const fenBefore = chess.fen();
    const movesBefore = moves;
    const next = new Chess(fenBefore);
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
    setBlunderAlert(null);

    if (res.color === 'w') setWhiteMs((v) => v + selectedTc.incrementMs);
    else setBlackMs((v) => v + selectedTc.incrementMs);

    let triggeredBlunder = false;
    if (mode === 'bot' && blunderAlertEnabled && !next.isGameOver()) {
      try {
        const evalBefore = analyzePositionLocal(fenBefore, 2);
        const evalAfter = analyzePositionLocal(next.fen(), 2);
        const sign = res.color === 'w' ? 1 : -1;
        const winBefore = res.color === 'w' ? cpToWinProb(evalBefore.evalCp) : 100 - cpToWinProb(evalBefore.evalCp);
        const winAfter = res.color === 'w' ? cpToWinProb(evalAfter.evalCp) : 100 - cpToWinProb(evalAfter.evalCp);
        const winProbLoss = Math.max(0, winBefore - winAfter);
        const cpDrop = (evalBefore.evalCp - evalAfter.evalCp) * sign;

        const bestUci = evalBefore.bestMoveUci;
        if (winProbLoss >= 12 || cpDrop >= 180) {
          triggeredBlunder = true;
          const isBlunder = winProbLoss >= 20 || cpDrop >= 300;
          setBlunderAlert({
            severity: isBlunder ? 'blunder' : 'mistake',
            playedSan: res.san,
            playedFrom: res.from as Square,
            playedTo: res.to as Square,
            bestSan: evalBefore.bestMoveSan || bestUci,
            bestFrom: bestUci.length >= 4 ? (bestUci.slice(0, 2) as Square) : undefined,
            bestTo: bestUci.length >= 4 ? (bestUci.slice(2, 4) as Square) : undefined,
            evalAfterCp: evalAfter.evalCp,
            winProbLoss: Math.round(winProbLoss),
            fenBefore,
            movesBefore,
          });
        }
      } catch {
        // Never block move execution on eval error
      }
    }

    playChessSound(
      next.isCheckmate()
        ? 'end'
        : triggeredBlunder
          ? 'error'
          : next.inCheck()
            ? 'check'
            : res.captured
              ? 'capture'
              : res.promotion
                ? 'promote'
                : res.san.startsWith('O-O')
                  ? 'castle'
                  : 'move',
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
      clientToken: getClientToken(),
    });
  };

  const createChallengeLink = () => {
    setOnlineError('');
    setLinkCopied(false);
    getSocket().emit('challenge:create', {
      timeClass: selectedTc.timeClass,
      timeControl: selectedTc.label,
      initialMs: selectedTc.initialMs,
      incrementMs: selectedTc.incrementMs,
      variant: selectedVariant,
      oddsHandicap,
      rated: false,
      preferredColor: 'random',
      clientToken: getClientToken(),
    });
  };

  const shareOrCopyChallenge = async () => {
    if (!challengeCode) return;
    const url = `${window.location.origin}/?challenge=${challengeCode}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Play me on Sah Chess',
          text: `Join my ${selectedTc.label} (${selectedVariant}) chess match on Sah!`,
          url,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    try {
      await navigator.clipboard?.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // ignore
    }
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

    const material = computeCapturedAndMaterial(chess);
    const topCaptured = topColor === 'w' ? material.capturedByWhite : material.capturedByBlack;
    const topAdv = topColor === 'w' ? material.whiteAdv : material.blackAdv;
    const bottomCaptured = bottomColor === 'w' ? material.capturedByWhite : material.capturedByBlack;
    const bottomAdv = bottomColor === 'w' ? material.whiteAdv : material.blackAdv;

    const announceAndSpeak = (msg: string) => {
      setLiveAnnouncement(msg);
      speakText(msg, settings.language, settings.spokenMovesEnabled);
    };

    const readBoardAloud = () => {
      const turnText = chess.turn() === 'w' ? t.speech.whiteToMove : t.speech.blackToMove;
      const lastSan = moves.length ? `Last move: ${moves[moves.length - 1]}. ` : '';
      const summary = `${lastSan}${turnText} ${opening ? opening.name : ''}`;
      announceAndSpeak(summary);
      setVoiceFeedback(summary);
    };

    const executeTextOrVoice = (raw: string) => {
      const parsed = parseMoveTextOrSpeech(raw, chess.fen());
      if (!parsed) {
        setVoiceFeedback(`Could not parse move: "${raw}"`);
        playChessSound('error', settings.soundEnabled);
        return;
      }
      if (parsed.type === 'action') {
        if (parsed.action === 'read') {
          readBoardAloud();
        } else if (parsed.action === 'undo' && (mode === 'bot' || mode === 'otb') && !gameOver && moves.length > 0) {
          const c = new Chess(initialFen);
          const nextMoves = [...moves];
          nextMoves.pop();
          if (mode === 'bot' && nextMoves.length > 0) {
            const temp = new Chess(initialFen);
            for (const san of nextMoves) temp.move(san);
            if (temp.turn() !== playerColor) nextMoves.pop();
          }
          for (const san of nextMoves) c.move(san);
          setChess(c);
          setMoves(nextMoves);
          setBlunderAlert(null);
        } else if (parsed.action === 'resign' && mode === 'bot' && !gameOver) {
          finishLocalGame(chess, playerColor === 'w' ? '0-1' : '1-0', 'Resignation', moves);
        }
        return;
      }
      const ok = handleBoardMove({ from: parsed.from, to: parsed.to, promotion: parsed.promotion });
      if (ok) {
        setVoiceFeedback(`Played ${parsed.san}`);
        setTypedMove('');
        const probe = new Chess(chess.fen());
        const m = probe.move({ from: parsed.from, to: parsed.to, promotion: parsed.promotion || 'q' });
        if (m) {
          const spoken = formatMoveForSpeech(m, settings.language, probe.turn(), probe.inCheck(), probe.isCheckmate(), probe.isDraw());
          announceAndSpeak(spoken);
        }
      }
    };

    const toggleVoiceMic = () => {
      if (voiceListening) {
        stopVoiceRef.current?.();
        setVoiceListening(false);
        return;
      }
      setVoiceListening(true);
      setVoiceFeedback(t.play.voiceListening);
      stopVoiceRef.current = startVoiceRecognition(
        settings.language,
        (transcript) => {
          setVoiceFeedback(`"${transcript}"`);
          executeTextOrVoice(transcript);
        },
        () => setVoiceListening(false),
        (err) => setVoiceFeedback(err)
      );
    };

    const boardArrows =
      mode === 'bot' && blunderAlert?.bestFrom && blunderAlert?.bestTo
        ? [{ from: blunderAlert.bestFrom, to: blunderAlert.bestTo, color: '#10b981' }]
        : [];
    const boardHighlights: Record<string, string> =
      mode === 'bot' && blunderAlert
        ? {
            [blunderAlert.playedTo]: blunderAlert.severity === 'blunder'
              ? 'rgba(239, 68, 68, 0.55)'
              : 'rgba(245, 158, 11, 0.45)',
          }
        : {};

    const undoBlunder = () => {
      if (!blunderAlert) return;
      const restored = new Chess(blunderAlert.fenBefore);
      setChess(restored);
      setMoves(blunderAlert.movesBefore);
      setLastMove(null);
      setBlunderAlert(null);
    };

    return (
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Screen-reader ARIA live region */}
        <div className="sr-only" aria-live="assertive" role="status">
          {liveAnnouncement}
        </div>

        {/* Board Column */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-2.5">
          {/* Opponent Bar + Captured Pieces & Material Advantage */}
          <div className="flex items-center justify-between gap-2 px-1 max-w-[min(680px,calc(100vh-195px))] mx-auto w-full">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="font-semibold text-sm truncate">{topLabel}</span>
              {topCaptured && (
                <span className="text-xs text-[var(--fg-muted)] tracking-tighter" aria-label="Captured pieces">
                  {topCaptured}
                </span>
              )}
              {topAdv > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-mono-num font-bold text-[11px]">
                  +{topAdv}
                </span>
              )}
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
            <div className="px-3 py-1.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--fg-muted)] flex items-center gap-2 max-w-[min(680px,calc(100vh-195px))] mx-auto w-full">
              <span>{selectedBot.avatarEmoji}</span>
              <span className="italic">"{botQuip}"</span>
            </div>
          )}

          {mode === 'bot' && blunderAlert && !gameOver && (
            <div
              className={`max-w-[min(680px,calc(100vh-195px))] mx-auto w-full px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                blunderAlert.severity === 'blunder'
                  ? 'bg-red-500/15 border-red-500/50 text-red-200'
                  : 'bg-amber-500/15 border-amber-500/50 text-amber-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle size={16} className={blunderAlert.severity === 'blunder' ? 'text-red-400 shrink-0' : 'text-amber-400 shrink-0'} />
                <div className="leading-snug">
                  <strong className="uppercase">{blunderAlert.severity}!</strong>{' '}
                  <span className="font-mono-num">{blunderAlert.playedSan}</span> dropped {blunderAlert.winProbLoss}% win odds
                  {' '}(eval {(blunderAlert.evalAfterCp / 100 >= 0 ? '+' : '') + (blunderAlert.evalAfterCp / 100).toFixed(1)}).
                  {blunderAlert.bestSan && (
                    <> Best was <strong className="font-mono-num text-emerald-300">{blunderAlert.bestSan}</strong>.</>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={undoBlunder}
                  className="px-2.5 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--fg)] font-semibold hover:bg-[var(--card-hover)] flex items-center gap-1 cursor-pointer"
                >
                  <Undo2 size={12} /> {t.common.undo}
                </button>
                <button
                  onClick={() => setBlunderAlert(null)}
                  className="p-1 rounded-lg hover:bg-black/20 cursor-pointer"
                  title="Dismiss"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          )}

          <div className="max-w-[min(680px,calc(100vh-195px))] mx-auto w-full">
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
              arrows={boardArrows}
              highlightSquares={boardHighlights}
              premoves={premoves}
              onPremove={settings.premoves ? (pm) => setPremoves((prev) => [...prev, pm]) : undefined}
              onClearPremoves={() => setPremoves([])}
              rotateTopPieces={mode === 'otb' && rotateTop}
            />
          </div>

          {/* Bottom Player Bar + Captured Pieces & Material Advantage */}
          <div className="flex items-center justify-between gap-2 px-1 max-w-[min(680px,calc(100vh-195px))] mx-auto w-full">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="font-semibold text-sm truncate">{bottomLabel}</span>
              {bottomCaptured && (
                <span className="text-xs text-[var(--fg-muted)] tracking-tighter" aria-label="Captured pieces">
                  {bottomCaptured}
                </span>
              )}
              {bottomAdv > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-mono-num font-bold text-[11px]">
                  +{bottomAdv}
                </span>
              )}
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

          {/* Accessible Voice Control + Typed Move Bar (always visible when Voice/TTS/High Contrast enabled, or compact bar) */}
          {!gameOver && (settings.voiceControlEnabled || settings.spokenMovesEnabled || settings.theme === 'high-contrast') && (
            <div className="max-w-[min(680px,calc(100vh-195px))] mx-auto w-full sah-card p-3 space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={toggleVoiceMic}
                  className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
                    voiceListening
                      ? 'bg-red-500 text-white animate-pulse'
                      : 'sah-btn-primary'
                  }`}
                >
                  {voiceListening ? <MicOff size={14} /> : <Mic size={14} />}
                  {voiceListening ? t.play.voiceListening : t.play.voiceStart}
                </button>
                <button
                  onClick={readBoardAloud}
                  className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5"
                >
                  <Volume2 size={14} /> {t.play.readBoard}
                </button>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!typedMove.trim()) return;
                    executeTextOrVoice(typedMove);
                  }}
                  className="flex-1 flex gap-1.5 min-w-[180px]"
                >
                  <input
                    value={typedMove}
                    onChange={(e) => setTypedMove(e.target.value)}
                    placeholder={t.play.typeMovePlaceholder}
                    aria-label={t.play.typeMovePlaceholder}
                    className="sah-input flex-1 px-3 py-1.5 text-xs font-mono-num"
                  />
                  <button type="submit" className="sah-btn-ghost px-3 py-1.5 font-semibold">
                    {t.play.playMoveBtn}
                  </button>
                </form>
              </div>
              {voiceFeedback && (
                <div className="text-[11px] text-[var(--accent)] font-medium">{voiceFeedback}</div>
              )}
            </div>
          )}
        </div>

        {/* Right Side Panel */}
        <div className="lg:col-span-4 xl:col-span-4 space-y-3">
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
              {mode === 'bot' && (
                <button
                  onClick={() => {
                    setBlunderAlertEnabled((v) => !v);
                    setBlunderAlert(null);
                  }}
                  className={`sah-btn-ghost px-3 py-2 flex items-center gap-1.5 ${blunderAlertEnabled ? 'border-amber-500/60 text-amber-400' : ''}`}
                  title="Warn when you make a blunder or mistake against bots"
                >
                  <AlertTriangle size={13} /> Blunder Alert: {blunderAlertEnabled ? 'ON' : 'OFF'}
                </button>
              )}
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
                    const c = new Chess(initialFen);
                    const nextMoves = [...moves];
                    nextMoves.pop();
                    if (mode === 'bot' && nextMoves.length > 0) {
                      const temp = new Chess(initialFen);
                      for (const san of nextMoves) temp.move(san);
                      if (temp.turn() !== playerColor) nextMoves.pop();
                    }
                    for (const san of nextMoves) c.move(san);
                    setChess(c);
                    setMoves(nextMoves);
                    setBlunderAlert(null);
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
          onClick={() => setBotPanelOpen(true)}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2 border-emerald-500/35"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <Bot size={20} />
          </div>
          <h3 className="font-bold text-base">{t.play.playBots}</h3>
          <p className="text-xs text-[var(--fg-muted)]">{t.play.playBotsDesc}</p>
        </button>

        <button
          onClick={() => startLocalGame('otb')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
            <Users size={20} />
          </div>
          <h3 className="font-bold text-base">{t.play.playOtb}</h3>
          <p className="text-xs text-[var(--fg-muted)]">{t.play.playOtbDesc}</p>
        </button>

        <button
          onClick={() => setMode('clock')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <Clock size={20} />
          </div>
          <h3 className="font-bold text-base">{t.play.otbClock}</h3>
          <p className="text-xs text-[var(--fg-muted)]">{t.play.otbClockDesc}</p>
        </button>

        <button
          onClick={() => setMode('tournaments')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center">
            <Trophy size={20} />
          </div>
          <h3 className="font-bold text-base">{t.play.tournaments}</h3>
          <p className="text-xs text-[var(--fg-muted)]">{t.play.tournamentsDesc}</p>
        </button>
      </section>

      {/* Instant Mobile Slide-Up Bottom Sheet / Desktop Modal for Bots */}
      {botPanelOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBotPanelOpen(false);
          }}
        >
          <section
            className="w-full sm:max-w-2xl max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-elev)] border-t sm:border border-[var(--border)] shadow-2xl overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label={t.play.chooseComputer}
          >
            {/* Mobile drag handle + header */}
            <div className="px-5 pt-3 pb-3 border-b border-[var(--border-subtle)] space-y-2.5">
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto sm:hidden" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-base">{t.play.chooseComputer}</h3>
                  <p className="text-xs text-emerald-400">Stockfish 19 WASM · 100% Offline</p>
                </div>
                <button
                  onClick={() => setBotPanelOpen(false)}
                  className="sah-btn-ghost p-2"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setUseCustomLevel(false)}
                    className={`px-3 py-1.5 rounded-xl border cursor-pointer font-semibold ${!useCustomLevel ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--card)]' : 'border-[var(--border)] text-[var(--fg-muted)]'}`}
                  >
                    {t.play.personalities}
                  </button>
                  <button
                    onClick={() => setUseCustomLevel(true)}
                    className={`px-3 py-1.5 rounded-xl border cursor-pointer font-semibold ${useCustomLevel ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--card)]' : 'border-[var(--border)] text-[var(--fg-muted)]'}`}
                  >
                    {t.play.stockfishLevels}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[var(--fg-muted)]">{t.play.playAs}</span>
                  {(['w', 'b'] as const).map((c) => (
                    <button
                      key={c}
                      onClick={() => setPlayerColor(c)}
                      className={`px-3 py-1 rounded-lg border cursor-pointer font-semibold ${
                        playerColor === c ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]' : 'bg-[var(--card)] border-[var(--border)]'
                      }`}
                    >
                      {c === 'w' ? t.common.white : t.common.black}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Scrollable Bot Selection Body */}
            <div className="p-4 overflow-y-auto flex-1">
              {useCustomLevel ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {STOCKFISH_LEVELS.map((l) => (
                    <button
                      key={l.level}
                      onClick={() => setCustomLevel(l.level)}
                      className={`p-3 rounded-xl border text-center cursor-pointer transition ${
                        customLevel === l.level
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                          : 'bg-[var(--card)] border-[var(--border)]'
                      }`}
                    >
                      <div className="font-bold text-sm">Lvl {l.level}</div>
                      <div className="text-[11px] opacity-80">~{l.rating}</div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {BOT_PERSONALITIES.map((b) => {
                    const locked = b.requiredTier !== 'free' && !canUseAllBots;
                    return (
                      <button
                        key={b.id}
                        onClick={() => {
                          if (locked) {
                            setBotPanelOpen(false);
                            setActiveTab('settings');
                            return;
                          }
                          setSelectedBot(b);
                        }}
                        className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-start gap-3 ${
                          selectedBot.id === b.id && !locked
                            ? 'bg-[var(--card-hover)] border-[var(--accent)]'
                            : 'bg-[var(--card)] border-[var(--border)] hover:bg-[var(--card-hover)]'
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
            </div>

            {/* Sticky Bottom Thumb-Friendly CTA */}
            <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elev)]">
              <button
                onClick={() => {
                  setBotPanelOpen(false);
                  startLocalGame('bot');
                }}
                className="sah-btn-primary w-full py-3 text-sm flex items-center justify-center gap-2 shadow-lg"
              >
                <Play size={16} /> {t.play.startBotGame} ({useCustomLevel ? `Stockfish Lvl ${customLevel}` : selectedBot.name})
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Challenge by Link */}
      <section className="sah-card p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-sm flex items-center gap-2"><Link2 size={16} className="text-[var(--accent)]" /> Challenge a Friend by Link</h3>
          <p className="text-xs text-[var(--fg-muted)]">
            {challengeCode
              ? 'Waiting for your friend to join… you can switch apps to send the link and the game will start automatically when you return.'
              : `Create a private ${selectedTc.label} (${selectedVariant}) invite code or join an existing match.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button onClick={createChallengeLink} className="sah-btn-primary px-4 py-2">
            {challengeCode ? 'New Link' : 'Create Link'}
          </button>
          {challengeCode && (
            <>
              <button
                onClick={shareOrCopyChallenge}
                className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5 font-mono-num border-[var(--accent)] text-[var(--accent)]"
                title="Share or copy invite link"
              >
                {typeof navigator !== 'undefined' && 'share' in navigator ? <Share2 size={13} /> : <Copy size={13} />}
                {linkCopied ? 'Copied!' : `Share: ${challengeCode}`}
              </button>
              <button
                onClick={() => setChallengeCode(null)}
                className="sah-btn-ghost p-2 text-[var(--fg-muted)]"
                title="Cancel invite"
              >
                <X size={13} />
              </button>
            </>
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
              getSocket().emit('challenge:accept', { code: joinCodeInput.trim(), clientToken: getClientToken() });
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
