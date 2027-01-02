import React, { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Eye, Microscope, Radio, RefreshCw, Tv } from 'lucide-react';
import { Chess } from 'chess.js';
import type { BroadcastSummary, GameRecord } from '@sah/shared';
import { ChessBoard } from '../components/ChessBoard';
import { apiFetch } from '../lib/api';
import { fetchLichessGamePgn, fetchLichessTvChannels, type LichessTvChannel } from '../lib/externalPlayers';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';

export const WatchPage: React.FC = () => {
  const { settings, openInAnalyze, openInStudy } = useApp();
  const t = getPack(settings.language);
  const [liveGames, setLiveGames] = useState<GameRecord[]>([]);
  const [broadcasts, setBroadcasts] = useState<BroadcastSummary[]>([]);
  const [tvChannels, setTvChannels] = useState<LichessTvChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [tvBusyId, setTvBusyId] = useState<string | null>(null);
  const [tvMsg, setTvMsg] = useState('');

  const load = async () => {
    setLoading(true);
    setTvMsg('');
    const [watchRes, tvRes] = await Promise.allSettled([
      apiFetch<{ liveGames: GameRecord[]; broadcasts: BroadcastSummary[] }>('/api/watch/broadcasts'),
      fetchLichessTvChannels(),
    ]);
    if (watchRes.status === 'fulfilled') {
      setLiveGames(watchRes.value.liveGames || []);
      setBroadcasts(watchRes.value.broadcasts || []);
    }
    if (tvRes.status === 'fulfilled') {
      setTvChannels(tvRes.value.slice(0, 8));
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const openTvGame = async (ch: LichessTvChannel, target: 'analyze' | 'study') => {
    setTvBusyId(ch.gameId);
    setTvMsg('');
    try {
      const pgn = await fetchLichessGamePgn(ch.gameId);
      const c = new Chess();
      c.loadPgn(pgn);
      if (target === 'analyze') {
        openInAnalyze({ initialFen: c.header()?.FEN ?? undefined, moves: c.history() });
      } else {
        openInStudy({
          title: `Lichess TV — ${ch.channel} (${ch.userName})`,
          fen: c.header()?.FEN ?? undefined,
          pgn,
        });
      }
    } catch {
      setTvMsg('Could not load Lichess TV game PGN (offline or rate-limited).');
    } finally {
      setTvBusyId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wider uppercase text-[var(--text-on-wood)] flex items-center gap-2">
            <Radio size={22} className="text-[var(--wood-accent)]" /> {t.watch.title}
          </h1>
          <p className="font-body text-sm text-[var(--text-muted-wood)]">{t.watch.subtitle}</p>
        </div>
        <button onClick={load} className="sah-btn px-3 py-2 text-xs flex items-center gap-1.5">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {t.watch.refresh}
        </button>
      </div>

      {/* Live Sah Games */}
      <section className="space-y-3">
        <h2 className="font-display text-xs font-bold uppercase tracking-widest text-[var(--text-muted-wood)] flex items-center gap-1.5">
          <Eye size={14} /> {t.watch.activeSahGames} ({liveGames.length})
        </h2>
        {liveGames.length === 0 ? (
          <div className="sah-card p-6 text-center font-body text-sm text-[var(--ink-muted)]">
            {t.watch.noLiveGames}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {liveGames.map((g) => (
              <div key={g.id} className="sah-card p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-bold truncate text-[var(--ink)]">{g.whiteName} vs {g.blackName}</span>
                  <span className="sah-clock text-xs text-[var(--forest)]">{g.timeControl}</span>
                </div>
                <ChessBoard
                  fen={g.initialFen}
                  interactive={false}
                  showCoordinates={false}
                  palette={settings.boardPalette}
                  pieceSet={settings.pieceSet}
                />
                <button
                  onClick={() => openInAnalyze({ initialFen: g.initialFen, moves: g.moves, whiteName: g.whiteName, blackName: g.blackName })}
                  className="sah-btn w-full py-1.5 text-xs"
                >
                  {t.watch.openInAnalyze}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Lichess Live TV Channels */}
      {tvChannels.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xs font-bold uppercase tracking-widest text-[var(--text-muted-wood)] flex items-center gap-1.5">
              <Tv size={14} /> Lichess TV ({tvChannels.length})
            </h2>
            {tvMsg && <span className="text-xs text-[var(--wood-accent)] font-semibold">{tvMsg}</span>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {tvChannels.map((ch) => (
              <div key={ch.channel} className="sah-card p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold uppercase text-[10px] tracking-wider px-1.5 py-0.5 rounded-[3px] bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)]">
                    {ch.channel}
                  </span>
                  {ch.rating && <span className="sah-clock text-[11px] text-[var(--ink-muted)]">{ch.rating}</span>}
                </div>
                <div className="font-display font-bold truncate text-[var(--ink)]">
                  {ch.title ? `${ch.title} ` : ''}{ch.userName}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={tvBusyId === ch.gameId}
                    onClick={() => openTvGame(ch, 'analyze')}
                    className="sah-btn py-1.5 min-h-[34px] text-[10px] flex items-center justify-center gap-1"
                  >
                    <Microscope size={11} /> {t.buffer.analyze}
                  </button>
                  <button
                    type="button"
                    disabled={tvBusyId === ch.gameId}
                    onClick={() => openTvGame(ch, 'study')}
                    className="sah-btn py-1.5 min-h-[34px] text-[10px] flex items-center justify-center gap-1"
                  >
                    <BookOpen size={11} /> {t.buffer.study}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Public Broadcasts */}
      <section className="space-y-3">
        <h2 className="font-display text-xs font-bold uppercase tracking-widest text-[var(--text-muted-wood)]">{t.watch.tournamentBroadcasts}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {broadcasts.map((b) => (
            <div key={b.id} className="sah-card p-5 flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display font-bold text-base leading-snug text-[var(--ink)]">{b.name}</h3>
                <span className="px-2 py-0.5 rounded-[4px] font-display text-[10px] font-bold uppercase tracking-wider shrink-0 bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)]">
                  {b.ongoing ? t.common.live : b.source}
                </span>
              </div>
              <p className="font-body text-sm text-[var(--ink-muted)] line-clamp-3 flex-1">{b.description}</p>
              <a
                href={b.url}
                target="_blank"
                rel="noreferrer"
                className="sah-btn px-3 py-2 text-xs inline-flex items-center justify-center gap-1.5 w-fit"
              >
                → {t.watch.followBroadcast} <ExternalLink size={12} />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

