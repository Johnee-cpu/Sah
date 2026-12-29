import React, { useEffect, useState } from 'react';
import { ExternalLink, Eye, Radio, RefreshCw } from 'lucide-react';
import type { BroadcastSummary, GameRecord } from '@sah/shared';
import { ChessBoard } from '../components/ChessBoard';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';

export const WatchPage: React.FC = () => {
  const { settings, openInAnalyze } = useApp();
  const t = getPack(settings.language);
  const [liveGames, setLiveGames] = useState<GameRecord[]>([]);
  const [broadcasts, setBroadcasts] = useState<BroadcastSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ liveGames: GameRecord[]; broadcasts: BroadcastSummary[] }>('/api/watch/broadcasts');
      setLiveGames(data.liveGames || []);
      setBroadcasts(data.broadcasts || []);
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2"><Radio size={22} className="text-[var(--danger)]" /> {t.watch.title}</h1>
          <p className="text-xs text-[var(--fg-muted)]">{t.watch.subtitle}</p>
        </div>
        <button onClick={load} className="sah-btn-ghost px-3 py-2 text-xs flex items-center gap-1.5">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {t.watch.refresh}
        </button>
      </div>

      {/* Live Sah Games */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
          <Eye size={14} /> {t.watch.activeSahGames} ({liveGames.length})
        </h2>
        {liveGames.length === 0 ? (
          <div className="sah-card p-6 text-center text-sm text-[var(--fg-muted)]">
            {t.watch.noLiveGames}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {liveGames.map((g) => (
              <div key={g.id} className="sah-card p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold truncate">{g.whiteName} vs {g.blackName}</span>
                  <span className="font-mono-num text-[var(--accent)]">{g.timeControl}</span>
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
                  className="sah-btn-ghost w-full py-1.5 text-xs"
                >
                  {t.watch.openInAnalyze}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Public Broadcasts */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">{t.watch.tournamentBroadcasts}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {broadcasts.map((b) => (
            <div key={b.id} className="sah-card p-5 flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-base leading-snug">{b.name}</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                  b.ongoing ? 'bg-red-500/20 text-red-400' : 'bg-[var(--bg-elev)] text-[var(--fg-muted)]'
                }`}>
                  {b.ongoing ? t.common.live : b.source}
                </span>
              </div>
              <p className="text-xs text-[var(--fg-muted)] line-clamp-3 flex-1">{b.description}</p>
              <a
                href={b.url}
                target="_blank"
                rel="noreferrer"
                className="sah-btn-ghost px-3 py-2 text-xs inline-flex items-center justify-center gap-1.5 w-fit"
              >
                {t.watch.followBroadcast} <ExternalLink size={12} />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
