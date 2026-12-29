import { Router } from 'express';
import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../firebaseAdmin.js';
import { attachUser, requireAuth, type AuthedRequest } from '../auth.js';
import { hasFeature, type TierId } from '@sah/shared';

export const socialRouter = Router();

socialRouter.get('/leaderboards', async (req, res) => {
  const mode = String(req.query.mode || 'blitz');
  const allowed = ['bullet', 'blitz', 'rapid', 'puzzle'];
  const key = allowed.includes(mode) ? mode : 'blitz';

  const snap = await db.collection('users').limit(50).get();
  const players = snap.docs
    .map((d) => {
      const u = d.data() as Record<string, unknown>;
      const ratings = (u.ratings as Record<string, number>) ?? {};
      return {
        id: String(u.uid || d.id),
        username: String(u.username || 'player'),
        displayName: String(u.displayName || 'Player'),
        title: (u.title as string | null) ?? null,
        country: String(u.country || 'UN'),
        avatarColor: String(u.avatarColor || '#10b981'),
        rating: Number(ratings[key] ?? 1500),
      };
    })
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 25);

  res.json({ mode: key, players });
});

socialRouter.get('/friends', attachUser, async (req: AuthedRequest, res) => {
  const usersSnap = await db.collection('users').limit(30).get();
  const allUsers = usersSnap.docs.map((d) => {
    const u = d.data() as Record<string, unknown>;
    const ratings = (u.ratings as Record<string, number>) ?? {};
    return {
      id: String(u.uid || d.id),
      username: String(u.username || 'player'),
      displayName: String(u.displayName || 'Player'),
      title: (u.title as string | null) ?? null,
      ratingBlitz: Number(ratings.blitz ?? 1500),
      avatarColor: String(u.avatarColor || '#10b981'),
    };
  });

  if (!req.uid) {
    res.json({ friends: [], suggestions: allUsers.slice(0, 8) });
    return;
  }

  const relSnap = await db.collection('friendships').where('fromId', '==', req.uid).get();
  const friendIds = new Set(relSnap.docs.map((d) => String(d.data().toId)));
  const friends = allUsers.filter((u) => friendIds.has(u.id));
  const suggestions = allUsers.filter((u) => u.id !== req.uid && !friendIds.has(u.id)).slice(0, 8);
  res.json({ friends, suggestions });
});

socialRouter.post('/friends/:targetId', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const targetId = String(req.params.targetId);
  if (targetId === req.uid) {
    res.status(400).json({ error: 'Cannot add yourself' });
    return;
  }
  await db.collection('friendships').doc(`${req.uid}_${targetId}`).set({
    fromId: req.uid!,
    toId: targetId,
    status: 'accepted',
    createdAt: new Date().toISOString(),
  });
  res.json({ ok: true });
});

socialRouter.get('/clubs', attachUser, async (req: AuthedRequest, res) => {
  const snap = await db.collection('clubs').limit(50).get();
  const clubs = snap.docs.map((d) => {
    const c = d.data() as Record<string, unknown>;
    const memberIds = Array.isArray(c.memberIds) ? (c.memberIds as string[]) : [];
    return {
      id: d.id,
      name: String(c.name || ''),
      slug: String(c.slug || d.id),
      description: String(c.description || ''),
      ownerId: String(c.ownerId || ''),
      memberCount: Number(c.memberCount ?? memberIds.length),
      joined: req.uid ? memberIds.includes(req.uid) : false,
      voteChessFen: c.voteChessFen ?? null,
      voteChessMoves: c.voteChessMoves ?? null,
      voteCounts: (c.voteCounts as Record<string, number>) ?? {},
      announcements: Array.isArray(c.announcements) ? c.announcements : [],
    };
  });
  res.json({ clubs });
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
    const ownedSnap = await db.collection('clubs').where('ownerId', '==', req.uid!).get();
    if (ownedSnap.size >= maxClubs) {
      res.status(403).json({ error: `Tier limit: max ${maxClubs} owned club(s) on ${tier.toUpperCase()}.` });
      return;
    }
  }
  const slug = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4);
  const ref = db.collection('clubs').doc();
  const club = {
    id: ref.id,
    name: parsed.data.name,
    slug,
    description: parsed.data.description ?? '',
    ownerId: req.uid!,
    memberIds: [req.uid!],
    memberCount: 1,
    voteChessFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    voteChessMoves: '',
    voteCounts: { e4: 1, d4: 1, Nf3: 1 },
    announcements: [],
    createdAt: new Date().toISOString(),
  };
  await ref.set(club);
  res.status(201).json({ club });
});

