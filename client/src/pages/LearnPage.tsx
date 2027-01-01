import React, { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { BookOpen, Compass, Crosshair, GraduationCap, Lightbulb, Play, Plus, RotateCw, Search, Shuffle, Swords, Target, CheckCircle2, Sparkles, Trophy, Users } from 'lucide-react';
import {
  BUNDLED_LESSONS,
  BUNDLED_OPENINGS,
  STANDARD_FEN,
  detectOpening,
  getNextBookMoves,
  type OpeningEntry,
  type OpeningFamily,
  type StudyItem,
} from '@sah/shared';
import lichessOpeningsRaw from '../data/lichess-openings.json';
import studiesSeedRaw from '../data/studies-seed.json';
import endgamesSeedRaw from '../data/endgames-seed.json';
import masterGamesSeedRaw from '../data/master-games-seed.json';
import { ChessBoard } from '../components/ChessBoard';
import { apiFetch } from '../lib/api';
import { getPack } from '../lib/i18n';
import { useApp } from '../lib/store';
import { playChessSound } from '../lib/audio';
import { triggerHaptic } from '../lib/haptics';
import { useBoardShortcuts } from '../lib/useBoardShortcuts';
import {
  FEATURED_PLAYERS,
  fetchChessComRecentGames,
  fetchLichessRecentGames,
  type ExternalGameSummary,
} from '../lib/externalPlayers';

type LearnSubTab = 'lessons' | 'trainer' | 'studies' | 'explorer' | 'coords' | 'endgames';

interface RawLichessOpening {
  eco: string;
  name: string;
  pgn: string;
}

interface EndgameDrillItem {
  id: string;
  title: string;
  category: string;
  difficulty: string;
  goal: string;
  fen: string;
  description: string;
}

interface MasterGameSeed {
  id: string;
  title: string;
  white: string;
  black: string;
  year: number;
  eco: string;
  result: string;
  description: string;
  pgn: string;
  annotations?: Record<string, string | undefined>;
}

const MASTER_CLASSICS_STUDIES: StudyItem[] = (masterGamesSeedRaw as unknown as MasterGameSeed[]).map((g) => {
  const noteLines = [g.description];
  if (g.annotations) {
    for (const [moveNum, text] of Object.entries(g.annotations)) {
      if (text) noteLines.push(`Move ${moveNum}: ${text}`);
    }
  }
  return {
    id: g.id,
    title: `★ ${g.title}`,
    description: `${g.white} vs ${g.black} (${g.year}) • ${g.eco} • ${g.result}`,
    ownerId: 'master-classic',
    ownerName: `${g.white} vs ${g.black}`,
    isPublic: true,
    tags: ['master-classic', g.eco],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    chapters: [
      {
        id: `${g.id}-ch1`,
        studyId: g.id,
        title: `${g.eco} • ${g.result}`,
        fen: STANDARD_FEN,
        pgn: g.pgn,
        notes: noteLines.join('\n'),
        order: 0,
      },
    ],
  };
});

function parsePgnMoves(pgn: string): string[] {
  return pgn
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\d+\.(\.\.)?/g, ' ')
    .replace(/\s+(1-0|0-1|1\/2-1\/2|\*)\s*$/g, ' ')
    .split(/\s+/)
    .map((m) => m.trim())
    .filter((m) => m && !m.startsWith('$'));
}

function inferFamily(name: string, moves: string[]): OpeningFamily {
  const lower = name.toLowerCase();
  if (lower.includes('sicilian')) return 'Sicilian';
  if (lower.includes('gambit')) return 'Gambits';
  if (moves[0] === 'e4') return '1.e4';
  if (moves[0] === 'd4') return '1.d4';
  return 'Flank';
}

const SEEDED_STUDIES: StudyItem[] = [...(studiesSeedRaw as StudyItem[]), ...MASTER_CLASSICS_STUDIES];
const VALID_ENDGAME_DRILLS: EndgameDrillItem[] = (endgamesSeedRaw as EndgameDrillItem[]).filter((eg) => {
  try {
    new Chess(eg.fen);
    return true;
  } catch {
    return false;
  }
});

const LICHESS_OPENINGS: OpeningEntry[] = (() => {
  const map = new Map<string, OpeningEntry>();
  for (const o of BUNDLED_OPENINGS) {
    if (o.moves.length >= 1) map.set(`${o.eco}|${o.name}`, o);
  }
  for (const raw of lichessOpeningsRaw as RawLichessOpening[]) {
    const key = `${raw.eco}|${raw.name}`;
    if (map.has(key)) continue;
    const moves = parsePgnMoves(raw.pgn);
    if (moves.length >= 2) {
      map.set(key, {
        eco: raw.eco,
        name: raw.name,
        moves,
        description: `ECO ${raw.eco} • ${raw.pgn}`,
        family: inferFamily(raw.name, moves),
      });
    }
  }
  return Array.from(map.values());
})();

function buildOpeningExplanation(entry: OpeningEntry): {
  summary: string;
  whitePlan: string;
  blackPlan: string;
  character: string;
  parentRef?: string;
} {
  const familyKey = entry.name.split(':')[0].trim().toLowerCase();
  const parentMatch = BUNDLED_OPENINGS.find(
    (b) =>
      b.eco === entry.eco ||
      b.name.toLowerCase() === entry.name.toLowerCase() ||
      b.name.toLowerCase() === familyKey
  );

  const lower = entry.name.toLowerCase();
  const moves = entry.moves;
  const isGambit = lower.includes('gambit');
  const isFianchetto = moves.includes('g3') || moves.includes('g6') || moves.includes('b3') || moves.includes('b6');
  const hasOppositeCastle = moves.includes('O-O-O') || lower.includes('yugoslav') || lower.includes('english attack');
  const firstMove = moves[0] || '';

  const character = isGambit
    ? 'Sharp tactical gambit — prioritizes initiative and rapid piece activity over material.'
    : hasOppositeCastle
      ? 'Opposite-side castling battle — speed of attack and pawn storms are decisive.'
      : isFianchetto
        ? 'Hypermodern / fianchetto structure — contests the center from the long diagonal.'
        : firstMove === 'e4'
          ? 'Open / semi-open game — rapid development, central tension, and tactical motifs.'
          : firstMove === 'd4'
            ? 'Closed / positional game — long-term pawn structure, space, and minority/central breaks.'
            : 'Flank / flexible opening — transposes easily and fights for the center indirectly.';

  const summary =
    entry.description && !entry.description.startsWith('ECO ')
      ? entry.description
      : parentMatch?.description
        ? `${parentMatch.description} (Variation: ${entry.name}, ECO ${entry.eco})`
        : `${entry.name} (${entry.eco}) is part of the ${entry.family} repertoire. ${character}`;

  const whitePlan = isGambit
    ? 'Accelerate development, open lines toward the enemy king, and punish slow replies.'
    : firstMove === 'e4'
      ? 'Fight for central control on d4/e5, castle swiftly, and activate rooks on open files.'
      : 'Maintain central space, coordinate minor pieces behind pawns, and time a central pawn break.';

  const blackPlan = isGambit
    ? 'Either consolidate the extra material carefully or return it at the right moment for a clean equalizer.'
    : lower.includes('sicilian')
      ? 'Counterattack on the c-file and queenside while keeping the ...d5 or ...e5 break ready.'
      : 'Complete development smoothly, challenge White’s center with timely pawn breaks, and secure the king.';

  return {
    summary,
    whitePlan,
    blackPlan,
    character,
    parentRef: parentMatch && parentMatch.name !== entry.name ? parentMatch.name : undefined,
  };
}

const TRAINABLE_OPENINGS: OpeningEntry[] = LICHESS_OPENINGS;
const OPENING_FAMILIES: Array<'All' | OpeningFamily> = ['All', 'Sicilian', '1.e4', '1.d4', 'Gambits', 'Flank'];
const QUICK_LETTERS = ['All', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'V', 'Y', 'Z'];

