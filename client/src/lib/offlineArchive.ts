import type { GameRecord } from '@sah/shared';

export interface OfflinePlayerStats {
  gamesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  puzzleRating: number;
  puzzleSolved: number;
  puzzleAttempted: number;
  puzzleBestStreak: number;
  puzzleCurrentStreak: number;
  updatedAt: string;
}

const DB_NAME = 'sah_offline_db';
const DB_VERSION = 1;
const STORE_GAMES = 'games';
const LS_GAMES_KEY = 'sah_offline_games_v1';
const LS_STATS_KEY = 'sah_offline_stats_v1';
const MAX_GAMES = 200;

const DEFAULT_STATS: OfflinePlayerStats = {
  gamesPlayed: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  puzzleRating: 1200,
  puzzleSolved: 0,
  puzzleAttempted: 0,
  puzzleBestStreak: 0,
  puzzleCurrentStreak: 0,
  updatedAt: new Date(0).toISOString(),
};

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_GAMES)) {
          const store = db.createObjectStore(STORE_GAMES, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readLocalStorageGames(): GameRecord[] {
  try {
    const raw = localStorage.getItem(LS_GAMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStorageGames(games: GameRecord[]): void {
  try {
    localStorage.setItem(LS_GAMES_KEY, JSON.stringify(games.slice(0, MAX_GAMES)));
  } catch {
    // ignore quota errors
  }
}

export async function saveOfflineGame(game: GameRecord): Promise<void> {
  // Always mirror in localStorage as fast fallback
  const existing = readLocalStorageGames().filter((g) => g.id !== game.id);
  writeLocalStorageGames([game, ...existing].slice(0, MAX_GAMES));

  const db = await openIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_GAMES, 'readwrite');
      tx.objectStore(STORE_GAMES).put(game);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadOfflineGames(limit = 50): Promise<GameRecord[]> {
  const db = await openIdb();
  if (db) {
    const fromIdb = await new Promise<GameRecord[]>((resolve) => {
      try {
        const tx = db.transaction(STORE_GAMES, 'readonly');
        const req = tx.objectStore(STORE_GAMES).getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? (req.result as GameRecord[]) : [];
          rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          resolve(rows.slice(0, limit));
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
    if (fromIdb.length > 0) return fromIdb;
  }
  return readLocalStorageGames().slice(0, limit);
}

export function mergeGameArchives(serverGames: GameRecord[], offlineGames: GameRecord[], limit = 30): GameRecord[] {
  const map = new Map<string, GameRecord>();
  for (const g of serverGames) map.set(g.id, g);
  for (const g of offlineGames) {
    if (!map.has(g.id)) map.set(g.id, g);
  }
  return Array.from(map.values())
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, limit);
}

export function loadOfflineStats(): OfflinePlayerStats {
  try {
    const raw = localStorage.getItem(LS_STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveOfflineStats(stats: OfflinePlayerStats): OfflinePlayerStats {
  const next = { ...stats, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(LS_STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function recordOfflineGameResult(outcome: 'win' | 'draw' | 'loss'): OfflinePlayerStats {
  const cur = loadOfflineStats();
  return saveOfflineStats({
    ...cur,
    gamesPlayed: cur.gamesPlayed + 1,
    wins: cur.wins + (outcome === 'win' ? 1 : 0),
    draws: cur.draws + (outcome === 'draw' ? 1 : 0),
    losses: cur.losses + (outcome === 'loss' ? 1 : 0),
  });
}

export function recordOfflinePuzzleAttempt(solved: boolean, puzzleRating = 1200): OfflinePlayerStats {
  const cur = loadOfflineStats();
  // Simple Elo-style local delta so offline puzzle rating moves sensibly
  const expected = 1 / (1 + Math.pow(10, (puzzleRating - cur.puzzleRating) / 400));
  const score = solved ? 1 : 0;
  const nextRating = Math.max(400, Math.min(3200, Math.round(cur.puzzleRating + 24 * (score - expected))));
  const nextStreak = solved ? cur.puzzleCurrentStreak + 1 : 0;
  return saveOfflineStats({
    ...cur,
    puzzleRating: nextRating,
    puzzleSolved: cur.puzzleSolved + (solved ? 1 : 0),
    puzzleAttempted: cur.puzzleAttempted + 1,
    puzzleCurrentStreak: nextStreak,
    puzzleBestStreak: Math.max(cur.puzzleBestStreak, nextStreak),
  });
}
