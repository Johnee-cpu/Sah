import React, { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { BookOpen, Compass, Crosshair, GraduationCap, Lightbulb, Play, Plus, RotateCw, Search, Shuffle, Target, CheckCircle2, Sparkles } from 'lucide-react';
import {
  BUNDLED_LESSONS,
  BUNDLED_OPENINGS,
  ENDGAME_DRILLS,
  STANDARD_FEN,
  detectOpening,
  getNextBookMoves,
  type OpeningEntry,
  type OpeningFamily,
  type StudyItem,
} from '@sah/shared';
import { ChessBoard } from '../components/ChessBoard';
import { apiFetch } from '../lib/api';
import { getPack } from '../lib/i18n';
import { useApp } from '../lib/store';
import { playChessSound } from '../lib/audio';

type LearnSubTab = 'lessons' | 'trainer' | 'studies' | 'explorer' | 'coords' | 'endgames';

const TRAINABLE_OPENINGS: OpeningEntry[] = BUNDLED_OPENINGS.filter((o) => o.moves.length >= 1);
const OPENING_FAMILIES: Array<'All' | OpeningFamily> = ['All', 'Sicilian', '1.e4', '1.d4', 'Gambits', 'Flank'];
const QUICK_LETTERS = ['All', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'V', 'Y', 'Z'];

export const LearnPage: React.FC = () => {
  const { user, settings, openInAnalyze, setShowAuthModal } = useApp();
  const t = getPack(settings.language);
  const [sub, setSub] = useState<LearnSubTab>('trainer');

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
  const [studies, setStudies] = useState<StudyItem[]>([]);
  const [activeStudy, setActiveStudy] = useState<StudyItem | null>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [newStudyTitle, setNewStudyTitle] = useState('');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [chapterNotes, setChapterNotes] = useState('');
  const [studyMsg, setStudyMsg] = useState('');

  // Opening Explorer state
  const [expChess, setExpChess] = useState(() => new Chess());
  const [expMoves, setExpMoves] = useState<string[]>([]);
  const [expQuery, setExpQuery] = useState('');
  const [lichessBook, setLichessBook] = useState<Array<{ san: string; white: number; draws: number; black: number }>>([]);
  const [liveSync, setLiveSync] = useState(false);

  const filteredExplorerOpenings = useMemo(() => {
    const q = expQuery.trim().toLowerCase();
    if (!q) return BUNDLED_OPENINGS;
    return BUNDLED_OPENINGS.filter((entry) => {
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
  const [coordTime, setCoordTime] = useState(30);
  const [coordActive, setCoordActive] = useState(false);
  const [coordOrient, setCoordOrient] = useState<'w' | 'b'>('w');
  const [coordFlash, setCoordFlash] = useState<Record<string, string>>({});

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
      setStudies(data.studies);
      if (data.studies.length && !activeStudy) {
        setActiveStudy(data.studies[0]);
        setChapterNotes(data.studies[0].chapters[0]?.notes || '');
      }
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    if (sub === 'studies') loadStudies();
  }, [sub]);

  useEffect(() => {
    if (sub !== 'explorer' || !liveSync) return;
    apiFetch<{ lichessMoves: Array<{ san: string; white: number; draws: number; black: number }> }>(
      `/api/learn/explorer?fen=${encodeURIComponent(expChess.fen())}&moves=${encodeURIComponent(expMoves.join(','))}&live=true`
    )
      .then((d) => setLichessBook(d.lichessMoves || []))
      .catch(() => setLichessBook([]));
  }, [sub, liveSync, expChess, expMoves]);

  // Coords timer
  useEffect(() => {
    if (!coordActive) return;
    if (coordTime <= 0) {
      setCoordActive(false);
      playChessSound('end', settings.soundEnabled);
      return;
    }
    const id = setInterval(() => setCoordTime((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [coordActive, coordTime, settings.soundEnabled]);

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
  const bookMoves = getNextBookMoves(expMoves);
  const currentOpening = detectOpening(expMoves);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wider uppercase text-[var(--text-on-wood)] flex items-center gap-2">
            <GraduationCap size={24} className="text-[var(--brass-bright)]" /> {t.learn.title}
          </h1>
          <p className="font-body text-sm text-[var(--text-muted-wood)]">{t.learn.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'lessons', label: t.learn.lessons, icon: GraduationCap },
            { id: 'trainer', label: t.learn.openingTrainer, icon: Sparkles },
            { id: 'studies', label: t.learn.studies, icon: BookOpen },
            { id: 'explorer', label: t.learn.explorer, icon: Compass },
            { id: 'coords', label: t.learn.coords, icon: Crosshair },
            { id: 'endgames', label: t.learn.endgames, icon: Target },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSub(tab.id as LearnSubTab)}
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
          <div className="lg:col-span-7 lg:sticky lg:top-0 max-w-[min(620px,calc(100vh-220px))] mx-auto w-full space-y-2.5">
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
              <p className="text-xs text-[var(--fg-muted)]">{trainerOpening.description}</p>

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
          <div className="lg:col-span-6 lg:sticky lg:top-0 max-w-[min(600px,calc(100vh-220px))] mx-auto w-full">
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

            <div className="space-y-2">
              {studies.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setActiveStudy(s);
                    setActiveChapterIdx(0);
                    setChapterNotes(s.chapters[0]?.notes || '');
                  }}
                  className={`sah-card w-full p-4 text-left cursor-pointer hover:bg-[var(--card-hover)] ${
                    activeStudy?.id === s.id ? 'border-[var(--accent)]' : ''
                  }`}
                >
                  <div className="font-bold text-sm">{s.title}</div>
                  <div className="text-xs text-[var(--fg-muted)]">{s.ownerName} • {s.chapters.length}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            {activeStudy && activeChapter ? (
              <div className="sah-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-lg">{activeStudy.title}</h2>
                    <p className="text-xs text-[var(--fg-muted)]">{activeChapter.title}</p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    {activeStudy.chapters.map((ch, idx) => (
                      <button
                        key={ch.id}
                        onClick={() => { setActiveChapterIdx(idx); setChapterNotes(ch.notes || ''); }}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                          idx === activeChapterIdx ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]' : 'bg-[var(--bg-elev)] border-[var(--border)]'
                        }`}
                      >
                        {idx + 1}. {ch.title.slice(0, 14)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <ChessBoard
                    fen={activeChapter.fen}
                    interactive={false}
                    palette={settings.boardPalette}
                    pieceSet={settings.pieceSet}
                    showCoordinates={settings.showCoordinates}
                  />
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="font-semibold text-[var(--fg-muted)] mb-1">PGN</div>
                      <div className="p-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] font-mono-num">{activeChapter.pgn || '—'}</div>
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
          <div className="lg:col-span-6 lg:sticky lg:top-0 max-w-[min(520px,calc(100vh-220px))] mx-auto w-full space-y-2.5">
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
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">{currentOpening?.name || t.learn.explorer}</h2>
                {currentOpening && (
                  <button
                    type="button"
                    onClick={() => {
                      const idx = TRAINABLE_OPENINGS.findIndex(
                        (o) => o.name === currentOpening.name && o.eco === currentOpening.eco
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
              <p className="font-body text-xs text-[var(--ink-muted)]">{currentOpening?.description || t.analyze.movesEmpty}</p>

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
                  {t.learn.openingLibrary} ({filteredExplorerOpenings.length})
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
                  placeholder="Search openings (1 letter, name, or ECO e.g. S, R, B20)…"
                  aria-label="Search openings"
                  className="sah-input w-full pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              {/* Scrollable Opening List with Train Opening next to every Opening Name */}
              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {filteredExplorerOpenings.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)] text-center py-4">No matching openings found.</p>
                ) : (
                  filteredExplorerOpenings.map((o) => {
                    const isSelected = currentOpening?.name === o.name && currentOpening?.eco === o.eco;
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
                            const c = new Chess();
                            for (const mv of o.moves) c.move(mv);
                            setExpChess(c);
                            setExpMoves(o.moves);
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
          <div className="lg:col-span-6 lg:sticky lg:top-0 max-w-[min(500px,calc(100vh-220px))] mx-auto w-full relative">
            <ChessBoard
              fen={STANDARD_FEN}
              orientation={coordOrient}
              showCoordinates={false}
              highlightSquares={coordFlash}
              onSquareClick={(sq) => {
                if (!coordActive) return;
                if (sq === coordTarget) {
                  setCoordScore((s) => s + 1);
                  setCoordFlash({ [sq]: 'rgba(16,185,129,0.55)' });
                  playChessSound('move', settings.soundEnabled);
                  setCoordTarget(randomSquare());
                } else {
                  setCoordFlash({ [sq]: 'rgba(239,68,68,0.55)' });
                  playChessSound('error', settings.soundEnabled);
                }
                setTimeout(() => setCoordFlash({}), 220);
              }}
              palette={settings.boardPalette}
              pieceSet={settings.pieceSet}
            />
          </div>
          <div className="lg:col-span-6 sah-card p-6 space-y-4">
            <h2 className="text-xl font-bold">Coordinates &amp; Vision Trainer</h2>
            <p className="text-sm text-[var(--fg-muted)]">Click the requested square as quickly as possible before the 30-second clock expires.</p>
            <div className="p-6 rounded-2xl bg-[var(--bg-elev)] border border-[var(--border)] text-center space-y-1">
              <div className="text-xs uppercase text-[var(--fg-muted)]">Find Square</div>
              <div className="font-mono-num text-5xl font-extrabold text-[var(--accent)]">
                {coordActive ? coordTarget : '—'}
              </div>
            </div>
            <div className="flex items-center justify-between text-sm font-mono-num">
              <span>Score: <strong>{coordScore}</strong></span>
              <span>Time: <strong>{coordTime}s</strong></span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setCoordScore(0);
                  setCoordTime(30);
                  setCoordTarget(randomSquare());
                  setCoordActive(true);
                }}
                className="sah-btn-primary px-5 py-2.5 text-sm"
              >
                {coordActive ? 'Restart' : 'Start 30s Sprint'}
              </button>
              <button
                onClick={() => setCoordOrient((o) => (o === 'w' ? 'b' : 'w'))}
                className="sah-btn-ghost px-4 py-2.5 text-sm"
              >
                Side: {coordOrient === 'w' ? 'White' : 'Black'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENDGAME DRILLS */}
      {sub === 'endgames' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ENDGAME_DRILLS.map((eg) => (
            <div key={eg.id} className="sah-card p-5 space-y-3 flex flex-col">
              <div className="flex items-center justify-between text-xs">
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-elev)] border border-[var(--border)] font-semibold uppercase text-[var(--accent)]">
                  Goal: {eg.goal}
                </span>
                <span className="text-[var(--fg-muted)]">{eg.difficulty}</span>
              </div>
              <h3 className="font-bold text-base">{eg.title}</h3>
              <p className="text-xs text-[var(--fg-muted)] flex-1">{eg.description}</p>
              <button
                onClick={() => openInAnalyze({ initialFen: eg.fen, moves: [], whiteName: 'Practice', blackName: 'Stockfish' })}
                className="sah-btn-primary py-2 text-xs"
              >
                Practice Position
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
