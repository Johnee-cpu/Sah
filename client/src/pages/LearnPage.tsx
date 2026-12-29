import React, { useEffect, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { BookOpen, Compass, Crosshair, GraduationCap, Plus, Target, CheckCircle2 } from 'lucide-react';
import {
  BUNDLED_LESSONS,
  BUNDLED_OPENINGS,
  ENDGAME_DRILLS,
  STANDARD_FEN,
  detectOpening,
  getNextBookMoves,
  type StudyItem,
} from '@sah/shared';
import { ChessBoard } from '../components/ChessBoard';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/store';
import { playChessSound } from '../lib/audio';

type LearnSubTab = 'lessons' | 'studies' | 'explorer' | 'coords' | 'endgames';

export const LearnPage: React.FC = () => {
  const { user, settings, openInAnalyze, setShowAuthModal } = useApp();
  const [sub, setSub] = useState<LearnSubTab>('lessons');

  // Lessons state
  const [courseIdx, setCourseIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [lessonChess, setLessonChess] = useState(() => new Chess(BUNDLED_LESSONS[0].steps[0].fen));
  const [lessonMsg, setLessonMsg] = useState('');
  const [lessonDone, setLessonDone] = useState(false);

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
  const [lichessBook, setLichessBook] = useState<Array<{ san: string; white: number; draws: number; black: number }>>([]);
  const [liveSync, setLiveSync] = useState(false);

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
          <h1 className="text-2xl font-extrabold flex items-center gap-2"><GraduationCap size={24} className="text-[var(--accent)]" /> Learn &amp; Study</h1>
          <p className="text-xs text-[var(--fg-muted)]">Guided interactive courses, editable Studies, Opening Explorer, Coordinates &amp; Endgames.</p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'lessons', label: 'Lessons', icon: GraduationCap },
            { id: 'studies', label: 'Studies', icon: BookOpen },
            { id: 'explorer', label: 'Explorer', icon: Compass },
            { id: 'coords', label: 'Coordinates', icon: Crosshair },
            { id: 'endgames', label: 'Endgames', icon: Target },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setSub(t.id as LearnSubTab)}
                className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 font-medium cursor-pointer ${
                  sub === t.id
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                    : 'bg-[var(--card)] border-[var(--border)] hover:bg-[var(--card-hover)]'
                }`}
              >
                <Icon size={13} /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* LESSONS */}
      {sub === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 max-w-[520px] mx-auto w-full">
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
                <span>Step {stepIdx + 1} / {currentCourse.steps.length}</span>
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
                  onClick={() => setLessonMsg(`Hint: ${currentStep.hint}`)}
                  className="sah-btn-ghost px-3 py-2"
                >
                  Show Hint
                </button>
                {stepIdx + 1 < currentCourse.steps.length && (
                  <button
                    onClick={() => setStepIdx((s) => s + 1)}
                    className="sah-btn-primary px-4 py-2"
                  >
                    Next Step →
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
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">Create New Study</h3>
              <div className="flex gap-2">
                <input
                  value={newStudyTitle}
                  onChange={(e) => setNewStudyTitle(e.target.value)}
                  placeholder="Study title (e.g., Caro-Kann Prep)"
                  className="sah-input flex-1 px-3 py-2 text-xs"
                />
                <button type="submit" className="sah-btn-primary px-3 py-2 text-xs flex items-center gap-1">
                  <Plus size={14} /> Add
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
                  <div className="text-xs text-[var(--fg-muted)]">by {s.ownerName} • {s.chapters.length} chapter(s)</div>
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
                      <div className="p-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] font-mono-num">{activeChapter.pgn || '(Empty chapter)'}</div>
                    </div>
                    <div>
                      <div className="font-semibold text-[var(--fg-muted)] mb-1">Notes</div>
                      <textarea
                        rows={4}
                        value={chapterNotes}
                        onChange={(e) => setChapterNotes(e.target.value)}
                        className="sah-input w-full p-2.5 text-xs"
                        placeholder="Add annotations or plans..."
                      />
                    </div>
                    {user && activeStudy.ownerId === user.id && (
                      <div className="flex gap-2">
                        <input
                          value={newChapterTitle}
                          onChange={(e) => setNewChapterTitle(e.target.value)}
                          placeholder="New chapter name…"
                          className="sah-input flex-1 px-2.5 py-1.5"
                        />
                        <button onClick={addChapter} className="sah-btn-primary px-3 py-1.5">+ Chapter</button>
                      </div>
                    )}
                    <button
                      onClick={() => openInAnalyze({ initialFen: activeChapter.fen, moves: [] })}
                      className="sah-btn-ghost w-full py-2"
                    >
                      Open Position in Analyze
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="sah-card p-8 text-center text-sm text-[var(--fg-muted)]">Select or create a study to browse chapters.</div>
            )}
          </div>
        </div>
      )}

      {/* OPENING EXPLORER */}
      {sub === 'explorer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 max-w-[520px] mx-auto w-full space-y-2.5">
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
                Undo
              </button>
              <button
                onClick={() => { setExpChess(new Chess()); setExpMoves([]); }}
                className="sah-btn-ghost px-3 py-2"
              >
                Reset
              </button>
              <button
                onClick={() => setLiveSync((v) => !v)}
                className={`sah-btn-ghost px-3 py-2 ml-auto ${liveSync ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`}
              >
                Lichess Live DB: {liveSync ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="sah-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[var(--accent)]">{currentOpening?.eco || 'START'}</span>
                <span className="font-mono-num text-xs text-[var(--fg-muted)]">{expMoves.join(' ') || 'Starting position'}</span>
              </div>
              <h2 className="text-lg font-bold">{currentOpening?.name || 'Explore Any Opening'}</h2>
              <p className="text-xs text-[var(--fg-muted)]">{currentOpening?.description || 'Play moves on the board or click a theory line below.'}</p>

              <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                <div className="text-xs font-bold text-[var(--fg-muted)] uppercase">Sah Bundled ECO Moves</div>
                {bookMoves.length === 0 ? (
                  <p className="text-xs text-[var(--fg-muted)]">No deeper lines in local ECO book — toggle Lichess Live DB for millions of games.</p>
                ) : (
                  bookMoves.map((bm) => (
                    <button
                      key={bm.san}
                      onClick={() => {
                        const c = new Chess(expChess.fen());
                        const m = c.move(bm.san);
                        if (m) { setExpChess(c); setExpMoves((prev) => [...prev, m.san]); }
                      }}
                      className="w-full p-2.5 rounded-xl bg-[var(--bg-elev)] hover:bg-[var(--card-hover)] border border-[var(--border)] flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-mono-num font-bold">{bm.san}</span>
                      <span className="text-[var(--fg-muted)]">{bm.eco} • {bm.opening}</span>
                    </button>
                  ))
                )}
              </div>

              {liveSync && lichessBook.length > 0 && (
                <div className="space-y-1.5 pt-3 border-t border-[var(--border-subtle)]">
                  <div className="text-xs font-bold text-[var(--gold)] uppercase">Lichess Community Stats</div>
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
                        className="w-full p-2 rounded-lg bg-[var(--bg-elev)] hover:bg-[var(--card-hover)] text-xs space-y-1 cursor-pointer"
                      >
                        <div className="flex justify-between font-mono-num">
                          <strong>{lm.san}</strong>
                          <span className="text-[var(--fg-muted)]">{tot.toLocaleString()} games</span>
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

            <div className="sah-card p-4 space-y-2">
              <div className="text-xs font-bold uppercase text-[var(--fg-muted)]">Popular Openings</div>
              <div className="flex flex-wrap gap-1.5">
                {BUNDLED_OPENINGS.slice(0, 10).map((o) => (
                  <button
                    key={o.eco + o.name}
                    onClick={() => {
                      const c = new Chess();
                      for (const mv of o.moves) c.move(mv);
                      setExpChess(c);
                      setExpMoves(o.moves);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-elev)] border border-[var(--border)] text-[11px] hover:border-[var(--accent)] cursor-pointer"
                  >
                    {o.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COORDINATES TRAINER */}
      {sub === 'coords' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 max-w-[500px] mx-auto w-full relative">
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
