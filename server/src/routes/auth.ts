import { Router } from 'express';
import { z } from 'zod';
import crypto from 'node:crypto';
import { prisma } from '../prisma.js';
import {
  attachUser,
  clearSessionCookie,
  hashPassword,
  requireAuth,
  setSessionCookie,
  signSession,
  toPublicUser,
  verifyPassword,
  type AuthedRequest,
} from '../auth.js';
import { TIER_CONFIGS, type TierId } from '@sah/shared';

export const authRouter = Router();

const registerSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
  displayName: z.string().trim().min(1).max(40).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1), // email or username
  password: z.string().min(1),
});

authRouter.get('/me', attachUser, async (req: AuthedRequest, res) => {
  if (!req.user) {
    res.json({ user: null, tiers: TIER_CONFIGS });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  const usage = await prisma.dailyUsage.findUnique({
    where: { userId_dateKey: { userId: req.user.id, dateKey: today } },
  });
  res.json({
    user: req.user,
    usage: usage ?? { gameReviews: 0, puzzleRush: 0, puzzleBattle: 0 },
    tiers: TIER_CONFIGS,
  });
});

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
    return;
  }
  const { username, email, password, displayName } = parsed.data;
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }] },
  });
  if (existing) {
    res.status(409).json({ error: 'Username or email already exists' });
    return;
  }
  const palette = ['#10b981', '#0ea5e9', '#f59e0b', '#f97316', '#14b8a6', '#84cc16'];
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      username: username.toLowerCase(),
      displayName: displayName || username,
      email: email.toLowerCase(),
      passwordHash,
      isGuest: false,
      tier: 'free',
      avatarColor: palette[Math.floor(Math.random() * palette.length)],
    },
  });
  const token = signSession({ sub: user.id, username: user.username, isGuest: false });
  setSessionCookie(res, token);
  res.status(201).json({ user: toPublicUser(user), token });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide username/email and password' });
    return;
  }
  const id = parsed.data.identifier.toLowerCase();
  const user = await prisma.user.findFirst({
    where: { OR: [{ email: id }, { username: id }] },
  });
  if (!user || !user.passwordHash) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  const token = signSession({ sub: user.id, username: user.username, isGuest: user.isGuest });
  setSessionCookie(res, token);
  res.json({ user: toPublicUser(user), token });
});

authRouter.post('/guest', async (_req, res) => {
  const suffix = crypto.randomBytes(3).toString('hex');
  const username = `guest_${suffix}`;
  const user = await prisma.user.create({
    data: {
      username,
      displayName: `Guest ${suffix.toUpperCase()}`,
      isGuest: true,
      tier: 'free',
      avatarColor: '#64748b',
    },
  });
  const token = signSession({ sub: user.id, username: user.username, isGuest: true });
  setSessionCookie(res, token);
  res.json({ user: toPublicUser(user), token });
});

authRouter.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

/** Demo tier switcher for showcasing Free / Plus / Pro configurability */
authRouter.post('/tier', attachUser, requireAuth, async (req: AuthedRequest, res) => {
  const tier = req.body?.tier as TierId;
  if (!['free', 'plus', 'pro'].includes(tier)) {
    res.status(400).json({ error: 'Invalid tier' });
    return;
  }
  const updated = await prisma.user.update({
    where: { id: req.user!.id },
    data: { tier },
  });
  res.json({ user: toPublicUser(updated) });
});

/** OAuth hook stubs ready for production credentials */
authRouter.get('/oauth/:provider', (req, res) => {
  const { provider } = req.params;
  if (provider === 'google' && process.env.GOOGLE_CLIENT_ID) {
    res.json({ configured: true, message: 'Redirect to Google OAuth consent screen here.' });
    return;
  }
  if (provider === 'lichess' && process.env.LICHESS_CLIENT_ID) {
    res.json({ configured: true, message: 'Redirect to Lichess PKCE OAuth screen here.' });
    return;
  }
  res.status(501).json({
    configured: false,
    message: `OAuth provider "${provider}" is stubbed. Set ${provider.toUpperCase()}_CLIENT_ID in server/.env to enable.`,
  });
});
