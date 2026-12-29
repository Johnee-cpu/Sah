import type { Request, Response, NextFunction } from 'express';
import { adminAuth, db } from './firebaseAdmin.js';
import type { TierId, UserPublic } from '@sah/shared';

export interface AuthedRequest extends Request {
  user?: UserPublic;
  uid?: string;
}

export function defaultUserDoc(uid: string, displayName: string, photoURL: string | null) {
  const baseName =
    displayName
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 18) || `player_${uid.slice(0, 6)}`;
  const palette = ['#10b981', '#0ea5e9', '#f59e0b', '#f97316', '#14b8a6', '#84cc16'];
  const color = palette[uid.charCodeAt(0) % palette.length];
  const now = new Date().toISOString();
  return {
    uid,
    username: `${baseName}_${uid.slice(0, 4)}`,
    displayName: displayName.slice(0, 40) || 'Player',
    photoURL: photoURL || '',
    tier: 'free' as TierId,
    country: 'UN',
    title: null as string | null,
    bio: '',
    avatarColor: color,
    ratings: {
      ultrabullet: 1500,
      bullet: 1500,
      blitz: 1500,
      rapid: 1500,
      classical: 1500,
      daily: 1500,
      puzzle: 1200,
    },
    streakDays: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export function toPublicUser(doc: Record<string, unknown>, email?: string): UserPublic {
  const r = (doc.ratings as Record<string, number> | undefined) ?? {};
  const tierRaw = String(doc.tier || 'free');
  const tier = (['free', 'plus', 'pro'].includes(tierRaw) ? tierRaw : 'free') as TierId;
  return {
    id: String(doc.uid || ''),
    username: String(doc.username || 'player'),
    displayName: String(doc.displayName || 'Player'),
    email,
    isGuest: false,
    tier,
    country: String(doc.country || 'UN'),
    title: (doc.title as string | null) ?? null,
    bio: String(doc.bio || ''),
    avatarColor: String(doc.avatarColor || '#10b981'),
    ratings: {
      ultrabullet: Number(r.ultrabullet ?? 1500),
      bullet: Number(r.bullet ?? 1500),
      blitz: Number(r.blitz ?? 1500),
      rapid: Number(r.rapid ?? 1500),
      classical: Number(r.classical ?? 1500),
      daily: Number(r.daily ?? 1500),
      puzzle: Number(r.puzzle ?? 1200),
    },
    streakDays: Number(doc.streakDays ?? 0),
    createdAt: String(doc.createdAt || new Date().toISOString()),
  };
}

export async function ensureUserProfile(decoded: {
  uid: string;
  name?: string;
  email?: string;
  picture?: string;
}): Promise<UserPublic> {
  const ref = db.collection('users').doc(decoded.uid);
  const snap = await ref.get();
  if (!snap.exists) {
    const profile = defaultUserDoc(
      decoded.uid,
      decoded.name || `Player ${decoded.uid.slice(0, 5)}`,
      decoded.picture ?? null
    );
    await ref.set(profile);
    if (decoded.email) {
      await db.collection('users_private').doc(decoded.uid).set({
        uid: decoded.uid,
        email: decoded.email,
        createdAt: profile.createdAt,
      });
    }
    return toPublicUser(profile, decoded.email);
  }
  return toPublicUser(snap.data() as Record<string, unknown>, decoded.email);
}

/**
 * Verifies Firebase Auth ID tokens from Authorization: Bearer <token>.
 * Never trusts unsigned tokens or synthetic guest headers.
 */
export async function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return next();
    const idToken = header.slice(7).trim();
    if (!idToken) return next();

    const decoded = await adminAuth.verifyIdToken(idToken);
    req.uid = decoded.uid;
    req.user = await ensureUserProfile({
      uid: decoded.uid,
      name: decoded.name,
      email: decoded.email,
      picture: decoded.picture,
    });
  } catch {
    // Unverified/expired token -> remain unauthenticated
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user || !req.uid) {
    res.status(401).json({ error: 'Please sign in with Google to continue.' });
    return;
  }
  next();
}
