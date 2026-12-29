import { Router } from 'express';
import { db } from '../firebaseAdmin.js';
import { attachUser, requireAuth, toPublicUser, type AuthedRequest } from '../auth.js';
import { TIER_CONFIGS, type TierId } from '@sah/shared';

export const authRouter = Router();

authRouter.get('/me', attachUser, async (req: AuthedRequest, res) => {
  if (!req.user || !req.uid) {
    res.json({ user: null, tiers: TIER_CONFIGS });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  const usageSnap = await db.collection('dailyUsage').doc(`${req.uid}_${today}`).get();
  const usage = usageSnap.exists
    ? usageSnap.data()
    : { gameReviews: 0, puzzleRush: 0, puzzleBattle: 0 };
  res.json({ user: req.user, usage, tiers: TIER_CONFIGS });
});

/** Demo tier switcher for showcasing Free / Plus / Pro configurability */
authRouter.post('/tier', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const tier = req.body?.tier as TierId;
  if (!['free', 'plus', 'pro'].includes(tier)) {
    res.status(400).json({ error: 'Invalid tier' });
    return;
  }
  const ref = db.collection('users').doc(req.uid!);
  await ref.update({ tier, updatedAt: new Date().toISOString() });
  const snap = await ref.get();
  res.json({ user: toPublicUser(snap.data() as Record<string, unknown>, req.user?.email) });
});
