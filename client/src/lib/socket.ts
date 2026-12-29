import { io, type Socket } from 'socket.io-client';

const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '');

let memoryToken: string | null = null;

/**
 * Per-tab persistent token (survives mobile app-switching and reloads in the same tab,
 * while staying distinct across separate browser tabs so 2-tab testing works).
 */
export function getClientToken(): string {
  try {
    const existing = sessionStorage.getItem('sah_tab_token');
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tok_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem('sah_tab_token', created);
    return created;
  } catch {
    if (!memoryToken) {
      memoryToken = `tok_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    }
    return memoryToken;
  }
}

let singleton: Socket | null = null;

export function getSocket(): Socket {
  if (!singleton) {
    const clientToken = getClientToken();
    singleton = io(API_ORIGIN || undefined, {
      path: '/socket.io',
      withCredentials: true,
      autoConnect: true,
      transports: ['websocket', 'polling'],
      auth: { clientToken },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 4000,
    });
  }
  return singleton;
}
