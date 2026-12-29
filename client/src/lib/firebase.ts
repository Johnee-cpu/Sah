import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '');
const AUTH_WEB_ORIGIN = API_ORIGIN || 'https://sah-chess.cloud.run';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo:
        u?.providerData?.map((p) => ({ providerId: p.providerId, email: p.email })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/** True when running inside Electron desktop (.dmg / .exe) or Capacitor mobile (.apk / .ipa). */
export function isStandaloneApp(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.sahDesktop?.isDesktop) return true;
  if (window.Capacitor?.isNativePlatform?.()) return true;
  if (window.location.protocol === 'capacitor:' || window.location.protocol === 'file:') return true;
  if (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent)) return true;
  return false;
}

function randomHex(bytes = 24): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256HexClient(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Standard web browser Google Sign-In popup. */
export async function signInWithGoogle(): Promise<User | null> {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return null;
  }
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

/** Web handoff page helper: signs into Google and extracts the Google OAuth tokens for the standalone app. */
export async function signInWithGoogleForAppHandoff(): Promise<{
  user: User;
  firebaseIdToken: string;
  oauthIdToken: string | null;
  oauthAccessToken: string | null;
}> {
  const result = await signInWithPopup(auth, googleProvider);
  const oauth = GoogleAuthProvider.credentialFromResult(result);
  const firebaseIdToken = await result.user.getIdToken();
  return {
    user: result.user,
    firebaseIdToken,
    oauthIdToken: oauth?.idToken ?? null,
    oauthAccessToken: oauth?.accessToken ?? null,
  };
}

/**
 * Standalone app Google Sign-In (macOS DMG, Windows EXE, Android APK, iOS IPA):
 * Opens the system browser to the dedicated handoff page, waits for the single-use Google OAuth credential,
 * signs directly into Firebase Auth inside the standalone app, and brings the app back to focus.
 */
export async function signInWithGoogleStandalone(signal?: AbortSignal): Promise<User> {
  const sessionId = randomHex(20);
  const pollToken = randomHex(24);
  const pollTokenHash = await sha256HexClient(pollToken);

  const startRes = await fetch(`${AUTH_WEB_ORIGIN}/api/auth/handoff/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, pollTokenHash }),
  });
  if (!startRes.ok) {
    throw new Error('Could not connect to Sah sign-in service. Check your internet connection.');
  }

  const handoffUrl = `${AUTH_WEB_ORIGIN}/?app_auth=${encodeURIComponent(sessionId)}`;
  if (window.sahDesktop?.openExternal) {
    await window.sahDesktop.openExternal(handoffUrl);
  } else {
    window.open(handoffUrl, '_blank', 'noopener,noreferrer');
  }

  const deadline = Date.now() + 4 * 60 * 1000;
  while (Date.now() < deadline) {
    if (signal?.aborted) {
      throw new Error('Sign-in cancelled.');
    }
    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, 1200);
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(t);
          resolve();
        },
        { once: true }
      );
    });
    if (signal?.aborted) {
      throw new Error('Sign-in cancelled.');
    }

    try {
      const pollRes = await fetch(`${AUTH_WEB_ORIGIN}/api/auth/handoff/poll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, pollToken }),
      });
      if (!pollRes.ok) continue;
      const data = (await pollRes.json()) as {
        status: 'pending' | 'completed' | 'expired';
        oauthIdToken?: string | null;
        oauthAccessToken?: string | null;
      };
      if (data.status === 'expired') {
        throw new Error('Sign-in session expired. Please try again.');
      }
      if (data.status === 'completed') {
        const credential = GoogleAuthProvider.credential(
          data.oauthIdToken || null,
          data.oauthAccessToken || null
        );
        const signedIn = await signInWithCredential(auth, credential);
        window.sahDesktop?.focusApp?.().catch(() => {});
        return signedIn.user;
      }
    } catch (err) {
      if (err instanceof Error && (err.message.includes('expired') || err.message.includes('cancelled'))) {
        throw err;
      }
      // Transient network hiccup while browser is open -> keep polling
    }
  }

  throw new Error('Sign-in timed out. Please try again.');
}

export async function signOutFirebase() {
  await signOut(auth);
}

export async function getIdToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}
