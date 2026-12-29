import { Router } from 'express';
import { prisma } from '../prisma.js';
import { attachUser, type AuthedRequest } from '../auth.js';
import { expectedScore } from '@sah/shared';

export const puzzlesRouter = Router();

function formatPuzzle(p: {
  id: string;
  title: string;
  fen: string;
  movesJson: string;
  rating: number;
  themesJson: string;
  source: string;
}) {
  return {
    id: p.id,
    title: p.title,
    fen: p.fen,
    moves: JSON.parse(p.movesJson || '[]') as string[],
    rating: p.rating,
    themes: JSON.parse(p.themesJson || '[]') as string[],
    source: p.source,
  };
}

puzzlesRouter.get('/daily', async (_req, res) => {
  const daily = (await prisma.puzzle.findFirst({ where: { isDaily: true } })) ??
    (await prisma.puzzle.findFirst());
  if (!daily) {
    res.status(404).json({ error: 'No puzzles available' });
    return;
  }
  res.json({ puzzle: formatPuzzle(daily) });
});

puzzlesRouter.get('/', async (req, res) => {
  const theme = typeof req.query.theme === 'string' ? req.query.theme.trim() : '';
  const maxRating = req.query.maxRating ? Number(req.query.maxRating) : undefined;
  const rows = await prisma.puzzle.findMany({ take: 100 });
  let filtered = rows.map(formatPuzzle);
  if (theme && theme !== 'all') {
    filtered = filtered.filter((p) => p.themes.includes(theme));
  }
  if (typeof maxRating === 'number' && !Number.isNaN(maxRating)) {
    filtered = filtered.filter((p) => p.rating <= maxRating);
  }
  res.json({ puzzles: filtered });
});

puzzlesRouter.get('/themes', async (_req, res) => {
  const rows = await prisma.puzzle.findMany({ select: { themesJson: true } });
  const counts = new Map<string, number>();
  for (const r of rows) {
    const arr = JSON.parse(r.themesJson || '[]') as string[];
    for (const t of arr) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const themes = Array.from(counts.entries())
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count);
  res.json({ themes });
});

puzzlesRouter.post('/:id/attempt', attachUser, async (req: AuthedRequest, res) => {
  const solved = Boolean(req.body?.solved);
  const puzzleId = String(req.params.id);
  const puzzle = await prisma.puzzle.findUnique({ where: { id: puzzleId } });
  if (!puzzle) {
    res.status(404).json({ error: 'Puzzle not found' });
    return;
  }
  if (!req.user) {
    res.json({ solved, ratingDelta: 0, newRating: null });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) {
    res.json({ solved, ratingDelta: 0, newRating: null });
    return;
  }
  const exp = expectedScore(user.ratingPuzzle, puzzle.rating);
  const ratingDelta = Math.round(28 * ((solved ? 1 : 0) - exp));
  const newRating = Math.max(400, Math.min(3200, user.ratingPuzzle + ratingDelta));

  await prisma.puzzleAttempt.create({
    data: { userId: user.id, puzzleId: puzzle.id, solved, ratingDelta },
  });
  await prisma.user.update({
    where: { id: user.id },
    data: { ratingPuzzle: newRating },
  });

  res.json({ solved, ratingDelta, newRating });
});

puzzlesRouter.post('/highscore', attachUser, async (req: AuthedRequest, res) => {
  const mode = String(req.body?.mode || '');
  const score = Number(req.body?.score || 0);
  if (!['rush3', 'rush5', 'survival', 'storm', 'streak'].includes(mode) || !Number.isFinite(score)) {
    res.status(400).json({ error: 'Invalid mode or score' });
    return;
  }
  if (req.user) {
    await prisma.puzzleHighScore.create({
      data: { userId: req.user.id, mode, score: Math.max(0, Math.floor(score)) },
    });
  }
  res.json({ ok: true });
});
