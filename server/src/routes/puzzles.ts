import { Router } from 'express';
import { db } from '../firebaseAdmin.js';
import { attachUser, requireAuth, type AuthedRequest } from '../auth.js';
import { BUNDLED_PUZZLES, expectedScore } from '@sah/shared';

export const puzzlesRouter = Router();

puzzlesRouter.get('/daily', async (_req, res) => {
  try {
    const snap = await db.collection('puzzles').where('isDaily', '==', true).limit(1).get();
    if (!snap.empty) {
      res.json({ puzzle: snap.docs[0].data() });
      return;
    }
  } catch {
    // fallback below
  }
  res.json({ puzzle: BUNDLED_PUZZLES[0] });
});

puzzlesRouter.get('/', async (req, res) => {
  const theme = typeof req.query.theme === 'string' ? req.query.theme.trim() : '';
  const maxRating = req.query.maxRating ? Number(req.query.maxRating) : undefined;

  let list = BUNDLED_PUZZLES;
  try {
    const snap = await db.collection('puzzles').limit(100).get();
    if (!snap.empty) {
      list = snap.docs.map((d) => d.data() as (typeof BUNDLED_PUZZLES)[number]);
    }
  } catch {
    // fallback to bundled
  }

  if (theme && theme !== 'all') {
    list = list.filter((p) => p.themes.includes(theme));
  }
  if (typeof maxRating === 'number' && !Number.isNaN(maxRating)) {
    list = list.filter((p) => p.rating <= maxRating);
  }
  res.json({ puzzles: list });
});

puzzlesRouter.get('/themes', async (_req, res) => {
  const counts = new Map<string, number>();
  for (const p of BUNDLED_PUZZLES) {
    for (const t of p.themes) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  res.json({
    themes: Array.from(counts.entries()).map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
  });
});

puzzlesRouter.post('/:id/attempt', attachUser, async (req: AuthedRequest, res) => {
  const solved = Boolean(req.body?.solved);
  const puzzleId = String(req.params.id);
  const pSnap = await db.collection('puzzles').doc(puzzleId).get();
  const puzzleRating = pSnap.exists ? Number(pSnap.data()?.rating ?? 1200) : 1200;

  if (!req.uid || !req.user) {
    res.json({ solved, ratingDelta: 0, newRating: null });
    return;
  }

  const curRating = req.user.ratings.puzzle ?? 1200;
  const exp = expectedScore(curRating, puzzleRating);
  const ratingDelta = Math.round(28 * ((solved ? 1 : 0) - exp));
  const newRating = Math.max(400, Math.min(3200, curRating + ratingDelta));

  await Promise.all([
    db.collection('puzzleAttempts').add({
      ownerId: req.uid,
      puzzleId,
      solved,
      ratingDelta,
      createdAt: new Date().toISOString(),
    }),
    db.collection('users').doc(req.uid).update({
      'ratings.puzzle': newRating,
      updatedAt: new Date().toISOString(),
    }),
  ]);

  res.json({ solved, ratingDelta, newRating });
});

puzzlesRouter.post('/highscore', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const mode = String(req.body?.mode || '');
  const score = Number(req.body?.score || 0);
  if (!['rush3', 'rush5', 'survival', 'storm', 'streak'].includes(mode) || !Number.isFinite(score)) {
    res.status(400).json({ error: 'Invalid mode or score' });
    return;
  }
  await db.collection('puzzleAttempts').add({
    ownerId: req.uid!,
    puzzleId: `highscore_${mode}`,
    mode,
    score: Math.max(0, Math.floor(score)),
    solved: true,
    ratingDelta: 0,
    createdAt: new Date().toISOString(),
  });
  res.json({ ok: true });
});
