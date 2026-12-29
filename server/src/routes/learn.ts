import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { attachUser, requireAuth, type AuthedRequest } from '../auth.js';
import { BUNDLED_OPENINGS, STANDARD_FEN, getNextBookMoves } from '@sah/shared';

export const learnRouter = Router();

learnRouter.get('/studies', attachUser, async (req: AuthedRequest, res) => {
  const rows = await prisma.study.findMany({
    where: req.user
      ? { OR: [{ isPublic: true }, { ownerId: req.user.id }] }
      : { isPublic: true },
    include: { chapters: { orderBy: { order: 'asc' } } },
    orderBy: { updatedAt: 'desc' },
  });
  res.json({
    studies: rows.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      ownerId: s.ownerId,
      ownerName: s.ownerName,
      isPublic: s.isPublic,
      tags: JSON.parse(s.tagsJson || '[]'),
      chapters: s.chapters,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    })),
  });
});

learnRouter.post('/studies', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const parsed = z.object({
    title: z.string().min(2).max(80),
    description: z.string().max(400).optional(),
    isPublic: z.boolean().default(true),
    initialChapterTitle: z.string().max(80).optional(),
    fen: z.string().optional(),
    pgn: z.string().optional(),
    notes: z.string().optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid study data' });
    return;
  }
  const d = parsed.data;
  const study = await prisma.study.create({
    data: {
      title: d.title,
      description: d.description ?? '',
      ownerId: req.user!.id,
      ownerName: req.user!.username,
      isPublic: d.isPublic,
      tagsJson: JSON.stringify(['custom']),
      chapters: {
        create: {
          title: d.initialChapterTitle || 'Chapter 1',
          fen: d.fen || STANDARD_FEN,
          pgn: d.pgn || '',
          notes: d.notes || '',
          order: 0,
        },
      },
    },
    include: { chapters: true },
  });
  res.status(201).json({ study: { ...study, tags: JSON.parse(study.tagsJson) } });
});

learnRouter.post('/studies/:id/chapters', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const studyId = String(req.params.id);
  const study = await prisma.study.findUnique({
    where: { id: studyId },
    include: { chapters: true },
  });
  if (!study) {
    res.status(404).json({ error: 'Study not found' });
    return;
  }
  if (study.ownerId !== req.user!.id) {
    res.status(403).json({ error: 'Only the study owner can add chapters' });
    return;
  }
  const chapter = await prisma.studyChapter.create({
    data: {
      studyId: study.id,
      title: String(req.body?.title || `Chapter ${study.chapters.length + 1}`),
      fen: String(req.body?.fen || STANDARD_FEN),
      pgn: String(req.body?.pgn || ''),
      notes: String(req.body?.notes || ''),
      order: study.chapters.length,
    },
  });
  res.status(201).json({ chapter });
});

learnRouter.patch('/chapters/:chapterId', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const chapterId = String(req.params.chapterId);
  const ch = await prisma.studyChapter.findUnique({
    where: { id: chapterId },
    include: { study: true },
  });
  if (!ch) {
    res.status(404).json({ error: 'Chapter not found' });
    return;
  }
  if (ch.study.ownerId !== req.user!.id) {
    res.status(403).json({ error: 'Not authorized' });
    return;
  }
  const updated = await prisma.studyChapter.update({
    where: { id: ch.id },
    data: {
      title: typeof req.body?.title === 'string' ? req.body.title : ch.title,
      fen: typeof req.body?.fen === 'string' ? req.body.fen : ch.fen,
      pgn: typeof req.body?.pgn === 'string' ? req.body.pgn : ch.pgn,
      notes: typeof req.body?.notes === 'string' ? req.body.notes : ch.notes,
    },
  });
  res.json({ chapter: updated });
});

/** Opening explorer: bundled ECO book + optional live Lichess Masters/Community sync */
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
      // Fallback cleanly to bundled ECO DB when offline or blocked
    }
  }

  res.json({
    openings: BUNDLED_OPENINGS,
    bookMoves: nextBook,
    lichessMoves,
  });
});