socialRouter.post('/clubs/:id/join', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const clubId = String(req.params.id);
  const ref = db.collection('clubs').doc(clubId);
  const snap = await ref.get();
  if (!snap.exists) {
    res.status(404).json({ error: 'Club not found' });
    return;
  }
  const memberIds = Array.isArray(snap.data()?.memberIds) ? (snap.data()?.memberIds as string[]) : [];
  if (!memberIds.includes(req.uid!)) {
    await ref.update({
      memberIds: FieldValue.arrayUnion(req.uid!),
      memberCount: FieldValue.increment(1),
    });
  }
  res.json({ ok: true });
});

socialRouter.post('/clubs/:id/vote', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const clubId = String(req.params.id);
  const move = String(req.body?.move || '').trim().slice(0, 12);
  if (!move) {
    res.status(400).json({ error: 'Move required' });
    return;
  }
  const ref = db.collection('clubs').doc(clubId);
  const snap = await ref.get();
  if (!snap.exists) {
    res.status(404).json({ error: 'Club not found' });
    return;
  }
  const counts = ((snap.data()?.voteCounts as Record<string, number>) ?? {});
  counts[move] = (counts[move] ?? 0) + 1;
  await ref.update({ voteCounts: counts });
  res.json({ voteCounts: counts });
});

socialRouter.get('/tournaments', attachUser, async (req: AuthedRequest, res) => {
  const snap = await db.collection('tournaments').limit(30).get();
  const tournaments = snap.docs.map((d) => {
    const t = d.data() as Record<string, unknown>;
    const pIds = Array.isArray(t.participantIds) ? (t.participantIds as string[]) : [];
    return {
      id: d.id,
      name: t.name,
      format: t.format,
      variant: t.variant,
      timeClass: t.timeClass,
      timeControl: t.timeControl,
      status: t.status,
      roundsTotal: t.roundsTotal,
      currentRound: t.currentRound,
      startsAt: t.startsAt,
      endsAt: t.endsAt ?? null,
      clubId: t.clubId ?? null,
      participantCount: Number(t.participantCount ?? pIds.length),
      standings: Array.isArray(t.standings) ? t.standings : [],
      joined: req.uid ? pIds.includes(req.uid) : false,
    };
  });
  res.json({ tournaments });
});

socialRouter.post('/tournaments/:id/join', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const tournamentId = String(req.params.id);
  const ref = db.collection('tournaments').doc(tournamentId);
  const snap = await ref.get();
  if (!snap.exists) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }
  const data = snap.data() as {
    timeClass?: string;
    participantIds?: string[];
    standings?: Array<Record<string, unknown>>;
  };
  const pIds = Array.isArray(data.participantIds) ? data.participantIds : [];
  if (!pIds.includes(req.uid!)) {
    const rating =
      data.timeClass === 'bullet'
        ? req.user!.ratings.bullet
        : data.timeClass === 'rapid'
          ? req.user!.ratings.rapid
          : req.user!.ratings.blitz;
    const standings = Array.isArray(data.standings) ? data.standings : [];
    standings.push({
      userId: req.uid!,
      username: req.user!.username,
      rating,
      score: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      streak: 0,
    });
    await ref.update({
      participantIds: FieldValue.arrayUnion(req.uid!),
      participantCount: FieldValue.increment(1),
      standings,
    });
  }
  res.json({ ok: true });
});

socialRouter.get('/insights', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const uid = req.uid!;
  const [gamesSnap, attemptsSnap] = await Promise.all([
    db.collection('games').orderBy('updatedAt', 'desc').limit(150).get(),
    db.collection('puzzleAttempts').where('ownerId', '==', uid).limit(200).get(),
  ]);

  let wins = 0;
  let losses = 0;
  let draws = 0;
  const byTimeClass: Record<string, { w: number; l: number; d: number }> = {};
  const byColor = { w: { w: 0, l: 0, d: 0 }, b: { w: 0, l: 0, d: 0 } };
  let totalGames = 0;

  for (const doc of gamesSnap.docs) {
    const g = doc.data();
    if (g.whiteId !== uid && g.blackId !== uid) continue;
    if (g.status !== 'finished') continue;
    totalGames++;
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
    const tc = String(g.timeClass || 'blitz');
    byTimeClass[tc] = byTimeClass[tc] ?? { w: 0, l: 0, d: 0 };
    byTimeClass[tc][outcome]++;
    byColor[isWhite ? 'w' : 'b'][outcome]++;
  }

  const attempts = attemptsSnap.docs.map((d) => d.data());
  const puzzlesSolved = attempts.filter((a) => a.solved).length;

  res.json({
    totalGames,
    wins,
    losses,
    draws,
    winRate: totalGames ? Math.round((wins / totalGames) * 100) : 0,
    byTimeClass,
    byColor,
    puzzleStats: { total: attempts.length, solved: puzzlesSolved },
  });
});
