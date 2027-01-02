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
import { triggerHaptic } from '../lib/haptics';
import { recordOfflineGameResult, saveOfflineGame } from '../lib/offlineArchive';
import { analyzePositionLocal, pickBotMove, pickBotMoveAsync } from '../lib/engine';
import { detectTacticalMotives, type TacticalMotive } from '@sah/shared';
import {
  ContinuousVoiceController,
  cancelSpeech,
  formatBoardSummaryForSpeech,
  formatMoveForSpeech,
  formatPiecesForSpeech,
  parseBestTranscript,
  parseMoveTextOrSpeech,
  speakImmediate,
  speakQueued,
  waitForSpeechIdle,
  type VoiceControllerState,
} from '../lib/voice';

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
  motives?: TacticalMotive[];
}

export const PlayPage: React.FC = () => {
  const { user, settings, effectiveTier, openInAnalyze, setActiveTab, pendingPlay, clearPendingPlay } = useApp();
  const t = getPack(settings.language);

  const [mode, setMode] = useState<PlayMode>('hub');
  const [selectedTc, setSelectedTc] = useState<TimeControl>(PRESET_TIME_CONTROLS[4]); // 3+2
  const [customTcOpen, setCustomTcOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState<number>(15);
  const [customIncrement, setCustomIncrement] = useState<number>(5);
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
  const blunderEvalTokenRef = useRef(0);

  // Voice & Accessibility state (always-on toggleable until deactivated by button or voice)
  const [voiceState, setVoiceState] = useState<VoiceControllerState>('off');
  const voiceActive = voiceState !== 'off';
  const [voiceFeedback, setVoiceFeedback] = useState('');
  const [typedMove, setTypedMove] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const voiceCtrlRef = useRef<ContinuousVoiceController | null>(null);
  const lastSpokenMoveTextRef = useRef<string>('');
  const lastVerboseMoveRef = useRef<{
    color?: 'w' | 'b';
    piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
    from: string;
    to: string;
    san: string;
    captured?: string;
    promotion?: string;
  } | null>(null);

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

  // Refs to avoid cancelling bot searches or stale closures on reconnect / voice callbacks
  const movesRef = useRef<string[]>([]);
  const premovesRef = useRef<Array<{ from: Square; to: Square; promotion?: string }>>([]);
  const soundEnabledRef = useRef(settings.soundEnabled);
  const hapticsEnabledRef = useRef(settings.hapticsEnabled);
  const spokenEnabledRef = useRef(settings.spokenMovesEnabled);
  const languageRef = useRef(settings.language);
  const speechRateRef = useRef(settings.speechRate);
  const moveSpeechPauseRef = useRef(settings.moveSpeechPauseMs);
  const challengeCodeRef = useRef<string | null>(challengeCode);
  const onlineGameIdRef = useRef<string | null>(null);
  const modeRef = useRef<PlayMode>(mode);
  const executeTranscriptsRef = useRef<(transcripts: string[]) => void>(() => {});
  const toggleVoiceMicRef = useRef<() => void>(() => {});
  const readBoardRef = useRef<() => void>(() => {});

  movesRef.current = moves;
  premovesRef.current = premoves;
  soundEnabledRef.current = settings.soundEnabled;
  hapticsEnabledRef.current = settings.hapticsEnabled;
  spokenEnabledRef.current = settings.spokenMovesEnabled;
  languageRef.current = settings.language;
  speechRateRef.current = settings.speechRate;
  moveSpeechPauseRef.current = settings.moveSpeechPauseMs;
  challengeCodeRef.current = challengeCode;
  onlineGameIdRef.current = onlineGame?.id ?? null;
  modeRef.current = mode;

  // Launch Bot play directly from a FEN sent by Analyze, Studies, or Buffer Drawer
  useEffect(() => {
    if (!pendingPlay) return;
    try {
      const c = new Chess(pendingPlay.initialFen);
      const is960 = pendingPlay.variant === 'chess960';
      setSelectedVariant(is960 ? 'chess960' : 'standard');
      setInitialFen(pendingPlay.initialFen);
      setChess(c);
      setMoves([]);
      setMoveTimes([]);
      setLastMove(null);
      setPremoves([]);
      setGameOver(null);
      setBlunderAlert(null);
      setPlayerColor(pendingPlay.orientation ?? (c.turn() === 'b' ? 'b' : 'w'));
      setMode('bot');
      setBotPanelOpen(false);
      setStatusText('Playing from custom position');
    } catch {
      // ignore invalid FEN
    } finally {
      clearPendingPlay();
    }
  }, [pendingPlay, clearPendingPlay]);

  // Clean up continuous voice controller on unmount or leaving active game
  useEffect(() => {
    if (mode !== 'bot' && mode !== 'otb' && mode !== 'online') {
      voiceCtrlRef.current?.stop();
    }
  }, [mode]);

  useEffect(() => {
    voiceCtrlRef.current?.refreshLanguage();
  }, [settings.language]);

  useEffect(() => {
    return () => {
      voiceCtrlRef.current?.stop();
      cancelSpeech();
    };
  }, []);

  // Global keyboard shortcuts during active games: V toggles voice mic, R reads board aloud
  useEffect(() => {
    if (mode !== 'bot' && mode !== 'otb' && mode !== 'online') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        toggleVoiceMicRef.current();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        readBoardRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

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
      const nextBoard = new Chess(payload.fen);
      setChess(nextBoard);
      setMoves(payload.game.moves || []);
      setWhiteMs(payload.game.whiteClockMs);
      setBlackMs(payload.game.blackClockMs);
      setDrawOfferBy(payload.drawOfferBy ?? null);
      if (payload.lastMove) {
        setLastMove({ from: payload.lastMove.from, to: payload.lastMove.to });
        playChessSound(payload.lastMove.san.includes('x') ? 'capture' : 'move', soundEnabledRef.current);
        // Reconstruct verbose move for full localized spoken announcement
        try {
          const probe = new Chess(payload.game.initialFen || undefined);
          let lastVerbose: ReturnType<Chess['move']> | null = null;
          for (const san of payload.game.moves || []) {
            lastVerbose = probe.move(san);
          }
          if (lastVerbose) {
            lastVerboseMoveRef.current = lastVerbose;
            const spoken = formatMoveForSpeech(
              lastVerbose,
              languageRef.current,
              nextBoard.turn(),
              nextBoard.inCheck(),
              nextBoard.isCheckmate(),
              nextBoard.isDraw()
            );
            lastSpokenMoveTextRef.current = spoken;
            setLiveAnnouncement(spoken);
            void speakQueued(spoken, languageRef.current, spokenEnabledRef.current, speechRateRef.current);
          }
        } catch {
          // ignore probe error
        }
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

  // Enforce loss on time (flagging) the instant either clock reaches 0:00.0 in Bot or Pass & Play games
  useEffect(() => {
    if ((mode !== 'bot' && mode !== 'otb') || gameOver || moves.length < 2) return;
    if (whiteMs <= 0) {
      finishLocalGameRef.current(chess, '0-1', 'Time forfeit — White ran out of time', movesRef.current);
    } else if (blackMs <= 0) {
      finishLocalGameRef.current(chess, '1-0', 'Time forfeit — Black ran out of time', movesRef.current);
    }
  }, [mode, gameOver, moves.length, whiteMs, blackMs, chess]);

  // Standalone OTB clock ticker (stops and plays end sound on flag)
  useEffect(() => {
    if (mode !== 'clock' || !clockActive) return;
    const id = setInterval(() => {
      if (clockActive === 'w') {
        setClockWhiteMs((v) => {
          const next = Math.max(0, v - 100);
          if (next === 0) {
            setClockActive(null);
            playChessSound('end', soundEnabledRef.current);
          }
          return next;
        });
      } else {
        setClockBlackMs((v) => {
          const next = Math.max(0, v - 100);
          if (next === 0) {
            setClockActive(null);
            playChessSound('end', soundEnabledRef.current);
          }
          return next;
        });
      }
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
    cancelSpeech();
    lastVerboseMoveRef.current = null;
    lastSpokenMoveTextRef.current = '';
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
      setBotQuip(useCustomLevel ? '' : selectedBot.quips.start[0]);
    } else {
      setStatusText(t.play.playInPersonStatus);
      setBotQuip('');
    }
  };

  // Persist in-progress bot games so users can resume them anytime
  const BOT_SAVE_KEY = 'sah_saved_bot_game';
  useEffect(() => {
    if (mode !== 'bot') return;
    try {
      if (gameOver) {
        localStorage.removeItem(BOT_SAVE_KEY);
      } else if (moves.length > 0) {
        localStorage.setItem(
          BOT_SAVE_KEY,
          JSON.stringify({
            fen: chess.fen(),
            initialFen,
            moves,
            moveTimes,
            lastMove,
            playerColor,
            whiteMs,
            blackMs,
            useCustomLevel,
            customLevel,
            botId: selectedBot.id,
          })
        );
      }
    } catch {
      // ignore storage errors
    }
  }, [mode, gameOver, chess, initialFen, moves, moveTimes, lastMove, playerColor, whiteMs, blackMs, useCustomLevel, customLevel, selectedBot.id]);

  const savedBotGame = (() => {
    try {
      const raw = localStorage.getItem(BOT_SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        fen: string;
        initialFen?: string;
        moves: string[];
        moveTimes?: number[];
        lastMove?: { from: string; to: string } | null;
        playerColor: 'w' | 'b';
        whiteMs: number;
        blackMs: number;
        useCustomLevel: boolean;
        customLevel: number;
        botId: string;
      };
      if (!parsed?.fen || !Array.isArray(parsed.moves)) return null;
      return parsed;
    } catch {
      return null;
    }
  })();

  const resumeBotGame = () => {
    if (!savedBotGame) return;
    try {
      const nextChess = new Chess(savedBotGame.fen);
      const bot = BOT_PERSONALITIES.find((b) => b.id === savedBotGame.botId) ?? selectedBot;
      setSelectedBot(bot);
      setUseCustomLevel(savedBotGame.useCustomLevel);
      setCustomLevel(savedBotGame.customLevel);
      setPlayerColor(savedBotGame.playerColor);
      setOrientation(savedBotGame.playerColor);
      setChess(nextChess);
      setInitialFen(savedBotGame.initialFen || nextChess.fen());
      setMoves(savedBotGame.moves);
      setMoveTimes(savedBotGame.moveTimes || []);
      setLastMove(savedBotGame.lastMove || null);
      setGameOver(null);
      setBlunderAlert(null);
      setPremoves([]);
      setWhiteMs(savedBotGame.whiteMs);
      setBlackMs(savedBotGame.blackMs);
      setMode('bot');
      lastMoveTs.current = Date.now();
      const label = savedBotGame.useCustomLevel
        ? `Stockfish Lvl ${savedBotGame.customLevel}`
        : `${bot.name} (${bot.rating})`;
      setStatusText(`vs. ${label}`);
      setBotPanelOpen(false);
    } catch {
      try { localStorage.removeItem(BOT_SAVE_KEY); } catch { /* ignore */ }
    }
  };

  const finishLocalGame = useCallback(
    (c: Chess, result: '1-0' | '0-1' | '1/2-1/2', reason: string, updatedMoves: string[]) => {
      setGameOver({ result, reason });
      playChessSound('end', soundEnabledRef.current);
      triggerHaptic(result === '1/2-1/2' ? 'move' : 'success', hapticsEnabledRef.current);
      if (mode === 'bot' && !useCustomLevel) {
        const userWon = (result === '1-0' && playerColor === 'w') || (result === '0-1' && playerColor === 'b');
        if (result !== '1/2-1/2') {
          setBotQuip(userWon ? selectedBot.quips.lose[0] : selectedBot.quips.win[0]);
        }
      }
      if (mode === 'bot') {
        const outcome: 'win' | 'draw' | 'loss' =
          result === '1/2-1/2' ? 'draw' :
          (result === '1-0' && playerColor === 'w') || (result === '0-1' && playerColor === 'b') ? 'win' : 'loss';
        recordOfflineGameResult(outcome);
      }

      const nowIso = new Date().toISOString();
      const whiteName = mode === 'bot' ? (playerColor === 'w' ? user?.username ?? 'You' : (useCustomLevel ? `Stockfish Lvl ${customLevel}` : selectedBot.name)) : 'White';
      const blackName = mode === 'bot' ? (playerColor === 'b' ? user?.username ?? 'You' : (useCustomLevel ? `Stockfish Lvl ${customLevel}` : selectedBot.name)) : 'Black';
      const whiteRating = mode === 'bot' ? (playerColor === 'w' ? user?.ratings.rapid ?? 1500 : selectedBot.rating) : 1500;
      const blackRating = mode === 'bot' ? (playerColor === 'b' ? user?.ratings.rapid ?? 1500 : selectedBot.rating) : 1500;

      // Always persist offline (IndexedDB + localStorage fallback) across Web/Desktop/iOS/Android
      void saveOfflineGame({
        id: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        whiteId: user?.id ?? null,
        blackId: null,
        whiteName,
        blackName,
        whiteRating,
        blackRating,
        variant: selectedVariant,
        timeClass: selectedTc.timeClass,
        timeControl: selectedTc.label,
        initialFen,
        pgn: c.pgn(),
        moves: updatedMoves,
        moveTimesMs: moveTimes,
        result,
        termination: reason,
        rated: false,
        status: 'finished',
        whiteClockMs: whiteMs,
        blackClockMs: blackMs,
        turn: c.turn(),
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      // Best-effort save to backend archive
      apiFetch('/api/games', {
        method: 'POST',
        body: JSON.stringify({
          whiteName,
          blackName,
          whiteRating,
          blackRating,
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
    [mode, useCustomLevel, customLevel, playerColor, selectedBot, user, selectedVariant, selectedTc, initialFen, moveTimes, whiteMs, blackMs]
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
      // Compute bot move while player's spoken move may still be playing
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

      // CRITICAL FOR BLIND PLAYERS: wait until the player's move finishes speaking + comfortable pause
      // so the bot never talks over or rushes past the player's move announcement.
      if (spokenEnabledRef.current) {
        await waitForSpeechIdle(moveSpeechPauseRef.current);
        if (cancelled) return;
      }

      setBotThinking(false);
      if (!best) return;
      const next = new Chess(fenSnapshot);
      const m = next.move({ from: best.from, to: best.to, promotion: best.promotion || 'q' });
      if (!m) return;

      const updatedMoves = [...movesRef.current, m.san];
      lastVerboseMoveRef.current = m;
      setChess(next);
      setMoves(updatedMoves);
      setLastMove({ from: m.from, to: m.to });
      playChessSound(
        next.inCheck() ? 'check' : m.captured ? 'capture' : m.san.startsWith('O-O') ? 'castle' : 'move',
        soundEnabledRef.current
      );
      triggerHaptic(
        next.inCheck() ? 'check' : m.captured ? 'capture' : 'move',
        hapticsEnabledRef.current
      );

      // Speak bot's move aloud clearly
      const botSpoken = formatMoveForSpeech(
        m,
        languageRef.current,
        next.turn(),
        next.inCheck(),
        next.isCheckmate(),
        next.isDraw()
      );
      lastSpokenMoveTextRef.current = botSpoken;
      setLiveAnnouncement(botSpoken);
      void speakQueued(botSpoken, languageRef.current, spokenEnabledRef.current, speechRateRef.current);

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
              lastVerboseMoveRef.current = pmRes;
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
    }, 260);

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
    lastVerboseMoveRef.current = res;
    setChess(next);
    setMoves(updatedMoves);
    setMoveTimes((t) => [...t, spent]);
    setLastMove({ from: res.from, to: res.to });
    setBlunderAlert(null);

    if (res.color === 'w') setWhiteMs((v) => v + selectedTc.incrementMs);
    else setBlackMs((v) => v + selectedTc.incrementMs);

    const moveSound = next.isCheckmate()
      ? 'end'
      : next.inCheck()
        ? 'check'
        : res.captured
          ? 'capture'
          : res.promotion
            ? 'promote'
            : res.san.startsWith('O-O')
              ? 'castle'
              : 'move';
    playChessSound(moveSound, settings.soundEnabled);
    triggerHaptic(
      next.inCheck() ? 'check' : res.captured ? 'capture' : 'move',
      settings.hapticsEnabled
    );

    // Speak every played move aloud (tap, drag, keyboard, typed, or voice) without interrupting previous speech
    const playerSpoken = formatMoveForSpeech(
      res,
      settings.language,
      next.turn(),
      next.inCheck(),
      next.isCheckmate(),
      next.isDraw(),
      mode !== 'bot'
    );
    lastSpokenMoveTextRef.current = playerSpoken;
    setLiveAnnouncement(playerSpoken);
    void speakQueued(playerSpoken, settings.language, settings.spokenMovesEnabled, settings.speechRate);

    // Defer blunder alert evaluation so the dropped piece renders immediately on release
    const evalToken = ++blunderEvalTokenRef.current;
    if (mode === 'bot' && blunderAlertEnabled && !next.isGameOver()) {
      const fenAfter = next.fen();
      const moveColor = res.color;
      const playedSan = res.san;
      const playedFrom = res.from as Square;
      const playedTo = res.to as Square;
      const lang = settings.language;
      const spokenEnabled = settings.spokenMovesEnabled;
      const rate = settings.speechRate;
      const soundOn = settings.soundEnabled;
      const blunderLabel = t.speech.blunderWarning;
      window.setTimeout(() => {
        if (blunderEvalTokenRef.current !== evalToken) return;
        try {
          const evalBefore = analyzePositionLocal(fenBefore, 2);
          const evalAfter = analyzePositionLocal(fenAfter, 2);
          if (blunderEvalTokenRef.current !== evalToken) return;
          const sign = moveColor === 'w' ? 1 : -1;
          const winBefore = moveColor === 'w' ? cpToWinProb(evalBefore.evalCp) : 100 - cpToWinProb(evalBefore.evalCp);
          const winAfter = moveColor === 'w' ? cpToWinProb(evalAfter.evalCp) : 100 - cpToWinProb(evalAfter.evalCp);
          const winProbLoss = Math.max(0, winBefore - winAfter);
          const cpDrop = (evalBefore.evalCp - evalAfter.evalCp) * sign;

          const bestUci = evalBefore.bestMoveUci;
          if (winProbLoss >= 12 || cpDrop >= 180) {
            const isBlunder = winProbLoss >= 20 || cpDrop >= 300;
            const blunderBestSan = evalBefore.bestMoveSan || bestUci;
            const motives = detectTacticalMotives({
              fenBefore,
              fenAfter,
              san: playedSan,
              color: moveColor,
            });
            setBlunderAlert({
              severity: isBlunder ? 'blunder' : 'mistake',
              playedSan,
              playedFrom,
              playedTo,
              bestSan: blunderBestSan,
              bestFrom: bestUci.length >= 4 ? (bestUci.slice(0, 2) as Square) : undefined,
              bestTo: bestUci.length >= 4 ? (bestUci.slice(2, 4) as Square) : undefined,
              evalAfterCp: evalAfter.evalCp,
              winProbLoss: Math.round(winProbLoss),
              fenBefore,
              movesBefore,
              motives,
            });
            playChessSound('error', soundOn);
            triggerHaptic('error', hapticsEnabledRef.current);
            if (blunderBestSan && spokenEnabled) {
              void speakQueued(`${blunderLabel} ${blunderBestSan}.`, lang, true, rate);
            }
          }
        } catch {
          // Never block move execution on eval error
        }
      }, 0);
    }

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
          <h1 className="text-lg font-bold flex items-center gap-2"><Clock size={20} className="text-[var(--accent)]" /> {t.play.otbClock}</h1>
          <button onClick={() => setMode('hub')} className="sah-btn-ghost px-3 py-1.5 text-xs">{t.common.back}</button>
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
          <div className="text-xs opacity-75 mt-2">{t.common.black} • {t.common.moves}: {clockMovesB}</div>
        </button>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
            <label className="flex items-center gap-1">
              {t.play.clockMin}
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
              {t.play.clockInc}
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
              {t.play.clockDelay}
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
            <button onClick={() => setClockActive(null)} className="sah-btn-ghost px-3 py-1.5 text-xs">{t.common.pause}</button>
            <button onClick={resetClock} className="sah-btn-ghost px-3 py-1.5 text-xs">{t.common.reset}</button>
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
          <div className="text-xs opacity-75 mt-2">{t.common.white} • {t.common.moves}: {clockMovesW}</div>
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
        setOnlineError(err instanceof Error ? err.message : t.auth.signInFailed);
      }
    };
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2"><Trophy size={20} className="text-[var(--gold)]" /> {t.play.tournamentsTitle}</h1>
            <p className="text-xs text-[var(--fg-muted)]">{t.play.tournamentsSubtitle}</p>
          </div>
          <button onClick={() => setMode('hub')} className="sah-btn-ghost px-3 py-1.5 text-xs">{t.common.back}</button>
        </div>

        {onlineError && <div className="text-xs text-[var(--danger)]">{onlineError}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tournaments.map((tr) => (
            <div key={tr.id} className="sah-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    tr.status === 'live' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[var(--bg-elev)] text-[var(--fg-muted)]'
                  }`}>
                    {tr.status} • {tr.format}
                  </span>
                  <h2 className="font-bold text-base mt-1">{tr.name}</h2>
                  <p className="text-xs text-[var(--fg-muted)]">{tr.timeControl} • {tr.variant} • {tr.participantCount} {t.play.players}</p>
                </div>
                <button
                  onClick={() => joinTournament(tr.id)}
                  className={tr.joined ? 'sah-btn-ghost px-3 py-1.5 text-xs' : 'sah-btn-primary px-3 py-1.5 text-xs'}
                >
                  {tr.joined ? t.common.joined : t.common.join}
                </button>
              </div>
              {tr.standings && tr.standings.length > 0 && (
                <div className="border-t border-[var(--border-subtle)] pt-2.5 space-y-1 text-xs">
                  {tr.standings.slice(0, 4).map((s, idx) => (
                    <div key={s.userId} className="flex items-center justify-between py-0.5">
                      <span className="flex items-center gap-2">
                        <span className="font-mono-num text-[var(--fg-muted)] w-4">{idx + 1}.</span>
                        <span className="font-medium">{s.username}</span>
                        <span className="text-[var(--fg-muted)]">{s.rating}</span>
                      </span>
                      <span className="font-mono-num font-bold text-[var(--accent)]">{s.score} {t.play.pts}</span>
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
          : topColor === 'w' ? t.common.white : t.common.black;

    const bottomLabel =
      mode === 'online' && onlineGame
        ? bottomColor === 'w' ? `${onlineGame.whiteName} (${onlineGame.whiteRating})` : `${onlineGame.blackName} (${onlineGame.blackRating})`
        : mode === 'bot'
          ? user?.username ?? t.common.you
          : bottomColor === 'w' ? t.common.white : t.common.black;

    const movePairs: Array<{ num: number; w: string; b?: string }> = [];
    for (let i = 0; i < moves.length; i += 2) {
      movePairs.push({ num: i / 2 + 1, w: moves[i], b: moves[i + 1] });
    }

    const material = computeCapturedAndMaterial(chess);
    const topCaptured = topColor === 'w' ? material.capturedByWhite : material.capturedByBlack;
    const topAdv = topColor === 'w' ? material.whiteAdv : material.blackAdv;
    const bottomCaptured = bottomColor === 'w' ? material.capturedByWhite : material.capturedByBlack;
    const bottomAdv = bottomColor === 'w' ? material.whiteAdv : material.blackAdv;

    const readBoardAloud = () => {
      const summary = formatBoardSummaryForSpeech(
        chess,
        lastVerboseMoveRef.current,
        settings.language,
        opening?.name
      );
      setLiveAnnouncement(summary);
      setVoiceFeedback(summary);
      void speakImmediate(summary, settings.language, true, settings.speechRate);
    };

    const repeatLastMoveAloud = () => {
      const msg = lastSpokenMoveTextRef.current || t.speech.noMovesYet;
      setLiveAnnouncement(msg);
      setVoiceFeedback(msg);
      void speakImmediate(msg, settings.language, true, settings.speechRate);
    };

    const executeParsed = (rawDisplay: string, parsed: ReturnType<typeof parseMoveTextOrSpeech>) => {
      if (!parsed) {
        setVoiceFeedback(`${t.play.voiceCouldNotParse}: "${rawDisplay}"`);
        playChessSound('error', settings.soundEnabled);
        return;
      }
      if (parsed.type === 'action') {
        if (parsed.action === 'stop_voice') {
          voiceCtrlRef.current?.stop();
          setVoiceFeedback(t.play.voiceDeactivated);
          if (settings.spokenMovesEnabled) {
            void speakImmediate(t.speech.voiceOffAnnounce, settings.language, true, settings.speechRate);
          }
        } else if (parsed.action === 'read') {
          readBoardAloud();
        } else if (parsed.action === 'read_pieces') {
          const pieceSummary = formatPiecesForSpeech(chess, settings.language);
          setLiveAnnouncement(pieceSummary);
          setVoiceFeedback(pieceSummary);
          void speakImmediate(pieceSummary, settings.language, true, settings.speechRate);
        } else if (parsed.action === 'repeat') {
          repeatLastMoveAloud();
        } else if (parsed.action === 'undo' && (mode === 'bot' || mode === 'otb') && !gameOver && moves.length > 0) {
          const c = new Chess(initialFen);
          const nextMoves = [...moves];
          nextMoves.pop();
          if (mode === 'bot' && nextMoves.length > 0) {
            const temp = new Chess(initialFen);
            for (const san of nextMoves) temp.move(san);
            if (temp.turn() !== playerColor) nextMoves.pop();
          }
          let lv: ReturnType<Chess['move']> | null = null;
          for (const san of nextMoves) lv = c.move(san);
          lastVerboseMoveRef.current = lv;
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
        setVoiceFeedback(`${t.play.voicePlayed}: ${parsed.san}`);
        setTypedMove('');
      }
    };

    const executeTextOrVoice = (raw: string) => {
      const parsed = parseMoveTextOrSpeech(raw, chess.fen());
      executeParsed(raw, parsed);
    };

    executeTranscriptsRef.current = (transcripts: string[]) => {
      const { transcript, parsed } = parseBestTranscript(transcripts, chess.fen());
      setVoiceFeedback(`"${transcript}"`);
      executeParsed(transcript, parsed);
    };

    const toggleVoiceMic = () => {
      if (voiceCtrlRef.current?.isActive()) {
        voiceCtrlRef.current.stop();
        setVoiceFeedback(t.play.voiceDeactivated);
        if (settings.spokenMovesEnabled) {
          void speakImmediate(t.speech.voiceOffAnnounce, settings.language, true, settings.speechRate);
        }
        return;
      }

      if (!voiceCtrlRef.current) {
        voiceCtrlRef.current = new ContinuousVoiceController({
          getLang: () => languageRef.current,
          onTranscripts: (transcripts) => executeTranscriptsRef.current(transcripts),
          onStateChange: (st) => setVoiceState(st),
          onError: (err) => setVoiceFeedback(err),
        });
      }
      setVoiceFeedback(`${t.play.voiceListening} ${t.play.voiceOffHint}`);
      if (settings.spokenMovesEnabled) {
        void speakImmediate(t.speech.voiceOnAnnounce, settings.language, true, settings.speechRate);
      }
      void voiceCtrlRef.current.start();
    };

    toggleVoiceMicRef.current = toggleVoiceMic;
    readBoardRef.current = readBoardAloud;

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

        {/* Sticky Board Column — no conditional banners above the board so it NEVER jumps vertically! */}
        <div className="lg:col-span-8 xl:col-span-8 lg:sticky lg:top-0 space-y-2.5">
          {/* Opponent Bar + Captured Pieces & Material Advantage */}
          <div className="flex items-center justify-between gap-2 px-1 max-w-[min(820px,calc(100vh-140px))] mx-auto w-full min-h-[36px]">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="font-display font-bold text-sm tracking-wide text-[var(--text-on-wood)] truncate">{topLabel}</span>
              {topCaptured && (
                <span className="text-xs text-[var(--text-muted-wood)] tracking-tighter">
                  {topCaptured}
                </span>
              )}
              {topAdv > 0 && (
                <span className="px-1.5 py-0.5 rounded-[4px] bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)] sah-clock font-bold text-[11px]">
                  +{topAdv}
                </span>
              )}
              {botThinking && mode === 'bot' && (
                <span className="text-[11px] px-2 py-0.5 rounded-[4px] bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)] animate-pulse">
                  {t.play.thinking}
                </span>
              )}
              {opening && <span className="hidden sm:inline font-body text-xs text-[var(--text-muted-wood)] truncate">• {opening.name}</span>}
            </div>
            <ClockWidget
              ms={topColor === 'w' ? whiteMs : blackMs}
              active={!gameOver && moves.length >= 2 && chess.turn() === topColor}
            />
          </div>

          <div className="max-w-[min(820px,calc(100vh-140px))] mx-auto w-full">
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
          <div className="flex items-center justify-between gap-2 px-1 max-w-[min(820px,calc(100vh-140px))] mx-auto w-full min-h-[36px]">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="font-display font-bold text-sm tracking-wide text-[var(--text-on-wood)] truncate">{bottomLabel}</span>
              {bottomCaptured && (
                <span className="text-xs text-[var(--text-muted-wood)] tracking-tighter">
                  {bottomCaptured}
                </span>
              )}
              {bottomAdv > 0 && (
                <span className="px-1.5 py-0.5 rounded-[4px] bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)] sah-clock font-bold text-[11px]">
                  +{bottomAdv}
                </span>
              )}
              {premoves.length > 0 && (
                <span className="text-[11px] px-2 py-0.5 rounded-[4px] bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)]">
                  {premoves.length} {t.play.premovesLabel}
                </span>
              )}
            </div>
            <ClockWidget
              ms={bottomColor === 'w' ? whiteMs : blackMs}
              active={!gameOver && moves.length >= 2 && chess.turn() === bottomColor}
            />
          </div>

          {/* Accessible Always-On Voice Control + Board Reader + Typed Move Bar */}
          {!gameOver && (settings.voiceControlEnabled || settings.spokenMovesEnabled || settings.theme === 'high-contrast') && (
            <div className="max-w-[min(820px,calc(100vh-140px))] mx-auto w-full sah-card p-3 space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleVoiceMic}
                  aria-pressed={voiceActive}
                  className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer transition ${
                    voiceActive
                      ? 'bg-red-500 text-white shadow-md shadow-red-500/30'
                      : 'sah-btn-primary'
                  }`}
                >
                  {voiceActive ? <MicOff size={14} className="animate-pulse" /> : <Mic size={14} />}
                  {voiceState === 'paused_for_speech'
                    ? t.play.voicePaused
                    : voiceActive
                      ? t.play.voiceListening
                      : t.play.voiceStart}
                </button>
                <button
                  type="button"
                  onClick={readBoardAloud}
                  className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5"
                >
                  <Volume2 size={14} /> {t.play.readBoard}
                </button>
                <button
                  type="button"
                  onClick={repeatLastMoveAloud}
                  className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5"
                >
                  <RotateCw size={13} /> {t.play.repeatMove}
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
          {/* Blunder Alert & Bot Quip placed in side panel so chessboard never jumps vertically */}
          {mode === 'bot' && blunderAlert && !gameOver && (
            <div
              className={`sah-card px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
                blunderAlert.severity === 'blunder'
                  ? 'border-[var(--danger)]'
                  : 'border-[var(--warn)]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle size={16} className={blunderAlert.severity === 'blunder' ? 'text-[var(--danger)] shrink-0' : 'text-[var(--warn)] shrink-0'} />
                <div className="leading-snug space-y-1 text-[var(--ink)]">
                  <div>
                    <strong className={`uppercase ${blunderAlert.severity === 'blunder' ? 'text-[var(--danger)]' : 'text-[var(--warn)]'}`}>{blunderAlert.severity}!</strong>{' '}
                    <span className="font-mono-num font-bold">{blunderAlert.playedSan}</span> {t.play.blunderDropped} {blunderAlert.winProbLoss}%
                    {blunderAlert.bestSan && (
                      <> · {t.play.blunderBestWas} <strong className="font-mono-num text-[var(--forest)]">{blunderAlert.bestSan}</strong>.</>
                    )}
                  </div>
                  {blunderAlert.motives && blunderAlert.motives.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {blunderAlert.motives.map((m) => (
                        <span
                          key={m}
                          className="px-1.5 py-0.5 rounded-[3px] font-display text-[9px] uppercase tracking-wider bg-[var(--parchment-alt)] border border-[var(--brass)] text-[var(--ink)]"
                        >
                          {m.replace('-', ' ')}
                        </span>
                      ))}
                    </div>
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
                  title={t.play.dismiss}
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          )}

          {botQuip && mode === 'bot' && (
            <div className="px-3.5 py-2 rounded-2xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--fg-muted)] flex items-center gap-2">
              <span>{selectedBot.avatarEmoji}</span>
              <span className="italic">"{botQuip}"</span>
            </div>
          )}

          <div className="sah-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-sm">{statusText || `${selectedTc.label} • ${selectedVariant}`}</h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  {gameOver
                    ? `${gameOver.result} — ${gameOver.reason}`
                    : `${chess.turn() === 'w' ? t.common.white : t.common.black} ${t.play.toMove}`}
                </p>
              </div>
              <button onClick={() => setMode('hub')} className="sah-btn-ghost p-2" title={t.common.back} aria-label={t.common.back}>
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
                    <Sparkles size={14} /> {t.play.gameReview}
                  </button>
                  <button
                    onClick={() => mode === 'online' ? setMode('hub') : startLocalGame(mode)}
                    className="sah-btn-ghost py-2 flex items-center justify-center gap-1.5"
                  >
                    <RotateCw size={14} /> {t.common.newGame}
                  </button>
                </div>
              </div>
            )}

            {/* Move List */}
            <div className="max-h-56 overflow-y-auto rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] p-2.5 sah-clock text-xs text-[var(--ink)] space-y-1">
              {movePairs.length === 0 ? (
                <div className="text-[var(--ink-muted)] text-center py-6 font-body">{t.play.movesAppearHere}</div>
              ) : (
                movePairs.map((p) => (
                  <div key={p.num} className="grid grid-cols-12 gap-1 px-1.5 py-0.5 rounded-[3px] hover:bg-[var(--parchment)]">
                    <span className="col-span-2 text-[var(--ink-muted)]">{p.num}.</span>
                    <span className="col-span-5 font-semibold text-[var(--ink)]">{p.w}</span>
                    <span className="col-span-5 font-semibold text-[var(--ink-muted)]">{p.b ?? ''}</span>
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
                <RotateCw size={14} /> {t.common.flip}
              </button>
              {mode === 'bot' && (
                <button
                  onClick={() => {
                    setBlunderAlertEnabled((v) => !v);
                    setBlunderAlert(null);
                  }}
                  className={`sah-btn-ghost px-3 py-2 flex items-center gap-1.5 ${blunderAlertEnabled ? 'border-amber-500/60 text-amber-400' : ''}`}
                >
                  <AlertTriangle size={13} /> {t.play.blunderAlert}: {blunderAlertEnabled ? t.common.on : t.common.off}
                </button>
              )}
              {mode === 'otb' && (
                <button
                  onClick={() => setRotateTop((r) => !r)}
                  className={`sah-btn-ghost px-3 py-2 ${rotateTop ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`}
                >
                  {t.play.rotateTop}: {rotateTop ? t.common.on : t.common.off}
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
                    let lv: ReturnType<Chess['move']> | null = null;
                    for (const san of nextMoves) lv = c.move(san);
                    lastVerboseMoveRef.current = lv;
                    setChess(c);
                    setMoves(nextMoves);
                    setBlunderAlert(null);
                  }}
                  className="sah-btn-ghost px-3 py-2"
                >
                  {t.common.undo}
                </button>
              )}
              {isOnlinePlayer && !gameOver && (
                <>
                  <button
                    onClick={() => onlineGame && getSocket().emit('game:draw-offer', { gameId: onlineGame.id })}
                    className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5"
                  >
                    <Handshake size={14} /> {drawOfferBy && drawOfferBy !== onlineColor ? t.play.acceptDraw : t.common.draw}
                  </button>
                  <button
                    onClick={() => onlineGame && getSocket().emit('game:resign', { gameId: onlineGame.id })}
                    className="sah-btn-ghost px-3 py-2 text-[var(--danger)] flex items-center gap-1.5"
                  >
                    <Flag size={14} /> {t.common.resign}
                  </button>
                </>
              )}
              {(mode === 'bot' || mode === 'otb') && !gameOver && (
                <button
                  onClick={() => {
                    const losingColor = mode === 'bot' ? playerColor : chess.turn();
                    finishLocalGame(
                      chess,
                      losingColor === 'w' ? '0-1' : '1-0',
                      losingColor === 'w' ? 'White resigned' : 'Black resigned',
                      moves
                    );
                  }}
                  className="sah-btn px-3 py-2 text-[var(--danger)] flex items-center gap-1.5"
                >
                  <Flag size={14} /> {t.common.resign}
                </button>
              )}
            </div>
          </div>

          {/* Online Chat */}
          {mode === 'online' && onlineGame && (
            <div className="sah-card p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">{t.play.gameChat}</h3>
              <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs pr-1">
                {chatMessages.length === 0 && (
                  <p className="text-[var(--fg-muted)]">{t.play.sayGoodLuck}</p>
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
                  placeholder={t.play.typeMessage}
                  className="sah-input flex-1 px-3 py-1.5 text-xs"
                />
                <button type="submit" className="sah-btn-primary px-3 py-1.5 text-xs">{t.common.send}</button>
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wider uppercase text-[var(--text-on-wood)]">{t.play.title}</h1>
          <p className="font-body text-sm text-[var(--text-muted-wood)] mt-0.5">{t.play.subtitle}</p>
        </div>
        {/* Variant Selector */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {VARIANTS.filter((v) => v.playableV1).map((v) => (
            <button
              key={v.id}
              onClick={() => setSelectedVariant(v.id)}
              className={`px-3 py-2 min-h-[36px] transition cursor-pointer ${
                selectedVariant === v.id ? 'sah-btn-active' : 'sah-btn'
              }`}
            >
              {v.id === 'standard' ? t.play.standard : v.id === 'odds' ? t.play.odds : v.shortName}
            </button>
          ))}
        </div>
      </div>

      {selectedVariant === 'odds' && (
        <div className="sah-card p-3.5 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-display font-bold uppercase tracking-wider text-[var(--forest)] mr-1">{t.play.handicap}</span>
          {ODDS_OPTIONS.map((o) => (
            <button
              key={o.id}
              onClick={() => setOddsHandicap(o.id)}
              className={`px-2.5 py-1.5 min-h-[34px] cursor-pointer ${
                oddsHandicap === o.id ? 'sah-btn-active' : 'sah-btn'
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
          <h2 className="font-display text-xs font-bold uppercase tracking-widest text-[var(--text-muted-wood)]">{t.play.quickPair}</h2>
          {queueing && (
            <button
              onClick={() => { getSocket().emit('queue:leave'); setQueueing(false); }}
              className="sah-btn px-2.5 py-1 text-xs text-[var(--danger)] font-medium cursor-pointer"
            >
              {t.play.cancelSearch}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {PRESET_TIME_CONTROLS.map((tc) => {
            const tcName =
              tc.timeClass === 'bullet' || tc.timeClass === 'ultrabullet'
                ? t.play.bullet
                : tc.timeClass === 'blitz'
                  ? t.play.blitz
                  : tc.timeClass === 'rapid'
                    ? t.play.rapid
                    : tc.timeClass === 'classical'
                      ? t.play.classical
                      : tc.timeClass;
            return (
              <button
                key={tc.label}
                onClick={() => { setCustomTcOpen(false); joinQuickPair(tc); }}
                className={`p-3.5 text-center transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                  selectedTc.label === tc.label && !customTcOpen ? 'sah-btn-active' : 'sah-btn'
                }`}
              >
                <span className="sah-clock text-lg font-extrabold">{tc.label}</span>
                <span className="font-body text-[11px] capitalize opacity-80">{tcName}</span>
              </button>
            );
          })}
          <button
            onClick={() => setCustomTcOpen((open) => !open)}
            className={`p-3.5 text-center transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
              customTcOpen || !PRESET_TIME_CONTROLS.some((p) => p.label === selectedTc.label) ? 'sah-btn-active' : 'sah-btn'
            }`}
          >
            <span className="sah-clock text-lg font-extrabold">
              {PRESET_TIME_CONTROLS.some((p) => p.label === selectedTc.label)
                ? t.play.custom
                : selectedTc.label}
            </span>
            <span className="font-body text-[11px] capitalize opacity-80">
              {PRESET_TIME_CONTROLS.some((p) => p.label === selectedTc.label)
                ? t.play.custom
                : selectedTc.timeClass === 'bullet' || selectedTc.timeClass === 'ultrabullet'
                  ? t.play.bullet
                  : selectedTc.timeClass === 'blitz'
                    ? t.play.blitz
                    : selectedTc.timeClass === 'rapid'
                      ? t.play.rapid
                      : selectedTc.timeClass === 'classical'
                        ? t.play.classical
                        : selectedTc.timeClass}
            </span>
          </button>
        </div>

        {customTcOpen && (
          <div className="sah-card p-4 flex flex-col sm:flex-row sm:items-end gap-3 justify-between">
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-xs font-display font-bold uppercase tracking-wider text-[var(--ink)]">
                {t.play.minutes}
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 1)))}
                  className="sah-input w-24 px-2.5 py-1.5 text-sm sah-clock"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-display font-bold uppercase tracking-wider text-[var(--ink)]">
                {t.play.incrementSec}
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={customIncrement}
                  onChange={(e) => setCustomIncrement(Math.max(0, Math.min(60, Number(e.target.value) || 0)))}
                  className="sah-input w-24 px-2.5 py-1.5 text-sm sah-clock"
                />
              </label>
              <div className="text-xs font-body text-[var(--ink)] opacity-80 pb-2">
                {(() => {
                  const est = customMinutes * 60 + 40 * customIncrement;
                  const cls = est < 180 ? t.play.bullet : est < 480 ? t.play.blitz : est < 1500 ? t.play.rapid : t.play.classical;
                  return `${customMinutes}+${customIncrement} • ${cls}`;
                })()}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const mins = Math.max(1, Math.min(180, Math.round(customMinutes)));
                  const inc = Math.max(0, Math.min(60, Math.round(customIncrement)));
                  const est = mins * 60 + 40 * inc;
                  const timeClass = est < 180 ? 'bullet' : est < 480 ? 'blitz' : est < 1500 ? 'rapid' : 'classical';
                  const customTc: TimeControl = {
                    label: `${mins}+${inc}`,
                    timeClass,
                    initialMs: mins * 60_000,
                    incrementMs: inc * 1_000,
                  };
                  setCustomTcOpen(false);
                  joinQuickPair(customTc);
                }}
                className="sah-btn-active px-4 py-2 text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
              >
                {t.common.start} {customMinutes}+{customIncrement}
              </button>
              <button
                onClick={() => setCustomTcOpen(false)}
                className="sah-btn px-3 py-2 text-xs cursor-pointer"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}

        {queueing && (
          <div className="sah-card p-3.5 flex items-center justify-between border-[var(--accent)] text-sm">
            <span className="flex items-center gap-2.5">
              <Search size={16} className="text-[var(--accent)] animate-pulse" />
              {t.play.searchingOpponent} <strong>{selectedTc.label}</strong> ({selectedVariant})
            </span>
            <span className="text-xs text-[var(--fg-muted)]">{t.play.openSecondTab}</span>
          </div>
        )}
      </section>

      {/* Main Action Modes */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition space-y-2 border-[var(--forest)]/45 flex flex-col justify-between">
          <button
            type="button"
            onClick={() => setBotPanelOpen(true)}
            className="text-left space-y-2 cursor-pointer w-full"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--forest)]/15 text-[var(--forest)] flex items-center justify-center">
              <Bot size={20} />
            </div>
            <h3 className="font-bold text-base">{t.play.playBots}</h3>
            <p className="text-xs text-[var(--fg-muted)]">{t.play.playBotsDesc}</p>
          </button>
          {savedBotGame && (
            <button
              type="button"
              onClick={resumeBotGame}
              className="sah-btn-active w-full py-2 min-h-[36px] text-xs flex items-center justify-center gap-1.5 cursor-pointer mt-2"
            >
              <RotateCw size={13} /> {t.play.resume} ({savedBotGame.moves.length} {t.common.moves.toLowerCase()})
            </button>
          )}
        </div>

        <button
          onClick={() => startLocalGame('otb')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-700/15 text-sky-800 flex items-center justify-center">
            <Users size={20} />
          </div>
          <h3 className="font-bold text-base">{t.play.playOtb}</h3>
          <p className="text-xs text-[var(--fg-muted)]">{t.play.playOtbDesc}</p>
        </button>

        <button
          onClick={() => setMode('clock')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-700/15 text-[var(--warn)] flex items-center justify-center">
            <Clock size={20} />
          </div>
          <h3 className="font-bold text-base">{t.play.otbClock}</h3>
          <p className="text-xs text-[var(--fg-muted)]">{t.play.otbClockDesc}</p>
        </button>

        <button
          onClick={() => setMode('tournaments')}
          className="sah-card p-5 text-left hover:bg-[var(--card-hover)] transition cursor-pointer space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-orange-700/15 text-orange-800 flex items-center justify-center">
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
                  <p className="text-xs text-[var(--forest)] font-semibold">{t.play.stockfishOffline}</p>
                </div>
                <button
                  onClick={() => setBotPanelOpen(false)}
                  className="sah-btn-ghost p-2"
                  aria-label={t.common.close}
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
                      <div className="font-bold text-sm">{t.play.lvl} {l.level}</div>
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
            <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elev)] space-y-2">
              {savedBotGame && (
                <button
                  type="button"
                  onClick={resumeBotGame}
                  className="sah-btn w-full py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCw size={15} /> Resume Game ({savedBotGame.moves.length} moves)
                </button>
              )}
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
          <h3 className="font-bold text-sm flex items-center gap-2"><Link2 size={16} className="text-[var(--accent)]" /> {t.play.challengeTitle}</h3>
          <p className="text-xs text-[var(--fg-muted)]">
            {challengeCode ? t.play.waitingFriend : t.play.createInviteDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button onClick={createChallengeLink} className="sah-btn-primary px-4 py-2">
            {challengeCode ? t.play.newLink : t.play.createLink}
          </button>
          {challengeCode && (
            <>
              <button
                onClick={shareOrCopyChallenge}
                className="sah-btn-ghost px-3 py-2 flex items-center gap-1.5 font-mono-num border-[var(--accent)] text-[var(--accent)]"
                title={t.play.shareCode}
              >
                {typeof navigator !== 'undefined' && 'share' in navigator ? <Share2 size={13} /> : <Copy size={13} />}
                {linkCopied ? t.play.copied : `${t.play.shareCode}: ${challengeCode}`}
              </button>
              <button
                onClick={() => setChallengeCode(null)}
                className="sah-btn-ghost p-2 text-[var(--fg-muted)]"
                title={t.common.cancel}
              >
                <X size={13} />
              </button>
            </>
          )}
          <input
            placeholder={t.play.enterCode}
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
            {t.play.join}
          </button>
        </div>
      </section>
      {onlineError && <p className="text-xs text-[var(--danger)]">{onlineError}</p>}
    </div>
  );
};