export const LearnPage: React.FC<{ mode?: 'learn' | 'openings' }> = ({ mode = 'learn' }) => {
  const { user, settings, openInAnalyze, openInPlay, pendingStudy, clearPendingStudy, setShowAuthModal } = useApp();
  const t = getPack(settings.language);
  const [sub, setSub] = useState<LearnSubTab>(mode === 'openings' ? 'trainer' : 'lessons');

  // Lessons state
  const [courseIdx, setCourseIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [lessonChess, setLessonChess] = useState(() => new Chess(BUNDLED_LESSONS[0].steps[0].fen));
  const [lessonMsg, setLessonMsg] = useState('');
  const [lessonDone, setLessonDone] = useState(false);

  // Opening Trainer (from Move 1) state
  const [trainerIdx, setTrainerIdx] = useState(2); // Sicilian Dragon: Yugoslav Attack default
  const [trainerSide, setTrainerSide] = useState<'w' | 'b'>('w');
  const [trainerChess, setTrainerChess] = useState(() => new Chess(STANDARD_FEN));
  const [trainerPly, setTrainerPly] = useState(0);
  const [trainerMistakes, setTrainerMistakes] = useState(0);
  const [trainerStreak, setTrainerStreak] = useState(0);
  const [trainerDone, setTrainerDone] = useState(false);
  const [trainerMsg, setTrainerMsg] = useState('Play move 1 from the starting position.');
  const [trainerHint, setTrainerHint] = useState<{ from: Square; to: Square } | null>(null);
  const [trainerLastMove, setTrainerLastMove] = useState<{ from: string; to: string } | null>(null);
  const [openingQuery, setOpeningQuery] = useState('');
  const [openingFamily, setOpeningFamily] = useState<'All' | OpeningFamily>('All');

  const trainerOpening = TRAINABLE_OPENINGS[trainerIdx] ?? TRAINABLE_OPENINGS[0];

  const filteredOpenings = useMemo(() => {
    const q = openingQuery.trim().toLowerCase();
    return TRAINABLE_OPENINGS.map((entry, idx) => ({ entry, idx })).filter(({ entry }) => {
      if (openingFamily !== 'All' && entry.family !== openingFamily) return false;
      if (!q) return true;
      if (q.length === 1) {
        const words = entry.name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
        return (
          entry.name.toLowerCase().startsWith(q) ||
          entry.eco.toLowerCase().startsWith(q) ||
          words.some((w) => w.startsWith(q))
        );
      }
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.eco.toLowerCase().includes(q) ||
        entry.moves.join(' ').toLowerCase().includes(q)
      );
    });
  }, [openingQuery, openingFamily]);

  // Studies state
  const [studies, setStudies] = useState<StudyItem[]>(SEEDED_STUDIES);
  const [activeStudy, setActiveStudy] = useState<StudyItem | null>(SEEDED_STUDIES[0] ?? null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [studyPly, setStudyPly] = useState(0);
  const [pgnImportText, setPgnImportText] = useState('');
  const [newStudyTitle, setNewStudyTitle] = useState('');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [chapterNotes, setChapterNotes] = useState(SEEDED_STUDIES[0]?.chapters[0]?.notes || '');
  const [studyMsg, setStudyMsg] = useState('');
  const [studyOrient, setStudyOrient] = useState<'w' | 'b'>('w');
  const [guessMode, setGuessMode] = useState(false);
  const [guessHits, setGuessHits] = useState(0);
  const [guessAttempts, setGuessAttempts] = useState(0);
  const [guessMsg, setGuessMsg] = useState('');

  // Modern Players Browser state (Chess.com + Lichess)
  const [proSource, setProSource] = useState<'chesscom' | 'lichess'>('chesscom');
  const [proUsername, setProUsername] = useState('MagnusCarlsen');
  const [proGames, setProGames] = useState<ExternalGameSummary[]>([]);
  const [proLoading, setProLoading] = useState(false);
  const [proError, setProError] = useState('');

  // Opening Explorer state (uses ALL ~3,900+ merged openings)
  const [expChess, setExpChess] = useState(() => new Chess());
  const [expMoves, setExpMoves] = useState<string[]>([]);
  const [expQuery, setExpQuery] = useState('');
  const [selectedExpOpening, setSelectedExpOpening] = useState<OpeningEntry | null>(TRAINABLE_OPENINGS[2] ?? TRAINABLE_OPENINGS[0]);
  const [lichessBook, setLichessBook] = useState<Array<{ san: string; white: number; draws: number; black: number }>>([]);
  const [liveSync, setLiveSync] = useState(false);

  const loadOpeningInExplorer = (entry: OpeningEntry) => {
    const c = new Chess();
    const played: string[] = [];
    for (const san of entry.moves) {
      const m = c.move(san);
      if (!m) break;
      played.push(m.san);
    }
    setExpChess(c);
    setExpMoves(played);
    setSelectedExpOpening(entry);
  };

  const filteredExplorerOpenings = useMemo(() => {
    const q = expQuery.trim().toLowerCase();
    if (!q) return TRAINABLE_OPENINGS;
    return TRAINABLE_OPENINGS.filter((entry) => {
      if (q.length === 1) {
        const words = entry.name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
        return (
          entry.name.toLowerCase().startsWith(q) ||
          entry.eco.toLowerCase().startsWith(q) ||
          words.some((w) => w.startsWith(q))
        );
      }
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.eco.toLowerCase().includes(q) ||
        entry.moves.join(' ').toLowerCase().includes(q)
      );
    });
  }, [expQuery]);

  // Coordinates Trainer state
  const [coordTarget, setCoordTarget] = useState('e4');
  const [coordScore, setCoordScore] = useState(0);
  const [coordAttempts, setCoordAttempts] = useState(0);
  const [coordDuration, setCoordDuration] = useState<30 | 60>(30);
  const [coordTime, setCoordTime] = useState(30);
  const [coordShowCoords, setCoordShowCoords] = useState(false);
  const [coordActive, setCoordActive] = useState(false);
  const [coordOrient, setCoordOrient] = useState<'w' | 'b'>('w');
  const [coordFlash, setCoordFlash] = useState<Record<string, string>>({});
  const [coordBest30, setCoordBest30] = useState<number>(() => {
    try { return Number(localStorage.getItem('sah_coord_best_30') || '0') || 0; } catch { return 0; }
  });
  const [coordBest60, setCoordBest60] = useState<number>(() => {
    try { return Number(localStorage.getItem('sah_coord_best_60') || '0') || 0; } catch { return 0; }
  });

  const currentCourse = BUNDLED_LESSONS[courseIdx];
  const currentStep = currentCourse.steps[stepIdx];

  useEffect(() => {
    setLessonChess(new Chess(currentStep.fen));
    setLessonMsg('');
    setLessonDone(false);
  }, [currentStep]);

  const resetTrainer = useMemo(() => {
    return (nextIdx = trainerIdx, nextSide: 'w' | 'b' = trainerSide) => {
      const opening = TRAINABLE_OPENINGS[nextIdx] ?? TRAINABLE_OPENINGS[0];
      setTrainerIdx(nextIdx);
      setTrainerSide(nextSide);
      setTrainerChess(new Chess(STANDARD_FEN));
      setTrainerPly(0);
      setTrainerMistakes(0);
      setTrainerDone(false);
      setTrainerHint(null);
      setTrainerLastMove(null);
      setTrainerMsg(
        nextSide === 'w'
          ? `Start ${opening.name} from move 1 as White.`
          : `Opponent will play move 1 — respond for Black in ${opening.name}.`
      );
    };
  }, [trainerIdx, trainerSide]);

  // Auto-play opponent's theory move in Opening Trainer (starting right from move 1 when playing Black)
  useEffect(() => {
    if (sub !== 'trainer' || trainerDone) return;
    if (trainerPly >= trainerOpening.moves.length) {
      setTrainerDone(true);
      return;
    }
    if (trainerChess.turn() === trainerSide) return;

    const timer = setTimeout(() => {
      const expectedSan = trainerOpening.moves[trainerPly];
      const next = new Chess(trainerChess.fen());
      const m = next.move(expectedSan);
      if (!m) return;
      const nextPly = trainerPly + 1;
      setTrainerChess(next);
      setTrainerPly(nextPly);
      setTrainerLastMove({ from: m.from, to: m.to });
      setTrainerHint(null);
      playChessSound(m.captured ? 'capture' : 'move', settings.soundEnabled);
      if (nextPly >= trainerOpening.moves.length) {
        setTrainerDone(true);
        setTrainerStreak((s) => s + 1);
        setTrainerMsg(`Line complete! You nailed ${trainerOpening.name}.`);
        playChessSound('end', settings.soundEnabled);
      } else {
        setTrainerMsg(`Opponent played ${m.san}. Find your reply (ply ${nextPly + 1}/${trainerOpening.moves.length}).`);
      }
    }, 340);

    return () => clearTimeout(timer);
  }, [sub, trainerDone, trainerPly, trainerOpening, trainerChess, trainerSide, settings.soundEnabled]);

  const handleTrainerMove = (mv: { from: Square; to: Square; promotion?: string }) => {
    if (trainerDone || trainerPly >= trainerOpening.moves.length) return false;
    if (trainerChess.turn() !== trainerSide) return false;

    const expectedSan = trainerOpening.moves[trainerPly];
    const next = new Chess(trainerChess.fen());
    let res;
    try {
      res = next.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
    } catch {
      return false;
    }
    if (!res) return false;

    if (res.san === expectedSan) {
      const nextPly = trainerPly + 1;
      setTrainerChess(next);
      setTrainerPly(nextPly);
      setTrainerLastMove({ from: res.from, to: res.to });
      setTrainerHint(null);
      if (nextPly >= trainerOpening.moves.length) {
        setTrainerDone(true);
        setTrainerStreak((s) => s + 1);
        setTrainerMsg(`Line complete! You mastered ${trainerOpening.name}.`);
        playChessSound('end', settings.soundEnabled);
      } else {
        setTrainerMsg(`Correct: ${res.san}! Watching opponent’s theory reply…`);
        playChessSound(res.captured ? 'capture' : 'move', settings.soundEnabled);
      }
      return true;
    }

    setTrainerMistakes((m) => m + 1);
    setTrainerStreak(0);
    setTrainerMsg(`Played ${res.san}, expected book move for ${trainerOpening.name}. Try again or tap Hint.`);
    playChessSound('error', settings.soundEnabled);
    return false;
  };

  const showTrainerHint = () => {
    if (trainerDone || trainerPly >= trainerOpening.moves.length) return;
    const expectedSan = trainerOpening.moves[trainerPly];
    const probe = new Chess(trainerChess.fen());
    const m = probe.move(expectedSan);
    if (m) {
      setTrainerHint({ from: m.from as Square, to: m.to as Square });
      setTrainerMsg(`Hint: try moving from ${m.from} to ${m.to} (${m.san}).`);
    }
  };

  const loadStudies = async () => {
    try {
      const data = await apiFetch<{ studies: StudyItem[] }>('/api/learn/studies');
      const merged = [...SEEDED_STUDIES, ...(data.studies || []).filter((s) => !SEEDED_STUDIES.some((seed) => seed.id === s.id))];
      setStudies(merged);
      if (merged.length && !activeStudy) {
        setActiveStudy(merged[0]);
        setChapterNotes(merged[0].chapters[0]?.notes || '');
        setStudyPly(0);
      }
    } catch {
      // keep seeded studies offline
      setStudies((prev) => (prev.length ? prev : SEEDED_STUDIES));
    }
  };

  useEffect(() => {
    if (sub === 'studies') loadStudies();
  }, [sub]);

  // Load study/PGN sent from Buffer Drawer or Lichess Live TV
  useEffect(() => {
    if (!pendingStudy) return;
    const pgnText = pendingStudy.pgn || '';
    const startFen = pendingStudy.fen || STANDARD_FEN;
    const studyId = `ext-${Date.now()}`;
    const imported: StudyItem = {
      id: studyId,
      title: pendingStudy.title,
      description: 'Imported from Buffer / Live TV',
      ownerId: user?.id || 'local',
      ownerName: user?.displayName || 'You',
      isPublic: false,
      tags: ['imported'],
      chapters: [
        {
          id: `${studyId}-ch1`,
          studyId,
          title: 'Main Line',
          fen: startFen,
          pgn: pgnText,
          notes: pendingStudy.notes || '',
          order: 0,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setStudies((prev) => [imported, ...prev]);
    setActiveStudy(imported);
    setActiveChapterIdx(0);
    setStudyPly(0);
    setChapterNotes(pendingStudy.notes || '');
    setGuessMode(false);
    setSub('studies');
    clearPendingStudy();
  }, [pendingStudy, clearPendingStudy, user]);

  const loadProPlayerGames = async (source: 'chesscom' | 'lichess', username: string) => {
    setProSource(source);
    setProUsername(username);
    setProLoading(true);
    setProError('');
    try {
      const games =
        source === 'chesscom'
          ? await fetchChessComRecentGames(username, 12)
          : await fetchLichessRecentGames(username, 12);
      setProGames(games);
      if (games.length === 0) setProError('No recent games found for this player.');
    } catch (err) {
      setProGames([]);
      setProError(err instanceof Error ? err.message : 'Failed to fetch games.');
    } finally {
      setProLoading(false);
    }
  };

  useEffect(() => {
    if (sub !== 'explorer' || !liveSync) return;
    const fen = expChess.fen();
    const timer = setTimeout(() => {
      fetch(`https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(fen)}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
        .then((d) => {
          const moves = Array.isArray(d?.moves)
            ? d.moves.slice(0, 8).map((m: { san: string; white: number; draws: number; black: number }) => ({
                san: m.san,
                white: Number(m.white) || 0,
                draws: Number(m.draws) || 0,
                black: Number(m.black) || 0,
              }))
            : [];
          setLichessBook(moves);
        })
        .catch(() => {
          apiFetch<{ lichessMoves: Array<{ san: string; white: number; draws: number; black: number }> }>(
            `/api/learn/explorer?fen=${encodeURIComponent(fen)}&moves=${encodeURIComponent(expMoves.join(','))}&live=true`
          )
            .then((d) => setLichessBook(d.lichessMoves || []))
            .catch(() => setLichessBook([]));
        });
    }, 350);
    return () => clearTimeout(timer);
  }, [sub, liveSync, expChess, expMoves]);

  // Coords timer + persist best score per duration
  useEffect(() => {
    if (!coordActive) return;
    if (coordTime <= 0) {
      setCoordActive(false);
      playChessSound('end', settings.soundEnabled);
      triggerHaptic('success', settings.hapticsEnabled);
      if (coordDuration === 30) {
        setCoordBest30((prev) => {
          if (coordScore > prev) {
            try { localStorage.setItem('sah_coord_best_30', String(coordScore)); } catch { /* ignore */ }
            return coordScore;
          }
          return prev;
        });
      } else {
        setCoordBest60((prev) => {
          if (coordScore > prev) {
            try { localStorage.setItem('sah_coord_best_60', String(coordScore)); } catch { /* ignore */ }
            return coordScore;
          }
          return prev;
        });
      }
      return;
    }
    const id = setInterval(() => setCoordTime((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [coordActive, coordTime, coordDuration, coordScore, settings.soundEnabled, settings.hapticsEnabled]);

  const randomSquare = () => {
    const f = 'abcdefgh'[Math.floor(Math.random() * 8)];
    const r = '12345678'[Math.floor(Math.random() * 8)];
    return `${f}${r}`;
  };

  const handleLessonMove = (mv: { from: Square; to: Square; promotion?: string }) => {
    const next = new Chess(lessonChess.fen());
    const res = next.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
    if (!res) return false;
    const uci = `${mv.from}${mv.to}${mv.promotion || ''}`;
    if (!currentStep.expectedUci || uci.startsWith(currentStep.expectedUci)) {
      setLessonChess(next);
      setLessonDone(true);
      setLessonMsg('Great move! Step complete.');
      playChessSound('check', settings.soundEnabled);
      return true;
    }
    setLessonMsg(`Not quite — try again. Hint: ${currentStep.hint}`);
    playChessSound('error', settings.soundEnabled);
    return false;
  };

  const createStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { setShowAuthModal(true); return; }
    if (!newStudyTitle.trim()) return;
    try {
      const res = await apiFetch<{ study: StudyItem }>('/api/learn/studies', {
        method: 'POST',
        body: JSON.stringify({ title: newStudyTitle.trim(), description: 'Custom Sah study', isPublic: true }),
      });
      setNewStudyTitle('');
      await loadStudies();
      setActiveStudy(res.study);
      setActiveChapterIdx(0);
      setStudyMsg('Study created!');
    } catch (err) {
      setStudyMsg(err instanceof Error ? err.message : 'Failed to create study');
    }
  };

  const addChapter = async () => {
    if (!user || !activeStudy || !newChapterTitle.trim()) return;
    try {
      await apiFetch(`/api/learn/studies/${activeStudy.id}/chapters`, {
        method: 'POST',
        body: JSON.stringify({ title: newChapterTitle.trim(), fen: STANDARD_FEN, notes: '' }),
      });
      setNewChapterTitle('');
      await loadStudies();
      setStudyMsg('Chapter added!');
    } catch (err) {
      setStudyMsg(err instanceof Error ? err.message : 'Could not add chapter');
    }
  };

  const activeChapter = activeStudy?.chapters[activeChapterIdx];
  const activeChapterMoves = useMemo(
    () => (activeChapter?.pgn ? parsePgnMoves(activeChapter.pgn) : []),
    [activeChapter?.pgn]
  );
  const activeChapterFen = useMemo(() => {
    if (!activeChapter) return STANDARD_FEN;
    const c = new Chess(activeChapter.fen || STANDARD_FEN);
    for (let i = 0; i < Math.min(studyPly, activeChapterMoves.length); i++) {
      try {
        c.move(activeChapterMoves[i]);
      } catch {
        break;
      }
    }
    return c.fen();
  }, [activeChapter, activeChapterMoves, studyPly]);

  useBoardShortcuts({
    enabled: sub === 'studies',
    onPrev: () => { setStudyPly((p) => Math.max(0, p - 1)); setGuessMsg(''); },
    onNext: () => { setStudyPly((p) => Math.min(activeChapterMoves.length, p + 1)); setGuessMsg(''); },
    onStart: () => { setStudyPly(0); setGuessMsg(''); },
    onEnd: () => { setStudyPly(activeChapterMoves.length); setGuessMsg(''); },
    onFlip: () => setStudyOrient((o) => (o === 'w' ? 'b' : 'w')),
  });

  const handleStudyGuessMove = (mv: { from: Square; to: Square; promotion?: string }) => {
    if (!guessMode) return false;
    const expectedSan = activeChapterMoves[studyPly];
    if (!expectedSan) return false;
    const c = new Chess(activeChapterFen);
    const played = c.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
    if (!played) return false;
    setGuessAttempts((a) => a + 1);
    if (played.san === expectedSan) {
      setGuessHits((h) => h + 1);
      setStudyPly((p) => p + 1);
      setGuessMsg(`✓ Exact GM move: ${expectedSan}!`);
      playChessSound('check', settings.soundEnabled);
      triggerHaptic('success', settings.hapticsEnabled);
      return true;
    }
    setGuessMsg(`✕ Played ${played.san} — try finding the master's move!`);
    playChessSound('error', settings.soundEnabled);
    triggerHaptic('error', settings.hapticsEnabled);
    return false;
  };
  const importPgnOrLichess = () => {
    const raw = pgnImportText.trim();
    if (!raw) return;
    const lichessMatch = raw.match(/lichess\.org\/study\/([A-Za-z0-9]+)/i);
    if (lichessMatch) {
      const studyId = lichessMatch[1];
      const imported: StudyItem = {
        id: `lichess-${studyId}`,
        title: `Lichess Study (${studyId})`,
        description: `Imported reference from https://lichess.org/study/${studyId}`,
        ownerId: user?.id || 'local',
        ownerName: user?.displayName || 'Imported',
        isPublic: true,
        tags: ['lichess', 'imported'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        chapters: [
          {
            id: `lichess-${studyId}-ch1`,
            studyId: `lichess-${studyId}`,
            title: 'Chapter 1',
            fen: STANDARD_FEN,
            pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6',
            notes: `Paste the exported PGN from https://lichess.org/study/${studyId}.pgn to view every move offline.`,
            order: 0,
          },
        ],
      };
      setStudies((prev) => [imported, ...prev]);
      setActiveStudy(imported);
      setActiveChapterIdx(0);
      setStudyPly(0);
      setChapterNotes(imported.chapters[0].notes);
      setPgnImportText('');
      setStudyMsg('Lichess study placeholder imported.');
      return;
    }
    const moves = parsePgnMoves(raw);
    if (!moves.length) {
      setStudyMsg('Could not parse PGN moves.');
      return;
    }
    const imported: StudyItem = {
      id: `pgn-${Date.now()}`,
      title: `Imported PGN Study`,
      description: `${moves.length} plies imported`,
      ownerId: user?.id || 'local',
      ownerName: user?.displayName || 'You',
      isPublic: false,
      tags: ['pgn', 'imported'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      chapters: [
        {
          id: `pgn-ch-${Date.now()}`,
          studyId: `pgn-${Date.now()}`,
          title: 'Imported Line',
          fen: STANDARD_FEN,
          pgn: raw,
          notes: '',
          order: 0,
        },
      ],
    };
    setStudies((prev) => [imported, ...prev]);
    setActiveStudy(imported);
    setActiveChapterIdx(0);
    setStudyPly(0);
    setChapterNotes('');
    setPgnImportText('');
    setStudyMsg(`Imported ${moves.length} plies!`);
  };
  const bookMoves = getNextBookMoves(expMoves);
  const currentOpening = detectOpening(expMoves);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wider uppercase text-[var(--text-on-wood)] flex items-center gap-2">
            {mode === 'openings' ? (
              <>
                <Compass size={24} className="text-[var(--brass-bright)]" /> Openings
              </>
            ) : (
              <>
                <GraduationCap size={24} className="text-[var(--brass-bright)]" /> {t.learn.title}
              </>
            )}
          </h1>
          <p className="font-body text-sm text-[var(--text-muted-wood)]">
            {mode === 'openings'
              ? `Unified Opening Trainer & Explorer — all ${TRAINABLE_OPENINGS.length.toLocaleString()} ECO openings intact.`
              : t.learn.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {(mode === 'openings'
            ? [
                { id: 'trainer', label: `${t.learn.openingTrainer} (Move 1)`, icon: Sparkles },
                { id: 'explorer', label: `${t.learn.explorer} & Masters`, icon: Compass },
              ]
            : [
                { id: 'lessons', label: t.learn.lessons, icon: GraduationCap },
                { id: 'studies', label: t.learn.studies, icon: BookOpen },
                { id: 'coords', label: t.learn.coords, icon: Crosshair },
                { id: 'endgames', label: t.learn.endgames, icon: Target },
              ]
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id === 'explorer') loadOpeningInExplorer(trainerOpening);
                  setSub(tab.id as LearnSubTab);
                }}
                className={`px-3 py-1.5 flex items-center gap-1.5 cursor-pointer ${
                  sub === tab.id ? 'sah-btn-active' : 'sah-btn'
                }`}
              >
                <Icon size={13} /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* OPENING TRAINER (FROM MOVE 1) */}
      {sub === 'trainer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 lg:sticky lg:top-0 max-w-[min(720px,calc(100vh-175px))] mx-auto w-full space-y-2.5">
            <ChessBoard
              fen={trainerChess.fen()}
              orientation={trainerSide}
              onMove={handleTrainerMove}
              interactive={!trainerDone && trainerChess.turn() === trainerSide}
              allowedColor={trainerSide}
              palette={settings.boardPalette}
              pieceSet={settings.pieceSet}
              showCoordinates={settings.showCoordinates}
              showLegalMoves={settings.showLegalMoves}
              lastMove={trainerLastMove}
              arrows={trainerHint ? [{ from: trainerHint.from, to: trainerHint.to, color: '#10b981' }] : []}
            />
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                onClick={showTrainerHint}
                disabled={trainerDone}
                className="sah-btn px-3 py-2 flex items-center gap-1.5"
              >
                <Lightbulb size={13} /> {t.common.hint}
              </button>
              <button
                onClick={() => resetTrainer(trainerIdx, trainerSide)}
                className="sah-btn px-3 py-2 flex items-center gap-1.5"
              >
                <RotateCw size={13} /> {t.learn.restartMove1}
              </button>
              <button
                onClick={() => {
                  const next = Math.floor(Math.random() * TRAINABLE_OPENINGS.length);
                  resetTrainer(next, trainerSide);
                }}
                className="sah-btn px-3 py-2 flex items-center gap-1.5 ml-auto"
              >
                <Shuffle size={13} /> {t.learn.randomOpening}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="sah-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase text-[var(--accent)]">
                  {trainerOpening.eco} • {t.learn.fromMove1}
                </span>
                <span className="font-mono-num text-[var(--fg-muted)]">
                  {t.learn.ply} {trainerPly} / {trainerOpening.moves.length}
                </span>
              </div>
              <h2 className="text-lg font-bold">{trainerOpening.name}</h2>
              {(() => {
                const info = buildOpeningExplanation(trainerOpening);
                return (
                  <div className="p-3 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]/70 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[10px] uppercase tracking-wider text-[var(--forest)] font-bold">
                        Opening Guide • {trainerOpening.family}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          loadOpeningInExplorer(trainerOpening);
                          setSub('explorer');
                        }}
                        className="text-[10px] font-display text-[var(--forest)] underline cursor-pointer"
                      >
                        Open in Explorer →
                      </button>
                    </div>
                    <p className="font-body text-[13px] leading-snug text-[var(--ink)]">{info.summary}</p>
                    <p className="font-body text-[11px] italic text-[var(--ink-muted)]">{info.character}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div className="p-2 rounded-[3px] bg-[var(--parchment)] border border-[var(--brass)]/40">
                        <div className="font-display text-[10px] font-bold text-[var(--ink)] mb-0.5">White&apos;s Plan</div>
                        <p className="font-body text-[11px] leading-snug text-[var(--ink-muted)]">{info.whitePlan}</p>
                      </div>
                      <div className="p-2 rounded-[3px] bg-[var(--parchment)] border border-[var(--brass)]/40">
                        <div className="font-display text-[10px] font-bold text-[var(--ink)] mb-0.5">Black&apos;s Plan</div>
                        <p className="font-body text-[11px] leading-snug text-[var(--ink-muted)]">{info.blackPlan}</p>
                      </div>
                    </div>
                    {info.parentRef && (
                      <div className="text-[10px] font-body text-[var(--ink-muted)]">
                        Parent family: <strong className="text-[var(--ink)]">{info.parentRef}</strong>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Side picker */}
              <div className="flex items-center gap-2 text-xs pt-1">
                <span className="text-[var(--fg-muted)]">{t.learn.trainAs}</span>
                {(['w', 'b'] as const).map((side) => (
                  <button
                    key={side}
                    onClick={() => resetTrainer(trainerIdx, side)}
                    className={`px-3 py-1 rounded-lg border cursor-pointer ${
                      trainerSide === side
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--bg-elev)] border-[var(--border)]'
                    }`}
                  >
                    {side === 'w' ? t.common.white : t.common.black}
                  </button>
                ))}
                <span className="ml-auto font-mono-num text-[var(--fg-muted)]">
                  {t.learn.streak}: <strong className="text-[var(--accent)]">{trainerStreak}</strong>
                </span>
              </div>

              {/* Feedback */}
              <div
                className={`p-3 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                  trainerDone
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : trainerMistakes > 0
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      : 'bg-[var(--bg-elev)] border-[var(--border)] text-[var(--fg)]'
                }`}
              >
                {trainerDone && <CheckCircle2 size={15} />}
                <span>{trainerMsg}</span>
              </div>

              {/* Progress line */}
              <div className="font-mono-num text-xs bg-[var(--bg)] border border-[var(--border-subtle)] rounded-xl p-2.5 flex flex-wrap gap-1.5">
                {trainerOpening.moves.map((san, idx) => (
                  <span
                    key={`${idx}-${san}`}
                    className={`px-1.5 py-0.5 rounded ${
                      idx < trainerPly
                        ? 'bg-emerald-500/20 text-emerald-400 font-semibold'
                        : idx === trainerPly
                          ? 'bg-[var(--card-hover)] text-[var(--fg)] border border-[var(--accent)]'
                          : 'text-[var(--fg-muted)] opacity-45'
                    }`}
                  >
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
                    {idx < trainerPly ? san : '•••'}
                  </span>
                ))}
              </div>

              {trainerDone && (
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <button
                    onClick={() => resetTrainer(trainerIdx, trainerSide)}
                    className="sah-btn-ghost py-2 flex items-center justify-center gap-1"
                  >
                    <RotateCw size={13} /> {t.learn.drillAgain}
                  </button>
                  <button
                    onClick={() => resetTrainer((trainerIdx + 1) % TRAINABLE_OPENINGS.length, trainerSide)}
                    className="sah-btn-primary py-2"
                  >
                    {t.learn.nextOpening}
                  </button>
                </div>
              )}
            </div>

            <div className="sah-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase text-[var(--fg-muted)]">
                  {t.learn.openingLibrary} ({TRAINABLE_OPENINGS.length})
                </div>
                <span className="font-mono-num text-[11px] text-[var(--accent)]">
                  {filteredOpenings.length} / {TRAINABLE_OPENINGS.length}
                </span>
              </div>

              {/* 1-Letter Instant Search Input */}
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-[var(--fg-muted)] pointer-events-none" />
                <input
                  type="text"
                  value={openingQuery}
                  onChange={(e) => setOpeningQuery(e.target.value)}
                  placeholder={t.learn.searchOpeningsPlaceholder}
                  aria-label={t.learn.searchOpeningsPlaceholder}
                  className="sah-input w-full pl-9 pr-3 py-2 text-xs"
                />
              </div>

              {/* Family Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
                {OPENING_FAMILIES.map((fam) => (
                  <button
                    key={fam}
                    onClick={() => setOpeningFamily(fam)}
                    className={`px-2.5 py-1 rounded-full border cursor-pointer shrink-0 font-semibold transition ${
                      openingFamily === fam
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--bg-elev)] border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {fam}
                  </button>
                ))}
              </div>

              {/* Quick 1-Letter A–Z Bar */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
                {QUICK_LETTERS.map((letter) => {
                  const val = letter === 'All' ? '' : letter;
                  const active = openingQuery.toUpperCase() === val;
                  return (
                    <button
                      key={letter}
                      onClick={() => setOpeningQuery(val)}
                      className={`px-2 py-0.5 rounded-lg border cursor-pointer shrink-0 font-semibold ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                          : 'bg-[var(--bg-elev)] border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Opening List with "Train Opening" Button Next to Each */}
              <div className="max-h-80 overflow-y-auto space-y-1.5 pr-1">
                {filteredOpenings.length === 0 ? (
                  <div className="p-5 text-center text-xs text-[var(--fg-muted)]">
                    No openings match “{openingQuery}”.
                  </div>
                ) : (
                  filteredOpenings.map(({ entry: o, idx }) => (
                    <div
                      key={`${o.eco}-${o.name}`}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition ${
                        idx === trainerIdx
                          ? 'bg-[var(--card-hover)] border-[var(--accent)]'
                          : 'bg-[var(--bg-elev)] border-[var(--border)] hover:bg-[var(--card-hover)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono-num text-[10px] font-bold shrink-0">
                            {o.eco}
                          </span>
                          <span className="font-semibold text-xs truncate">{o.name}</span>
                        </div>
                        <div className="text-[10px] text-[var(--fg-muted)] font-mono-num truncate mt-0.5">
                          {o.moves.map((m, i) => (i % 2 === 0 ? `${Math.floor(i / 2) + 1}.${m}` : m)).join(' ')}
                        </div>
                      </div>
                      <button
                        onClick={() => resetTrainer(idx, trainerSide)}
                        className="sah-btn-primary px-2.5 py-1.5 text-[11px] flex items-center gap-1 shrink-0"
                      >
                        <Play size={11} /> {t.learn.trainOpening}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LESSONS */}
      {sub === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 lg:sticky lg:top-0 max-w-[min(700px,calc(100vh-175px))] mx-auto w-full">
            <ChessBoard
              fen={lessonChess.fen()}
              onMove={handleLessonMove}
              interactive={!lessonDone}
              allowedColor={lessonChess.turn()}
              palette={settings.boardPalette}
              pieceSet={settings.pieceSet}
              showCoordinates={settings.showCoordinates}
              showLegalMoves={settings.showLegalMoves}
            />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <div className="sah-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
                <span>{currentCourse.category} • {currentCourse.level}</span>
                <span>{stepIdx + 1} / {currentCourse.steps.length}</span>
              </div>
              <h2 className="text-lg font-bold">{currentStep.title}</h2>
              <p className="text-sm text-[var(--fg-muted)]">{currentStep.instruction}</p>

              {lessonMsg && (
                <div className={`p-3 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                  lessonDone
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                }`}>
                  {lessonDone && <CheckCircle2 size={15} />}
                  {lessonMsg}
                </div>
              )}

              <div className="flex gap-2 pt-1 text-xs">
                <button
                  onClick={() => setLessonMsg(`${t.common.hint}: ${currentStep.hint}`)}
                  className="sah-btn-ghost px-3 py-2"
                >
                  {t.common.hint}
                </button>
                {stepIdx + 1 < currentCourse.steps.length && (
                  <button
                    onClick={() => setStepIdx((s) => s + 1)}
                    className="sah-btn-primary px-4 py-2"
                  >
                    {t.common.next} →
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BUNDLED_LESSONS.map((c, idx) => (
                <button
                  key={c.id}
                  onClick={() => { setCourseIdx(idx); setStepIdx(0); }}
                  className={`sah-card p-3.5 text-left cursor-pointer hover:bg-[var(--card-hover)] ${
                    courseIdx === idx ? 'border-[var(--accent)]' : ''
                  }`}
                >
                  <div className="text-[10px] uppercase font-bold text-[var(--accent)]">{c.level} • {c.category}</div>
                  <div className="font-bold text-sm mt-0.5">{c.title}</div>
                  <div className="text-xs text-[var(--fg-muted)] mt-1 line-clamp-2">{c.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STUDIES */}
      {sub === 'studies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-3">
            <form onSubmit={createStudy} className="sah-card p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">{t.learn.studies}</h3>
              <div className="flex gap-2">
                <input
                  value={newStudyTitle}
                  onChange={(e) => setNewStudyTitle(e.target.value)}
                  placeholder="Study title…"
                  className="sah-input flex-1 px-3 py-2 text-xs"
                />
                <button type="submit" className="sah-btn-primary px-3 py-2 text-xs flex items-center gap-1">
                  <Plus size={14} /> {t.common.add}
                </button>
              </div>
              {studyMsg && <p className="text-xs text-[var(--accent)]">{studyMsg}</p>}
            </form>

            <div className="sah-card p-4 space-y-2">
              <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Import PGN or Lichess Study URL
              </div>
              <textarea
                rows={2}
                value={pgnImportText}
                onChange={(e) => setPgnImportText(e.target.value)}
                placeholder="Paste PGN or https://lichess.org/study/..."
                className="sah-input w-full p-2 text-xs"
              />
              <button
                type="button"
                onClick={importPgnOrLichess}
                className="sah-btn-active w-full py-1.5 text-xs cursor-pointer"
              >
                Import Study
              </button>
            </div>

            {/* Modern Pro Players Browser (Chess.com + Lichess API) */}
            <div className="sah-card p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)] flex items-center gap-1.5">
                  <Users size={13} /> Pro Games Browser
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setProSource('chesscom')}
                    className={`px-2 py-0.5 text-[10px] ${proSource === 'chesscom' ? 'sah-btn-active' : 'sah-btn'}`}
                  >
                    Chess.com
                  </button>
                  <button
                    type="button"
                    onClick={() => setProSource('lichess')}
                    className={`px-2 py-0.5 text-[10px] ${proSource === 'lichess' ? 'sah-btn-active' : 'sah-btn'}`}
                  >
                    Lichess
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {FEATURED_PLAYERS.map((p) => {
                  const handle = proSource === 'chesscom' ? p.chessCom : p.lichess;
                  if (!handle) return null;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => void loadProPlayerGames(proSource, handle)}
                      className={`px-2 py-0.5 text-[10px] rounded-[3px] border cursor-pointer ${
                        proUsername === handle
                          ? 'bg-[var(--forest)] text-[#F5EBD6] border-[var(--brass-bright)]'
                          : 'bg-[var(--parchment-alt)] text-[var(--ink)] border-[var(--brass)]/60 hover:bg-[var(--card-hover)]'
                      }`}
                    >
                      {p.name.split(' ').slice(-1)[0]}
                    </button>
                  );
                })}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadProPlayerGames(proSource, proUsername);
                }}
                className="flex gap-1.5"
              >
                <input
                  value={proUsername}
                  onChange={(e) => setProUsername(e.target.value)}
                  placeholder="Username…"
                  className="sah-input flex-1 px-2 py-1 text-xs"
                />
                <button type="submit" disabled={proLoading} className="sah-btn-active px-2.5 py-1">
                  {proLoading ? '…' : 'Load'}
                </button>
              </form>
              {proError && <div className="text-[11px] text-[var(--danger)]">{proError}</div>}
              {proGames.length > 0 && (
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                  {proGames.map((g) => (
                    <div key={g.id} className="p-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]/60 space-y-1">
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold truncate text-[var(--ink)]">{g.white} vs {g.black}</span>
                        <span className="sah-clock shrink-0 text-[var(--forest)]">{g.result}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10px] text-[var(--ink-muted)]">
                        <span>{g.date || g.timeControl || g.source}</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const studyId = `pro-${Date.now()}`;
                              const imported: StudyItem = {
                                id: studyId,
                                title: `${g.white} vs ${g.black}`,
                                description: `${g.source === 'chesscom' ? 'Chess.com' : 'Lichess'} • ${g.date || ''} • ${g.result}`,
                                ownerId: g.source,
                                ownerName: g.source === 'chesscom' ? 'Chess.com' : 'Lichess',
                                isPublic: false,
                                tags: ['pro-game', g.source],
                                chapters: [{ id: `${studyId}-ch1`, studyId, title: 'Main Game', fen: STANDARD_FEN, pgn: g.pgn, notes: g.url || '', order: 0 }],
                                createdAt: new Date().toISOString(),
                                updatedAt: new Date().toISOString(),
                              };
                              setStudies((prev) => [imported, ...prev]);
                              setActiveStudy(imported);
                              setActiveChapterIdx(0);
                              setStudyPly(0);
                              setGuessMode(false);
                              setChapterNotes(g.url || '');
                            }}
                            className="sah-btn px-1.5 py-0.5 text-[9px]"
                          >
                            Study
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                const c = new Chess();
                                c.loadPgn(g.pgn);
                                openInAnalyze({ initialFen: c.header()?.FEN ?? undefined, moves: c.history(), whiteName: g.white, blackName: g.black });
                              } catch {
                                setProError('Could not parse PGN for Analyze.');
                              }
                            }}
                            className="sah-btn px-1.5 py-0.5 text-[9px]"
                          >
                            Analyze
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {studies.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setActiveStudy(s);
                    setActiveChapterIdx(0);
                    setStudyPly(0);
                    setGuessMode(false);
                    setGuessHits(0);
                    setGuessAttempts(0);
                    setGuessMsg('');
                    setChapterNotes(s.chapters[0]?.notes || '');
                  }}
                  className={`sah-card w-full p-4 text-left cursor-pointer hover:bg-[var(--card-hover)] ${
                    activeStudy?.id === s.id ? 'border-[var(--forest)]' : ''
                  }`}
                >
                  <div className="font-display font-bold text-sm text-[var(--ink)]">{s.title}</div>
                  <div className="font-body text-xs text-[var(--ink-muted)]">{s.ownerName} • {s.chapters.length} chapters</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            {activeStudy && activeChapter ? (
              <div className="sah-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-lg text-[var(--ink)]">{activeStudy.title}</h2>
                    <p className="font-body text-xs text-[var(--ink-muted)]">{activeChapter.title}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {activeStudy.tags.includes('master-classic') && (
                      <button
                        type="button"
                        onClick={() => {
                          setGuessMode((v) => !v);
                          setGuessMsg('');
                        }}
                        className={`px-2.5 py-1 flex items-center gap-1 ${guessMode ? 'sah-btn-active' : 'sah-btn'}`}
                      >
                        <Trophy size={12} /> {guessMode ? 'Guess: ON' : 'Guess Move'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openInPlay({ initialFen: activeChapterFen, orientation: studyOrient })}
                      className="sah-btn px-2.5 py-1 flex items-center gap-1"
                    >
                      <Swords size={12} /> Play Here
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudyOrient((o) => (o === 'w' ? 'b' : 'w'))}
                      className="sah-btn px-2 py-1 flex items-center gap-1"
                      title="Flip (F)"
                    >
                      <RotateCw size={12} />
                    </button>
                    {activeStudy.chapters.map((ch, idx) => (
                      <button
                        key={ch.id}
                        onClick={() => { setActiveChapterIdx(idx); setStudyPly(0); setGuessMsg(''); setChapterNotes(ch.notes || ''); }}
                        className={`px-2.5 py-1 rounded-[4px] border cursor-pointer ${
                          idx === activeChapterIdx ? 'sah-btn-active' : 'sah-btn'
                        }`}
                      >
                        {idx + 1}. {ch.title.slice(0, 18)}
                      </button>
                    ))}
                  </div>
                </div>

                {guessMode && (
                  <div className="px-3 py-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-body text-[var(--ink)]">
                      {guessMsg || 'Play the master’s next move directly on the board!'}
                    </span>
                    <div className="flex items-center gap-2 font-mono-num">
                      <span>Score: <strong>{guessHits}/{guessAttempts}</strong> ({guessAttempts > 0 ? Math.round((guessHits / guessAttempts) * 100) : 0}%)</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeChapterMoves[studyPly]) {
                            setGuessMsg(`Reveal: ${activeChapterMoves[studyPly]}`);
                          }
                        }}
                        className="sah-btn px-2 py-0.5 text-[10px]"
                      >
                        Reveal
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <ChessBoard
                    fen={activeChapterFen}
                    orientation={studyOrient}
                    interactive={guessMode}
                    onMove={guessMode ? handleStudyGuessMove : undefined}
                    palette={settings.boardPalette}
                    pieceSet={settings.pieceSet}
                    showCoordinates={settings.showCoordinates}
                    showLegalMoves={guessMode && settings.showLegalMoves}
                  />
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="font-display font-semibold text-[var(--ink-muted)] mb-1 flex items-center justify-between">
                        <span>{guessMode ? 'PGN (future moves hidden)' : 'PGN (click moves to step)'}</span>
                        <button
                          type="button"
                          onClick={() => { setStudyPly(0); setGuessMsg(''); }}
                          className="text-[10px] underline text-[var(--forest)] cursor-pointer"
                        >
                          Start
                        </button>
                      </div>
                      <div className="p-2.5 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] font-mono-num flex flex-wrap gap-1">
                        {activeChapterMoves.length === 0 ? (
                          <span>—</span>
                        ) : (
                          activeChapterMoves
                            .filter((_, idx) => !guessMode || idx < studyPly)
                            .map((san, idx) => (
                              <button
                                key={`${idx}-${san}`}
                                type="button"
                                onClick={() => setStudyPly(idx + 1)}
                                className={`px-1.5 py-0.5 rounded-[3px] cursor-pointer ${
                                  studyPly === idx + 1
                                    ? 'bg-[var(--forest)] text-[#F5EBD6] font-bold'
                                    : 'hover:bg-[var(--card-hover)] text-[var(--ink)]'
                                }`}
                              >
                                {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}{san}
                              </button>
                            ))
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="font-semibold text-[var(--fg-muted)] mb-1">Notes</div>
                      <textarea
                        rows={4}
                        value={chapterNotes}
                        onChange={(e) => setChapterNotes(e.target.value)}
                        className="sah-input w-full p-2.5 text-xs"
                        placeholder="…"
                      />
                    </div>
                    {user && activeStudy.ownerId === user.id && (
                      <div className="flex gap-2">
                        <input
                          value={newChapterTitle}
                          onChange={(e) => setNewChapterTitle(e.target.value)}
                          placeholder="…"
                          className="sah-input flex-1 px-2.5 py-1.5"
                        />
                        <button onClick={addChapter} className="sah-btn-primary px-3 py-1.5">+ {t.common.add}</button>
                      </div>
                    )}
                    <button
                      onClick={() => openInAnalyze({ initialFen: activeChapter.fen, moves: [] })}
                      className="sah-btn-ghost w-full py-2"
                    >
                      {t.watch.openInAnalyze}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="sah-card p-8 text-center text-sm text-[var(--fg-muted)]">{t.learn.studies}</div>
            )}
          </div>
        </div>
      )}

      {/* OPENING EXPLORER */}
      {sub === 'explorer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 lg:sticky lg:top-0 max-w-[min(660px,calc(100vh-175px))] mx-auto w-full space-y-2.5">
            <ChessBoard
              fen={expChess.fen()}
              onMove={(mv) => {
                const c = new Chess(expChess.fen());
                const m = c.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
                if (!m) return false;
                setExpChess(c);
                setExpMoves((prev) => [...prev, m.san]);
                return true;
              }}
              palette={settings.boardPalette}
              pieceSet={settings.pieceSet}
              showCoordinates={settings.showCoordinates}
              showLegalMoves={settings.showLegalMoves}
            />
            <div className="flex gap-2 text-xs">
              <button
                onClick={() => {
                  const c = new Chess(expChess.fen());
                  c.undo();
                  setExpChess(c);
                  setExpMoves((prev) => prev.slice(0, -1));
                }}
                className="sah-btn-ghost px-3 py-2"
              >
                {t.common.undo}
              </button>
              <button
                onClick={() => { setExpChess(new Chess()); setExpMoves([]); }}
                className="sah-btn-ghost px-3 py-2"
              >
                {t.common.reset}
              </button>
              <button
                onClick={() => setLiveSync((v) => !v)}
                className={`sah-btn-ghost px-3 py-2 ml-auto ${liveSync ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`}
              >
                Lichess: {liveSync ? t.common.on : t.common.off}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="sah-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-bold uppercase text-[var(--forest)]">{currentOpening?.eco || 'START'}</span>
                <span className="sah-clock text-xs text-[var(--ink-muted)] truncate">{expMoves.join(' ') || t.analyze.startPos}</span>
              </div>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  {currentOpening?.name || selectedExpOpening?.name || t.learn.explorer}
                </h2>
                {(currentOpening || selectedExpOpening) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = currentOpening || selectedExpOpening!;
                      const idx = TRAINABLE_OPENINGS.findIndex(
                        (o) => o.name === target.name && o.eco === target.eco
                      );
                      resetTrainer(idx >= 0 ? idx : 0, trainerSide);
                      setSub('trainer');
                    }}
                    className="sah-btn-active px-2.5 py-1 text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Play size={11} /> Train Opening
                  </button>
                )}
              </div>
              {(() => {
                const activeEntry = currentOpening || selectedExpOpening;
                if (!activeEntry) {
                  return <p className="font-body text-xs text-[var(--ink-muted)]">{t.analyze.movesEmpty}</p>;
                }
                const info = buildOpeningExplanation(activeEntry);
                return (
                  <div className="p-3 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]/70 space-y-2 text-xs">
                    <div className="font-display text-[10px] uppercase tracking-wider text-[var(--forest)] font-bold">
                      Opening Guide • {activeEntry.eco} • {activeEntry.family}
                    </div>
                    <p className="font-body text-[13px] leading-snug text-[var(--ink)]">{info.summary}</p>
                    <p className="font-body text-[11px] italic text-[var(--ink-muted)]">{info.character}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div className="p-2 rounded-[3px] bg-[var(--parchment)] border border-[var(--brass)]/40">
                        <div className="font-display text-[10px] font-bold text-[var(--ink)] mb-0.5">White&apos;s Plan</div>
                        <p className="font-body text-[11px] leading-snug text-[var(--ink-muted)]">{info.whitePlan}</p>
                      </div>
                      <div className="p-2 rounded-[3px] bg-[var(--parchment)] border border-[var(--brass)]/40">
                        <div className="font-display text-[10px] font-bold text-[var(--ink)] mb-0.5">Black&apos;s Plan</div>
                        <p className="font-body text-[11px] leading-snug text-[var(--ink-muted)]">{info.blackPlan}</p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                <div className="font-display text-xs font-bold text-[var(--ink-muted)] uppercase">ECO</div>
                {bookMoves.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">—</p>
                ) : (
                  bookMoves.map((bm) => (
                    <button
                      key={bm.san}
                      onClick={() => {
                        const c = new Chess(expChess.fen());
                        const m = c.move(bm.san);
                        if (m) { setExpChess(c); setExpMoves((prev) => [...prev, m.san]); }
                      }}
                      className="w-full p-2.5 rounded-[4px] bg-[var(--parchment-alt)] hover:bg-[var(--card-hover)] border border-[var(--brass)] flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="sah-clock font-bold text-[var(--ink)]">{bm.san}</span>
                      <span className="font-body text-[var(--ink-muted)]">{bm.eco} • {bm.opening}</span>
                    </button>
                  ))
                )}
              </div>

              {liveSync && lichessBook.length > 0 && (
                <div className="space-y-1.5 pt-3 border-t border-[var(--border-subtle)]">
                  <div className="font-display text-xs font-bold text-[var(--forest)] uppercase">Lichess</div>
                  {lichessBook.map((lm) => {
                    const tot = lm.white + lm.draws + lm.black || 1;
                    const wp = Math.round((lm.white / tot) * 100);
                    const dp = Math.round((lm.draws / tot) * 100);
                    const bp = 100 - wp - dp;
                    return (
                      <button
                        key={lm.san}
                        onClick={() => {
                          const c = new Chess(expChess.fen());
                          const m = c.move(lm.san);
                          if (m) { setExpChess(c); setExpMoves((prev) => [...prev, m.san]); }
                        }}
                        className="w-full p-2 rounded-[4px] bg-[var(--parchment-alt)] hover:bg-[var(--card-hover)] border border-[var(--brass)] text-xs space-y-1 cursor-pointer"
                      >
                        <div className="flex justify-between sah-clock">
                          <strong>{lm.san}</strong>
                          <span className="text-[var(--ink-muted)]">{tot.toLocaleString()} {t.common.games}</span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden flex">
                          <div style={{ width: `${wp}%` }} className="bg-slate-200" />
                          <div style={{ width: `${dp}%` }} className="bg-slate-500" />
                          <div style={{ width: `${bp}%` }} className="bg-slate-900" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sah-card p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-xs font-bold uppercase text-[var(--ink-muted)]">
                  {t.learn.openingLibrary} ({filteredExplorerOpenings.length.toLocaleString()})
                </div>
                {expQuery && (
                  <button
                    type="button"
                    onClick={() => setExpQuery('')}
                    className="font-display text-[10px] text-[var(--forest)] underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* 1-Letter Instant Search Bar */}
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none" />
                <input
                  type="text"
                  value={expQuery}
                  onChange={(e) => setExpQuery(e.target.value)}
                  placeholder="Search all 3,900+ openings (1 letter, name, or ECO e.g. S, R, B20)…"
                  aria-label="Search openings"
                  className="sah-input w-full pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              {/* Scrollable Opening List with Train Opening next to every Opening Name */}
              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {filteredExplorerOpenings.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)] text-center py-4">No matching openings found.</p>
                ) : (
                  filteredExplorerOpenings.slice(0, 100).map((o) => {
                    const isSelected = (currentOpening?.name || selectedExpOpening?.name) === o.name && (currentOpening?.eco || selectedExpOpening?.eco) === o.eco;
                    return (
                      <div
                        key={o.eco + o.name}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-[4px] border transition ${
                          isSelected
                            ? 'bg-[var(--card-hover)] border-[var(--forest)]'
                            : 'bg-[var(--parchment-alt)] border-[var(--brass)] hover:bg-[var(--card-hover)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            loadOpeningInExplorer(o);
                            const idx = TRAINABLE_OPENINGS.findIndex((entry) => entry.name === o.name && entry.eco === o.eco);
                            if (idx >= 0) setTrainerIdx(idx);
                          }}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="sah-clock text-[10px] font-bold text-[var(--forest)] shrink-0">{o.eco}</span>
                            <span className="font-body font-semibold text-xs text-[var(--ink)] truncate">{o.name}</span>
                          </div>
                          <div className="sah-clock text-[10px] text-[var(--ink-muted)] truncate mt-0.5">
                            {o.moves.slice(0, 8).join(' ')}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const idx = TRAINABLE_OPENINGS.findIndex(
                              (entry) => entry.name === o.name && entry.eco === o.eco
                            );
                            resetTrainer(idx >= 0 ? idx : 0, trainerSide);
                            setSub('trainer');
                          }}
                          className="sah-btn-active px-2.5 py-1 text-[10px] flex items-center gap-1 shrink-0 cursor-pointer"
                          title={`Train ${o.name} from move 1`}
                        >
                          <Play size={10} /> Train Opening
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COORDINATES TRAINER */}
      {sub === 'coords' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 lg:sticky lg:top-0 max-w-[min(640px,calc(100vh-175px))] mx-auto w-full relative">
            <ChessBoard
              fen={STANDARD_FEN}
              orientation={coordOrient}
              showCoordinates={coordShowCoords}
              highlightSquares={coordFlash}
              onSquareClick={(sq) => {
                if (!coordActive) return;
                setCoordAttempts((a) => a + 1);
                if (sq === coordTarget) {
                  setCoordScore((s) => s + 1);
                  setCoordFlash({ [sq]: 'rgba(16,185,129,0.55)' });
                  playChessSound('move', settings.soundEnabled);
                  triggerHaptic('move', settings.hapticsEnabled);
                  setCoordTarget(randomSquare());
                } else {
                  setCoordFlash({ [sq]: 'rgba(239,68,68,0.55)' });
                  playChessSound('error', settings.soundEnabled);
                  triggerHaptic('error', settings.hapticsEnabled);
                }
                setTimeout(() => setCoordFlash({}), 220);
              }}
              palette={settings.boardPalette}
              pieceSet={settings.pieceSet}
            />
          </div>
          <div className="lg:col-span-6 sah-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-display text-xl font-bold text-[var(--ink)]">Coordinates &amp; Vision Trainer</h2>
              <div className="flex gap-1 text-xs">
                {([30, 60] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setCoordDuration(sec);
                      if (!coordActive) setCoordTime(sec);
                    }}
                    className={`px-2.5 py-1 ${coordDuration === sec ? 'sah-btn-active' : 'sah-btn'}`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
            <p className="font-body text-sm text-[var(--ink-muted)]">Click the requested square as quickly as possible before the {coordDuration}-second clock expires.</p>
            <div className="p-6 rounded-[4px] bg-[var(--parchment-alt)] border-[1.5px] border-[var(--brass)] text-center space-y-1">
              <div className="font-display text-xs uppercase text-[var(--ink-muted)]">Find Square</div>
              <div className="sah-clock text-5xl font-extrabold text-[var(--forest)]">
                {coordActive ? coordTarget : '—'}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs font-mono-num">
              <div className="p-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]/60">
                <div className="text-[10px] text-[var(--ink-muted)]">Score</div>
                <div className="text-base font-bold text-[var(--ink)]">{coordScore}</div>
              </div>
              <div className="p-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]/60">
                <div className="text-[10px] text-[var(--ink-muted)]">Accuracy</div>
                <div className="text-base font-bold text-[var(--ink)]">
                  {coordAttempts > 0 ? `${Math.round((coordScore / coordAttempts) * 100)}%` : '—'}
                </div>
              </div>
              <div className="p-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]/60">
                <div className="text-[10px] text-[var(--ink-muted)]">Time</div>
                <div className="text-base font-bold text-[var(--ink)]">{coordTime}s</div>
              </div>
              <div className="p-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]/60">
                <div className="text-[10px] text-[var(--ink-muted)]">Best ({coordDuration}s)</div>
                <div className="text-base font-bold text-[var(--forest)]">{coordDuration === 30 ? coordBest30 : coordBest60}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setCoordScore(0);
                  setCoordAttempts(0);
                  setCoordTime(coordDuration);
                  setCoordTarget(randomSquare());
                  setCoordActive(true);
                }}
                className="sah-btn-active px-5 py-2.5 text-sm"
              >
                {coordActive ? 'Restart' : `Start ${coordDuration}s Sprint`}
              </button>
              <button
                onClick={() => setCoordOrient((o) => (o === 'w' ? 'b' : 'w'))}
                className="sah-btn px-4 py-2.5 text-sm"
              >
                Side: {coordOrient === 'w' ? 'White' : 'Black'}
              </button>
              <button
                onClick={() => setCoordShowCoords((v) => !v)}
                className={`px-4 py-2.5 text-sm ${coordShowCoords ? 'sah-btn-active' : 'sah-btn'}`}
              >
                Labels: {coordShowCoords ? 'Shown' : 'Hidden'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENDGAME DRILLS */}
      {sub === 'endgames' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {VALID_ENDGAME_DRILLS.map((eg) => (
            <div key={eg.id} className="sah-card p-5 space-y-3 flex flex-col">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="px-2 py-0.5 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] font-display font-bold uppercase text-[var(--forest)]">
                  Goal: {eg.goal}
                </span>
                <span className="font-body text-[var(--ink-muted)]">{eg.category} • {eg.difficulty}</span>
              </div>
              <h3 className="font-display font-bold text-base text-[var(--ink)]">{eg.title}</h3>
              <p className="font-body text-xs text-[var(--ink-muted)] flex-1">{eg.description}</p>
              <button
                onClick={() => openInAnalyze({ initialFen: eg.fen, moves: [], whiteName: 'Practice', blackName: 'Stockfish 19' })}
                className="sah-btn-active py-2 text-xs cursor-pointer"
              >
                Practice vs Stockfish 19
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
