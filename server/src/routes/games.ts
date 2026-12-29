import { Router } from 'express';
import { z } from 'zod';
import { db } from '../firebaseAdmin.js';
import { attachUser, requireAuth, type AuthedRequest } from '../auth.js';
import { gameManager } from '../gameManager.js';
import { hasFeature, type TierId } from '@sah/shared';

export const gamesRouter = Router();

gamesRouter.get('/live', (_req, res) => {
  res.json({ games: gameManager.getActiveLiveGames() });
});

gamesRouter.get('/', attachUser, async (req: AuthedRequest, res) => {
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const mineOnly = req.query.mine === 'true';

  const snap = await db.collection('games').orderBy('updatedAt', 'desc').limit(limit).get();
  let games = snap.docs.map((d) => d.data());
  if (mineOnly && req.uid) {
    games = games.filter((g) => g.whiteId === req.uid || g.blackId === req.uid);
  } else {
    games = games.filter((g) => g.isPublic === true || (Boolean(req.uid) && (g.whiteId === req.uid || g.blackId === req.uid)));
  }
  res.json({ games });
});

gamesRouter.get('/:id', attachUser, async (req: AuthedRequest, res) => {
  const gameId = String(req.params.id);
  const live = gameManager.getRoom(gameId);
  if (live) {
    res.json({ game: gameManager.toRecord(live), chat: live.chat });
    return;
  }
  const snap = await db.collection('games').doc(gameId).get();
  if (!snap.exists) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }
  const g = snap.data() as Record<string, unknown>;
  const allowed = g.isPublic === true || (Boolean(req.uid) && (g.whiteId === req.uid || g.blackId === req.uid));
  if (!allowed) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }
  res.json({ game: g, chat: [] });
});

const saveGameSchema = z.object({
  whiteName: z.string().min(1).max(40),
  blackName: z.string().min(1).max(40),
  whiteRating: z.number().int().min(100).max(4000).default(1500),
  blackRating: z.number().int().min(100).max(4000).default(1500),
  variant: z.string().max(24).default('standard'),
  timeClass: z.string().max(24).default('rapid'),
  timeControl: z.string().max(24).default('10+0'),
  initialFen: z.string().min(10).max(120),
  pgn: z.string().max(20000).default(''),
  moves: z.array(z.string().max(16)).max(600).default([]),
  moveTimesMs: z.array(z.number().finite().min(0).max(864000000)).max(600).default([]),
  result: z.enum(['1-0', '0-1', '1/2-1/2', '*']).default('*'),
  termination: z.string().max(80).optional(),
  rated: z.boolean().default(false),
});

gamesRouter.post('/', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const parsed = saveGameSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid game payload' });
    return;
  }
  const d = parsed.data;
  const now = new Date().toISOString();
  const ref = db.collection('games').doc();
  await ref.set({
    id: ref.id,
    whiteId: req.uid!,
    blackId: null,
    whiteName: d.whiteName,
    blackName: d.blackName,
    whiteRating: d.whiteRating,
    blackRating: d.blackRating,
    variant: d.variant,
    timeClass: d.timeClass,
    timeControl: d.timeControl,
    initialFen: d.initialFen,
    pgn: d.pgn,
    moves: d.moves,
    moveTimesMs: d.moveTimesMs,
    result: d.result,
    termination: d.termination ?? '',
    rated: false,
    isDaily: false,
    isPublic: true,
    status: 'finished',
    whiteClockMs: 0,
    blackClockMs: 0,
    turn: 'w',
    createdAt: now,
    updatedAt: now,
  });
  res.status(201).json({ id: ref.id });
});

gamesRouter.post('/quota/consume', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const kind = req.body?.kind as 'gameReviews' | 'puzzleRush' | 'puzzleBattle';
  if (!['gameReviews', 'puzzleRush', 'puzzleBattle'].includes(kind)) {
    res.status(400).json({ error: 'Invalid quota kind' });
    return;
  }
  const tier = req.user!.tier as TierId;
  const limit =
    kind === 'gameReviews'
      ? hasFeature(tier, 'gameReviewsPerDay')
      : kind === 'puzzleRush'
        ? hasFeature(tier, 'puzzleRushPerDay')
        : hasFeature(tier, 'puzzleBattlePerDay');

  const dateKey = new Date().toISOString().slice(0, 10);
  const ref = db.collection('dailyUsage').doc(`${req.uid!}_${dateKey}`);
  const snap = await ref.get();
  const cur = snap.exists ? (snap.data() as Record<string, number>) : { gameReviews: 0, puzzleRush: 0, puzzleBattle: 0 };
  const used = Number(cur[kind] ?? 0);

  if (limit !== null && used >= limit) {
    res.status(403).json({
      allowed: false,
      used,
      limit,
      error: `Daily limit reached for ${kind} on ${tier.toUpperCase()} tier.`,
    });
    return;
  }

  const nextUsed = used + 1;
  await ref.set({ ...cur, ownerId: req.uid!, dateKey, [kind]: nextUsed }, { merge: true });
  res.json({ allowed: true, used: nextUsed, limit });
});
