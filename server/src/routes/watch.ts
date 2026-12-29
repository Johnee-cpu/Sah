import { Router } from 'express';
import { gameManager } from '../gameManager.js';
import type { BroadcastSummary } from '@sah/shared';

export const watchRouter = Router();

const FALLBACK_BROADCASTS: BroadcastSummary[] = [
  {
    id: 'bcast-sah-arena',
    name: 'Sah Featured Masters Arena',
    description: 'Top-rated live blitz and rapid battles happening right now on Sah.',
    url: 'https://lichess.org/broadcast',
    ongoing: true,
    source: 'sah',
  },
  {
    id: 'bcast-fide-circuit',
    name: 'International Classical Open',
    description: 'Major classical tournament broadcast feed (connects to Lichess public broadcasts when online).',
    url: 'https://lichess.org/broadcast',
    ongoing: false,
    source: 'lichess',
  },
];

watchRouter.get('/broadcasts', async (_req, res) => {
  const liveGames = gameManager.getActiveLiveGames();
  let broadcasts: BroadcastSummary[] = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch('https://lichess.org/api/broadcast?nb=10', {
      signal: controller.signal,
      headers: { Accept: 'application/x-ndjson' },
    });
    clearTimeout(timer);
    if (resp.ok) {
      const text = await resp.text();
      const lines = text.split('\n').filter(Boolean);
      for (const line of lines.slice(0, 8)) {
        try {
          const item = JSON.parse(line) as {
            tour?: { id: string; name: string; description?: string; url?: string; tier?: number; image?: string };
            rounds?: Array<{ ongoing?: boolean }>;
          };
          if (item.tour) {
            broadcasts.push({
              id: item.tour.id,
              name: item.tour.name,
              description: item.tour.description || 'Live tournament broadcast from Lichess.',
              url: item.tour.url || `https://lichess.org/broadcast/${item.tour.id}`,
              tier: item.tour.tier,
              image: item.tour.image,
              ongoing: Boolean(item.rounds?.some((r) => r.ongoing)),
              source: 'lichess',
            });
          }
        } catch {
          // skip malformed line
        }
      }
    }
  } catch {
    // offline fallback
  }

  if (broadcasts.length === 0) {
    broadcasts = FALLBACK_BROADCASTS;
  }

  res.json({ liveGames, broadcasts });
});
