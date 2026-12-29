import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { attachUser, requireAuth, type AuthedRequest } from '../auth.js';
import { hasFeature, type TierId } from '@sah/shared';

export const socialRouter = Router();

socialRouter.get('/leaderboards', async (req, res) => {
  const mode = String(req.query.mode || 'blitz');
  const field =
    mode === 'bullet'
      ? 'ratingBullet'
      : mode === 'rapid'
        ? 'ratingRapid'
        : mode === 'puzzle'
          ? 'ratingPuzzle'
          : 'ratingBlitz';

  const users = await prisma.user.findMany({
    where: { isGuest: false },
    orderBy: { [field]: 'desc' },
    take: 25,
    select: {
      id: true,
      username: true,
      displayName: true,
      title: true,
      country: true,
      avatarColor: true,
      ratingBullet: true,
      ratingBlitz: true,
      ratingRapid: true,
      ratingPuzzle: true,
    },
  });

  res.json({
    mode,
    players: users.map((u) => ({
      ...u,
      rating: u[field as keyof typeof u],
    })),
  });
});

socialRouter.get('/friends', attachUser, async (req: AuthedRequest, res) => {
  if (!req.user) {
    // Provide directory suggestions for logged-out visitors
    const sample = await prisma.user.findMany({
      where: { isGuest: false },
      take: 6,
      select: { id: true, username: true, displayName: true, title: true, ratingBlitz: true, avatarColor: true },
    });
    res.json({ friends: [], suggestions: sample });
    return;
  }
  const rels = await prisma.friendship.findMany({
    where: { OR: [{ fromId: req.user.id }, { toId: req.user.id }], status: 'accepted' },
    include: {
      from: { select: { id: true, username: true, displayName: true, title: true, ratingBlitz: true, avatarColor: true } },
      to: { select: { id: true, username: true, displayName: true, title: true, ratingBlitz: true, avatarColor: true } },
    },
  });
  const friends = rels.map((r) => (r.fromId === req.user!.id ? r.to : r.from));
  const friendIds = new Set([req.user.id, ...friends.map((f) => f.id)]);
  const suggestions = await prisma.user.findMany({
    where: { isGuest: false, id: { notIn: Array.from(friendIds) } },
    take: 8,
    select: { id: true, username: true, displayName: true, title: true, ratingBlitz: true, avatarColor: true },
  });
  res.json({ friends, suggestions });
});

socialRouter.post('/friends/:targetId', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const targetId = String(req.params.targetId);
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'Cannot add yourself' });
    return;
  }
  await prisma.friendship.upsert({
    where: { fromId_toId: { fromId: req.user!.id, toId: targetId } },
    update: { status: 'accepted' },
    create: { fromId: req.user!.id, toId: targetId, status: 'accepted' },
  });
  res.json({ ok: true });
});

socialRouter.get('/clubs', attachUser, async (req: AuthedRequest, res) => {
  const clubs = await prisma.club.findMany({
    include: { _count: { select: { members: true } }, members: req.user ? { where: { userId: req.user.id } } : false },
    orderBy: { createdAt: 'desc' },
  });
  res.json({
    clubs: clubs.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      ownerId: c.ownerId,
      memberCount: c._count.members,
      joined: req.user ? Array.isArray(c.members) && c.members.length > 0 : false,
      voteChessFen: c.voteChessFen,
      voteChessMoves: c.voteChessMoves,
      voteCounts: c.voteCountsJson ? JSON.parse(c.voteCountsJson) : {},
      announcements: JSON.parse(c.announcementsJson || '[]'),
    })),
  });
});

socialRouter.post('/clubs', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const parsed = z.object({ name: z.string().min(3).max(50), description: z.string().max(300).optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid club name' });
    return;
  }
  const tier = req.user!.tier as TierId;
  const maxClubs = hasFeature(tier, 'maxClubsOwned');
  if (maxClubs !== null) {
    const owned = await prisma.club.count({ where: { ownerId: req.user!.id } });
    if (owned >= maxClubs) {
      res.status(403).json({ error: `Tier limit: max ${maxClubs} owned club(s) on ${tier.toUpperCase()}.` });
      return;
    }
  }
  const slug = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4);
  const club = await prisma.club.create({
    data: {
      name: parsed.data.name,
      slug,
      description: parsed.data.description ?? '',
      ownerId: req.user!.id,
      voteChessFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      voteCountsJson: JSON.stringify({ e4: 1, d4: 1, Nf3: 1 }),
      members: { create: { userId: req.user!.id, role: 'owner' } },
    },
  });
  res.status(201).json({ club });
});

