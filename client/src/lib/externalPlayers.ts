export interface FeaturedPlayer {
  name: string;
  title: string;
  chessCom?: string;
  lichess?: string;
}

export const FEATURED_PLAYERS: FeaturedPlayer[] = [
  { name: 'Magnus Carlsen', title: 'GM', chessCom: 'MagnusCarlsen', lichess: 'DrNykterstein' },
  { name: 'Hikaru Nakamura', title: 'GM', chessCom: 'Hikaru', lichess: 'TSMFTXH' },
  { name: 'Gukesh D', title: 'GM', chessCom: 'GukeshDommaraju', lichess: 'GukeshD' },
  { name: 'Fabiano Caruana', title: 'GM', chessCom: 'FabianoCaruana', lichess: 'Bombegranate' },
  { name: 'Alireza Firouzja', title: 'GM', chessCom: 'Firouzja2003', lichess: 'alireza2003' },
  { name: 'R Praggnanandhaa', title: 'GM', chessCom: 'rpragchess', lichess: 'Praggnanandhaa' },
  { name: 'Ian Nepomniachtchi', title: 'GM', chessCom: 'lachesisQ', lichess: 'Nepomniachtchi' },
];

export interface ExternalGameSummary {
  id: string;
  source: 'chesscom' | 'lichess';
  white: string;
  whiteRating?: number;
  black: string;
  blackRating?: number;
  result: string;
  timeControl?: string;
  date?: string;
  pgn: string;
  url?: string;
}

export interface LichessTvChannel {
  channel: string;
  gameId: string;
  userName: string;
  rating?: number;
  title?: string;
}

async function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 9000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchChessComRecentGames(username: string, limit = 12): Promise<ExternalGameSummary[]> {
  const clean = username.trim().toLowerCase();
  if (!clean) return [];
  const archRes = await fetchWithTimeout(`https://api.chess.com/pub/player/${encodeURIComponent(clean)}/games/archives`);
  if (!archRes.ok) throw new Error(`Chess.com archives error (${archRes.status})`);
  const archData = (await archRes.json()) as { archives?: string[] };
  const archives = archData.archives || [];
  if (archives.length === 0) return [];

  const collected: ExternalGameSummary[] = [];
  for (let i = archives.length - 1; i >= 0 && collected.length < limit; i--) {
    const mRes = await fetchWithTimeout(archives[i]);
    if (!mRes.ok) continue;
    const mData = (await mRes.json()) as {
      games?: Array<{
        url?: string;
        pgn?: string;
        end_time?: number;
        time_control?: string;
        white?: { username?: string; rating?: number; result?: string };
        black?: { username?: string; rating?: number; result?: string };
      }>;
    };
    const games = (mData.games || []).slice().reverse();
    for (const g of games) {
      if (!g.pgn) continue;
      const wRes = g.white?.result;
      const bRes = g.black?.result;
      const result = wRes === 'win' ? '1-0' : bRes === 'win' ? '0-1' : '1/2-1/2';
      collected.push({
        id: g.url || `cc-${g.end_time}-${collected.length}`,
        source: 'chesscom',
        white: g.white?.username || 'White',
        whiteRating: g.white?.rating,
        black: g.black?.username || 'Black',
        blackRating: g.black?.rating,
        result,
        timeControl: g.time_control,
        date: g.end_time ? new Date(g.end_time * 1000).toISOString().slice(0, 10) : undefined,
        pgn: g.pgn,
        url: g.url,
      });
      if (collected.length >= limit) break;
    }
  }
  return collected;
}

export async function fetchLichessRecentGames(username: string, limit = 12): Promise<ExternalGameSummary[]> {
  const clean = username.trim();
  if (!clean) return [];
  const res = await fetchWithTimeout(
    `https://lichess.org/api/games/user/${encodeURIComponent(clean)}?max=${limit}&pgnInJson=true&opening=false&clocks=false&evals=false`,
    { headers: { Accept: 'application/x-ndjson' } }
  );
  if (!res.ok) throw new Error(`Lichess games error (${res.status})`);
  const text = await res.text();
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const out: ExternalGameSummary[] = [];
  for (const line of lines) {
    try {
      const g = JSON.parse(line) as {
        id: string;
        winner?: 'white' | 'black';
        createdAt?: number;
        speed?: string;
        pgn?: string;
        players?: {
          white?: { user?: { name?: string }; rating?: number };
          black?: { user?: { name?: string }; rating?: number };
        };
      };
      if (!g.pgn) continue;
      out.push({
        id: `li-${g.id}`,
        source: 'lichess',
        white: g.players?.white?.user?.name || 'White',
        whiteRating: g.players?.white?.rating,
        black: g.players?.black?.user?.name || 'Black',
        blackRating: g.players?.black?.rating,
        result: g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : '1/2-1/2',
        timeControl: g.speed,
        date: g.createdAt ? new Date(g.createdAt).toISOString().slice(0, 10) : undefined,
        pgn: g.pgn,
        url: `https://lichess.org/${g.id}`,
      });
    } catch {
      // ignore malformed NDJSON line
    }
  }
  return out;
}

export async function fetchLichessGamePgn(gameId: string): Promise<string> {
  const res = await fetchWithTimeout(`https://lichess.org/game/export/${encodeURIComponent(gameId)}?evals=0&clocks=0`);
  if (!res.ok) throw new Error(`Lichess export error (${res.status})`);
  return res.text();
}

export async function fetchLichessTvChannels(): Promise<LichessTvChannel[]> {
  const res = await fetchWithTimeout('https://lichess.org/api/tv/channels');
  if (!res.ok) throw new Error(`Lichess TV error (${res.status})`);
  const data = (await res.json()) as Record<
    string,
    { gameId?: string; user?: { name?: string; title?: string }; rating?: number }
  >;
  const out: LichessTvChannel[] = [];
  for (const [channel, info] of Object.entries(data || {})) {
    if (!info?.gameId) continue;
    out.push({
      channel,
      gameId: info.gameId,
      userName: info.user?.name || 'Live Player',
      rating: info.rating,
      title: info.user?.title,
    });
  }
  return out;
}
