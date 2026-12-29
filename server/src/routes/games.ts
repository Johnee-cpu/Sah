import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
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

  const where =
    mineOnly && req.user
      ? { OR: [{ whiteId: req.user.id }, { blackId: req.user.id }] }
      : {};

  const rows = await prisma.game.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    take: limit,
  });

  const games = rows.map((g) => ({
    id: g.id,
    whiteId: g.whiteId,
    blackId: g.blackId,
    whiteName: g.whiteName,
    blackName: g.blackName,
    whiteRating: g.whiteRating,
    blackRating: g.blackRating,
    whiteDelta: g.whiteDelta ?? undefined,
    blackDelta: g.blackDelta ?? undefined,
    variant: g.variant,
    timeClass: g.timeClass,
    timeControl: g.timeControl,
    initialFen: g.initialFen,
    pgn: g.pgn,
    moves: JSON.parse(g.movesJson || '[]'),
    moveTimesMs: JSON.parse(g.moveTimesJson || '[]'),
    result: g.result,
    termination: g.termination ?? undefined,
    rated: g.rated,
    isDaily: g.isDaily,
    status: g.status,
    whiteClockMs: g.whiteClockMs,
    blackClockMs: g.blackClockMs,
    turn: g.turn,
    createdAt: g.createdAt.toISOString(),
    updatedAt: g.updatedAt.toISOString(),
  }));

  res.json({ games });
});

gamesRouter.get('/:id', async (req, res) => {
  const live = gameManager.getRoom(req.params.id);
  if (live) {
    res.json({ game: gameManager.toRecord(live), chat: live.chat });
    return;
  }
  const g = await prisma.game.findUnique({ where: { id: req.params.id } });
  if (!g) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }
  res.json({
    game: {
      id: g.id,
      whiteId: g.whiteId,
      blackId: g.blackId,
      whiteName: g.whiteName,
      blackName: g.blackName,
      whiteRating: g.whiteRating,
      blackRating: g.blackRating,
      whiteDelta: g.whiteDelta ?? undefined,
      blackDelta: g.blackDelta ?? undefined,
      variant: g.variant,
      timeClass: g.timeClass,
      timeControl: g.timeControl,
      initialFen: g.initialFen,
      pgn: g.pgn,
      moves: JSON.parse(g.movesJson || '[]'),
      moveTimesMs: JSON.parse(g.moveTimesJson || '[]'),
      result: g.result,
      termination: g.termination ?? undefined,
      rated: g.rated,
      isDaily: g.isDaily,
      status: g.status,
      whiteClockMs: g.whiteClockMs,
      blackClockMs: g.blackClockMs,
      turn: g.turn,
      createdAt: g.createdAt.toISOString(),
      updatedAt: g.updatedAt.toISOString(),
    },
    chat: [],
  });
});

const saveGameSchema = z.object({
  whiteName: z.string().min(1).max(40),
  blackName: z.string().min(1).max(40),
  whiteRating: z.number().int().min(100).max(4000).default(1500),
  blackRating: z.number().int().min(100).max(4000).default(1500),
  variant: z.string().default('standard'),
  timeClass: z.string().default('rapid'),
  timeControl: z.string().default('10+0'),
  initialFen: z.string().min(10),
  pgn: z.string().default(''),
  moves: z.array(z.string()).default([]),
  moveTimesMs: z.array(z.number()).default([]),
  result: z.enum(['1-0', '0-1', '1/2-1/2', '*']).default('*'),
  termination: z.string().optional(),
  rated: z.boolean().default(false),
});

/** Save offline bot / Pass & Play games into user history */
gamesRouter.post('/', attachUser, async (req: AuthedRequest, res) => {
  const parsed = saveGameSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid game payload' });
    return;
  }
  const d = parsed.data;
  const g = await prisma.game.create({
    data: {
      whiteId: req.user?.id ?? null,
      whiteName: d.whiteName,
      blackName: d.blackName,
      whiteRating: d.whiteRating,
      blackRating: d.blackRating,
      variant: d.variant,
      timeClass: d.timeClass,
      timeControl: d.timeControl,
      initialFen: d.initialFen,
      pgn: d.pgn,
      movesJson: JSON.stringify(d.moves),
      moveTimesJson: JSON.stringify(d.moveTimesMs),
      result: d.result,
      termination: d.termination,
      rated: false,
      status: 'finished',
    },
  });
  res.status(201).json({ id: g.id });
});

/** Track tier daily quota consumption for Game Review / Rush / Battle */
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
  const existing = await prisma.dailyUsage.upsert({
    where: { userId_dateKey: { userId: req.user!.id, dateKey } },
    update: {},
    create: { userId: req.user!.id, dateKey },
  });

  if (limit !== null && existing[kind] >= limit) {
    res.status(403).json({
      allowed: false,
      used: existing[kind],
      limit,
      error: `Daily limit reached for ${kind} on ${tier.toUpperCase()} tier.`,
    });
    return;
  }

  const updated = await prisma.dailyUsage.update({
    where: { id: existing.id },
    data: { [kind]: { increment: 1 } },
  });
  res.json({ allowed: true, used: updated[kind], limit });
});