socialRouter.post('/clubs/:id/join', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const clubId = String(req.params.id);
  await prisma.clubMember.upsert({
    where: { clubId_userId: { clubId, userId: req.user!.id } },
    update: {},
    create: { clubId, userId: req.user!.id, role: 'member' },
  });
  res.json({ ok: true });
});

socialRouter.post('/clubs/:id/vote', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const clubId = String(req.params.id);
  const move = String(req.body?.move || '').trim();
  if (!move) {
    res.status(400).json({ error: 'Move required' });
    return;
  }
  const club = await prisma.club.findUnique({ where: { id: clubId } });
  if (!club) {
    res.status(404).json({ error: 'Club not found' });
    return;
  }
  const counts = JSON.parse(club.voteCountsJson || '{}') as Record<string, number>;
  counts[move] = (counts[move] ?? 0) + 1;
  await prisma.club.update({
    where: { id: club.id },
    data: { voteCountsJson: JSON.stringify(counts) },
  });
  res.json({ voteCounts: counts });
});

socialRouter.get('/tournaments', attachUser, async (req: AuthedRequest, res) => {
  const rows = await prisma.tournament.findMany({
    include: {
      entries: { orderBy: { score: 'desc' }, take: 20 },
      _count: { select: { entries: true } },
    },
    orderBy: { startsAt: 'asc' },
  });
  res.json({
    tournaments: rows.map((t) => ({
      id: t.id,
      name: t.name,
      format: t.format,
      variant: t.variant,
      timeClass: t.timeClass,
      timeControl: t.timeControl,
      status: t.status,
      roundsTotal: t.roundsTotal,
      currentRound: t.currentRound,
      startsAt: t.startsAt.toISOString(),
      clubId: t.clubId,
      participantCount: t._count.entries,
      joined: req.user ? t.entries.some((e) => e.userId === req.user!.id) : false,
      standings: t.entries,
    })),
  });
});

socialRouter.post('/tournaments/:id/join', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const tournamentId = String(req.params.id);
  const t = await prisma.tournament.findUnique({ where: { id: tournamentId } });
  if (!t) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }
  const userRating =
    t.timeClass === 'bullet'
      ? req.user!.ratings.bullet
      : t.timeClass === 'rapid'
        ? req.user!.ratings.rapid
        : req.user!.ratings.blitz;

  await prisma.tournamentEntry.upsert({
    where: { tournamentId_userId: { tournamentId: t.id, userId: req.user!.id } },
    update: {},
    create: {
      tournamentId: t.id,
      userId: req.user!.id,
      username: req.user!.username,
      rating: userRating,
    },
  });
  res.json({ ok: true });
});

socialRouter.get('/insights', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const uid = req.user!.id;
  const games = await prisma.game.findMany({
    where: { OR: [{ whiteId: uid }, { blackId: uid }], status: 'finished' },
    take: 200,
  });
  let wins = 0;
  let losses = 0;
  let draws = 0;
  const byTimeClass: Record<string, { w: number; l: number; d: number }> = {};
  const byColor = { w: { w: 0, l: 0, d: 0 }, b: { w: 0, l: 0, d: 0 } };

  for (const g of games) {
    const isWhite = g.whiteId === uid;
    const outcome =
      g.result === '1/2-1/2'
        ? 'd'
        : (isWhite && g.result === '1-0') || (!isWhite && g.result === '0-1')
          ? 'w'
          : 'l';
    if (outcome === 'w') wins++;
    else if (outcome === 'l') losses++;
    else draws++;

    byTimeClass[g.timeClass] = byTimeClass[g.timeClass] ?? { w: 0, l: 0, d: 0 };
    byTimeClass[g.timeClass][outcome]++;
    byColor[isWhite ? 'w' : 'b'][outcome]++;
  }

  const attempts = await prisma.puzzleAttempt.findMany({ where: { userId: uid }, take: 200 });
  const puzzlesSolved = attempts.filter((a) => a.solved).length;

  res.json({
    totalGames: games.length,
    wins,
    losses,
    draws,
    winRate: games.length ? Math.round((wins / games.length) * 100) : 0,
    byTimeClass,
    byColor,
    puzzleStats: { total: attempts.length, solved: puzzlesSolved },
  });
});
