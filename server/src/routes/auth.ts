import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../firebaseAdmin.js';
import { attachUser, requireAuth, toPublicUser, type AuthedRequest } from '../auth.js';
import { TIER_CONFIGS, type TierId } from '@sah/shared';

export const authRouter = Router();

interface HandoffRecord {
  pollTokenHash: string;
  status: 'pending' | 'completed';
  oauthIdToken?: string;
  oauthAccessToken?: string;
  uid?: string;
  expiresAtMs: number;
}

const memoryHandoffs = new Map<string, HandoffRecord>();
const HANDOFF_TTL_MS = 5 * 60 * 1000;

function sha256Hex(val: string): string {
  return crypto.createHash('sha256').update(val).digest('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

async function saveHandoff(sessionId: string, rec: HandoffRecord): Promise<void> {
  memoryHandoffs.set(sessionId, rec);
  try {
    await db.collection('auth_handoffs').doc(sessionId).set(rec);
  } catch {
    // Keep memory fallback for local dev without Firestore credentials
  }
}

async function readHandoff(sessionId: string): Promise<HandoffRecord | null> {
  try {
    const snap = await db.collection('auth_handoffs').doc(sessionId).get();
    if (snap.exists) return snap.data() as HandoffRecord;
  } catch {
    // Fall back to memory
  }
  return memoryHandoffs.get(sessionId) ?? null;
}

async function deleteHandoff(sessionId: string): Promise<void> {
  memoryHandoffs.delete(sessionId);
  try {
    await db.collection('auth_handoffs').doc(sessionId).delete();
  } catch {
    // ignore
  }
}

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

/**
 * Standalone App Google Sign-In Handoff (macOS DMG, Windows EXE, Android APK, iOS IPA)
 * 1. Standalone app creates a short-lived pending handoff with a secret pollTokenHash.
 * 2. System browser opens https://sah-chess.cloud.run/?app_auth=<sessionId>, signs into Google,
 *    and posts the OAuth credential to /handoff/complete with a verified Firebase ID token.
 * 3. Standalone app polls /handoff/poll with pollToken, receives the one-time OAuth credential,
 *    and signs directly into Firebase Auth inside the standalone app (browser tab closes).
 */
authRouter.post('/handoff/start', async (req, res) => {
  const sessionId = String(req.body?.sessionId || '').trim();
  const pollTokenHash = String(req.body?.pollTokenHash || '').trim().toLowerCase();
  if (!/^[a-zA-Z0-9_-]{16,96}$/.test(sessionId) || !/^[a-f0-9]{64}$/.test(pollTokenHash)) {
    res.status(400).json({ error: 'Invalid handoff session parameters.' });
    return;
  }

  // Prune expired in-memory entries opportunistically
  const now = Date.now();
  for (const [k, v] of memoryHandoffs.entries()) {
    if (v.expiresAtMs < now) memoryHandoffs.delete(k);
  }

  await saveHandoff(sessionId, {
    pollTokenHash,
    status: 'pending',
    expiresAtMs: now + HANDOFF_TTL_MS,
  });
  res.json({ ok: true, expiresInMs: HANDOFF_TTL_MS });
});

authRouter.post('/handoff/complete', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const sessionId = String(req.body?.sessionId || '').trim();
  const oauthIdToken = typeof req.body?.oauthIdToken === 'string' ? req.body.oauthIdToken : '';
  const oauthAccessToken = typeof req.body?.oauthAccessToken === 'string' ? req.body.oauthAccessToken : '';

  if (!/^[a-zA-Z0-9_-]{16,96}$/.test(sessionId)) {
    res.status(400).json({ error: 'Invalid handoff session.' });
    return;
  }
  if (!oauthIdToken && !oauthAccessToken) {
    res.status(400).json({ error: 'Missing Google OAuth credential.' });
    return;
  }

  const existing = await readHandoff(sessionId);
  if (!existing || existing.expiresAtMs < Date.now()) {
    await deleteHandoff(sessionId);
    res.status(410).json({ error: 'Sign-in link expired. Please start sign-in again from the Sah app.' });
    return;
  }

  await saveHandoff(sessionId, {
    ...existing,
    status: 'completed',
    oauthIdToken: oauthIdToken || undefined,
    oauthAccessToken: oauthAccessToken || undefined,
    uid: req.uid,
  });
  res.json({ ok: true });
});

authRouter.post('/handoff/poll', async (req, res) => {
  const sessionId = String(req.body?.sessionId || '').trim();
  const pollToken = String(req.body?.pollToken || '').trim();
  if (!/^[a-zA-Z0-9_-]{16,96}$/.test(sessionId) || pollToken.length < 16) {
    res.status(400).json({ status: 'invalid' });
    return;
  }

  const rec = await readHandoff(sessionId);
  if (!rec || rec.expiresAtMs < Date.now()) {
    await deleteHandoff(sessionId);
    res.json({ status: 'expired' });
    return;
  }

  const providedHash = sha256Hex(pollToken);
  if (!timingSafeHexEqual(providedHash, rec.pollTokenHash)) {
    res.status(403).json({ status: 'forbidden' });
    return;
  }

  if (rec.status !== 'completed') {
    res.json({ status: 'pending' });
    return;
  }

  // Single-use: immediately delete upon delivery
  await deleteHandoff(sessionId);
  res.json({
    status: 'completed',
    oauthIdToken: rec.oauthIdToken || null,
    oauthAccessToken: rec.oauthAccessToken || null,
  });
});
