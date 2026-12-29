import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma.js';
import type { TierId, UserPublic } from '@sah/shared';

const JWT_SECRET = process.env.JWT_SECRET || 'sah-dev-secret-change-in-production';
export const COOKIE_NAME = 'sah_session';

export interface SessionPayload {
  sub: string;
  username: string;
  isGuest: boolean;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signSession(payload: SessionPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
}

export function verifySession(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionPayload;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export function toPublicUser(user: {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  isGuest: boolean;
  tier: string;
  country: string;
  title: string | null;
  bio: string | null;
  avatarColor: string;
  ratingUltraBullet: number;
  ratingBullet: number;
  ratingBlitz: number;
  ratingRapid: number;
  ratingClassical: number;
  ratingDaily: number;
  ratingPuzzle: number;
  rdBullet: number;
  rdBlitz: number;
  rdRapid: number;
  rdClassical: number;
  rdDaily: number;
  streakDays: number;
  createdAt: Date;
}): UserPublic {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email ?? undefined,
    isGuest: user.isGuest,
    tier: (['free', 'plus', 'pro'].includes(user.tier) ? user.tier : 'free') as TierId,
    country: user.country,
    title: user.title,
    bio: user.bio,
    avatarColor: user.avatarColor,
    ratings: {
      ultrabullet: user.ratingUltraBullet,
      bullet: user.ratingBullet,
      blitz: user.ratingBlitz,
      rapid: user.ratingRapid,
      classical: user.ratingClassical,
      daily: user.ratingDaily,
      puzzle: user.ratingPuzzle,
    },
    ratingRd: {
      bullet: user.rdBullet,
      blitz: user.rdBlitz,
      rapid: user.rdRapid,
      classical: user.rdClassical,
      daily: user.rdDaily,
    },
    streakDays: user.streakDays,
    createdAt: user.createdAt.toISOString(),
  };
}

export interface AuthedRequest extends Request {
  user?: UserPublic;
}

export async function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    const cookieToken = req.cookies?.[COOKIE_NAME] as string | undefined;
    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const token = cookieToken || bearer;
    if (!token) return next();

    const payload = verifySession(token);
    if (!payload) return next();

    const dbUser = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (dbUser) {
      req.user = toPublicUser(dbUser);
    }
  } catch {
    // ignore invalid session lookup
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}
