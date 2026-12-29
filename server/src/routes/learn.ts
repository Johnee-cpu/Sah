import { Router } from 'express';
import { z } from 'zod';
import { db } from '../firebaseAdmin.js';
import { attachUser, requireAuth, type AuthedRequest } from '../auth.js';
import { BUNDLED_OPENINGS, STANDARD_FEN, getNextBookMoves } from '@sah/shared';

export const learnRouter = Router();

learnRouter.get('/studies', attachUser, async (req: AuthedRequest, res) => {
  const snap = await db.collection('studies').orderBy('updatedAt', 'desc').limit(50).get();
  const studies = snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Record<string, unknown>)
    .filter((s) => s.isPublic === true || (Boolean(req.uid) && s.ownerId === req.uid));
  res.json({ studies });
});

learnRouter.post('/studies', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const parsed = z.object({
    title: z.string().min(2).max(120),
    description: z.string().max(600).optional(),
    isPublic: z.boolean().default(true),
    initialChapterTitle: z.string().max(80).optional(),
    fen: z.string().max(120).optional(),
    pgn: z.string().max(20000).optional(),
    notes: z.string().max(4000).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid study data' });
    return;
  }
  const d = parsed.data;
  const now = new Date().toISOString();
  const ref = db.collection('studies').doc();
  const study = {
    id: ref.id,
    title: d.title,
    description: d.description ?? '',
    ownerId: req.uid!,
    ownerName: req.user!.displayName || req.user!.username,
    isPublic: d.isPublic,
    tags: ['custom'],
    chapters: [
      {
        id: `ch_${Date.now()}`,
        studyId: ref.id,
        title: d.initialChapterTitle || 'Chapter 1',
        fen: d.fen || STANDARD_FEN,
        pgn: d.pgn || '',
        notes: d.notes || '',
        order: 0,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
  await ref.set(study);
  res.status(201).json({ study });
});

learnRouter.post('/studies/:id/chapters', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const studyId = String(req.params.id);
  const parsed = z.object({
    title: z.string().min(1).max(80).optional(),
    fen: z.string().max(120).optional(),
    pgn: z.string().max(20000).optional(),
    notes: z.string().max(4000).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid chapter payload' });
    return;
  }
  const ref = db.collection('studies').doc(studyId);
  const snap = await ref.get();
  if (!snap.exists) {
    res.status(404).json({ error: 'Study not found' });
    return;
  }
  const data = snap.data() as { ownerId?: string; chapters?: Array<Record<string, unknown>> };
  if (data.ownerId !== req.uid) {
    res.status(403).json({ error: 'Only the study owner can add chapters' });
    return;
  }
  const chapters = Array.isArray(data.chapters) ? data.chapters : [];
  if (chapters.length >= 50) {
    res.status(400).json({ error: 'Maximum 50 chapters per study reached' });
    return;
  }
  const chapter = {
    id: `ch_${Date.now()}`,
    studyId,
    title: parsed.data.title || `Chapter ${chapters.length + 1}`,
    fen: parsed.data.fen || STANDARD_FEN,
    pgn: parsed.data.pgn || '',
    notes: parsed.data.notes || '',
    order: chapters.length,
  };
  chapters.push(chapter);
  await ref.update({ chapters, updatedAt: new Date().toISOString() });
  res.status(201).json({ chapter });
});

learnRouter.get('/explorer', async (req, res) => {
  const movesParam = typeof req.query.moves === 'string' ? req.query.moves.trim() : '';
  const sanMoves = movesParam ? movesParam.split(',').map((m) => m.trim()).filter(Boolean) : [];
  const nextBook = getNextBookMoves(sanMoves);
  const fen = typeof req.query.fen === 'string' ? req.query.fen : STANDARD_FEN;

  let lichessMoves: Array<{ san: string; white: number; draws: number; black: number; averageRating?: number }> = [];
  if (req.query.live === 'true') {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const url = `https://explorer.lichess.ovh/lichess?variant=standard&fen=${encodeURIComponent(fen)}&topGames=0&recentGames=0`;
      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (resp.ok) {
        const data = (await resp.json()) as {
          moves?: Array<{ san: string; white: number; draws: number; black: number; averageRating?: number }>;
        };
        lichessMoves = (data.moves ?? []).slice(0, 8);
      }
    } catch {
      // Fallback cleanly to bundled ECO DB
    }
  }

  res.json({ openings: BUNDLED_OPENINGS, bookMoves: nextBook, lichessMoves });
});
