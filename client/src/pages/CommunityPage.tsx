import React, { useEffect, useState } from 'react';
import { BarChart3, Shield, Trophy, UserPlus, Users, Vote } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { loadOfflineStats } from '../lib/offlineArchive';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';
import { TierBadge } from '../components/TierBadge';
import { hasFeature } from '@sah/shared';

type SocialTab = 'leaderboards' | 'friends' | 'clubs' | 'insights';

export const CommunityPage: React.FC = () => {
  const { user, settings, effectiveTier, setShowAuthModal, setActiveTab } = useApp();
  const t = getPack(settings.language);
  const [sub, setSub] = useState<SocialTab>('leaderboards');

  const [lbMode, setLbMode] = useState<'blitz' | 'rapid' | 'bullet' | 'puzzle'>('blitz');
  const [leaders, setLeaders] = useState<Array<{ id: string; username: string; displayName: string; title?: string; country: string; rating: number; avatarColor: string }>>([]);

  const [friends, setFriends] = useState<Array<{ id: string; username: string; displayName: string; ratingBlitz: number; avatarColor: string }>>([]);
  const [suggestions, setSuggestions] = useState<Array<{ id: string; username: string; displayName: string; ratingBlitz: number; avatarColor: string }>>([]);

  const [clubs, setClubs] = useState<Array<{ id: string; name: string; description: string; memberCount: number; joined?: boolean; voteChessMoves?: string; voteCounts?: Record<string, number> }>>([]);
  const [newClubName, setNewClubName] = useState('');
  const [clubMsg, setClubMsg] = useState('');

  const [insights, setInsights] = useState<{ totalGames: number; wins: number; losses: number; draws: number; winRate: number; puzzleStats: { total: number; solved: number } } | null>(null);

  useEffect(() => {
    if (sub === 'leaderboards') {
      apiFetch<{ players: typeof leaders }>(`/api/social/leaderboards?mode=${lbMode}`)
        .then((d) => setLeaders(d.players))
        .catch(() => {});
    } else if (sub === 'friends') {
      apiFetch<{ friends: typeof friends; suggestions: typeof suggestions }>('/api/social/friends')
        .then((d) => { setFriends(d.friends); setSuggestions(d.suggestions); })
        .catch(() => {});
    } else if (sub === 'clubs') {
      apiFetch<{ clubs: typeof clubs }>('/api/social/clubs')
        .then((d) => setClubs(d.clubs))
        .catch(() => {});
    } else if (sub === 'insights' && user) {
      apiFetch<typeof insights>('/api/social/insights')
        .then((d) => setInsights(d))
        .catch(() => {});
    }
  }, [sub, lbMode, user]);

  const addFriend = async (id: string) => {
    if (!user) { setShowAuthModal(true); return; }
    await apiFetch(`/api/social/friends/${id}`, { method: 'POST' });
    const d = await apiFetch<{ friends: typeof friends; suggestions: typeof suggestions }>('/api/social/friends');
    setFriends(d.friends);
    setSuggestions(d.suggestions);
  };

  const joinClub = async (id: string) => {
    if (!user) { setShowAuthModal(true); return; }
    await apiFetch(`/api/social/clubs/${id}/join`, { method: 'POST' });
    const d = await apiFetch<{ clubs: typeof clubs }>('/api/social/clubs');
    setClubs(d.clubs);
  };

  const voteMove = async (clubId: string, move: string) => {
    if (!user) { setShowAuthModal(true); return; }
    const res = await apiFetch<{ voteCounts: Record<string, number> }>(`/api/social/clubs/${clubId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ move }),
    });
    setClubs((prev) => prev.map((c) => (c.id === clubId ? { ...c, voteCounts: res.voteCounts } : c)));
  };

  const createClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { setShowAuthModal(true); return; }
    setClubMsg('');
    try {
      await apiFetch('/api/social/clubs', {
        method: 'POST',
        body: JSON.stringify({ name: newClubName, description: 'Sah Club' }),
      });
      setNewClubName('');
      const d = await apiFetch<{ clubs: typeof clubs }>('/api/social/clubs');
      setClubs(d.clubs);
      setClubMsg(t.community.clubCreated);
    } catch (err) {
      setClubMsg(err instanceof Error ? err.message : t.auth.signInFailed);
    }
  };

  const canDeepInsights = hasFeature(effectiveTier, 'deepInsights');

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wider uppercase text-[var(--text-on-wood)] flex items-center gap-2">
            <Users size={22} className="text-[var(--wood-accent)]" /> {t.community.title}
          </h1>
          <p className="font-body text-sm text-[var(--text-muted-wood)]">{t.community.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'leaderboards', label: t.community.leaderboards, icon: Trophy },
            { id: 'friends', label: t.community.friends, icon: UserPlus },
            { id: 'clubs', label: t.community.clubsVote, icon: Shield },
            { id: 'insights', label: t.community.insights, icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSub(tab.id as SocialTab)}
                className={`px-3 py-1.5 flex items-center gap-1.5 cursor-pointer ${
                  sub === tab.id ? 'sah-btn-active' : 'sah-btn'
                }`}
              >
                <Icon size={13} /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {sub === 'leaderboards' && (
        <div className="sah-card p-5 space-y-4">
          <div className="flex gap-2 text-xs">
            {(['blitz', 'rapid', 'bullet', 'puzzle'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setLbMode(m)}
                className={`px-3 py-1 rounded-lg border capitalize cursor-pointer ${
                  lbMode === m ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]' : 'bg-[var(--bg-elev)] border-[var(--border)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="divide-y divide-[var(--border-subtle)] text-sm">
            {leaders.map((p, i) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-mono-num w-6 text-[var(--fg-muted)]">#{i + 1}</span>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: p.avatarColor }}>
                    {p.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-semibold flex items-center gap-1.5">
                      {p.title && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--gold)]/20 text-[var(--gold)] font-bold">{p.title}</span>}
                      {p.displayName}
                    </div>
                    <div className="text-xs text-[var(--fg-muted)]">@{p.username} • {p.country}</div>
                  </div>
                </div>
                <span className="font-mono-num font-bold text-[var(--accent)]">{p.rating}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === 'friends' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="sah-card p-5 space-y-3">
            <h2 className="font-bold text-sm">{t.community.yourFriends} ({friends.length})</h2>
            {friends.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">{user ? t.community.addPlayersHint : t.community.signInFriendsHint}</p>
            ) : (
              friends.map((f) => (
                <div key={f.id} className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-elev)] text-xs">
                  <span className="font-semibold">{f.displayName} (@{f.username})</span>
                  <span className="font-mono-num text-[var(--fg-muted)]">{f.ratingBlitz} Blitz</span>
                </div>
              ))
            )}
          </div>
          <div className="sah-card p-5 space-y-3">
            <h2 className="font-bold text-sm">{t.community.suggestedPlayers}</h2>
            {suggestions.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-elev)] text-xs">
                <div>
                  <div className="font-semibold">{s.displayName}</div>
                  <div className="text-[var(--fg-muted)]">@{s.username} • {s.ratingBlitz}</div>
                </div>
                <button onClick={() => addFriend(s.id)} className="sah-btn-primary px-3 py-1">{t.common.add}</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === 'clubs' && (
        <div className="space-y-4">
          <form onSubmit={createClub} className="sah-card p-4 flex flex-wrap gap-2 items-center text-xs">
            <input
              value={newClubName}
              onChange={(e) => setNewClubName(e.target.value)}
              placeholder={t.community.newClubPlaceholder}
              className="sah-input flex-1 min-w-[200px] px-3 py-2"
            />
            <button type="submit" className="sah-btn-primary px-4 py-2">{t.community.createClub}</button>
            {clubMsg && <span className="text-[var(--accent)]">{clubMsg}</span>}
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clubs.map((c) => (
              <div key={c.id} className="sah-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base">{c.name}</h3>
                    <p className="text-xs text-[var(--fg-muted)]">{c.description} • {c.memberCount} {t.community.members}</p>
                  </div>
                  <button
                    onClick={() => joinClub(c.id)}
                    className={c.joined ? 'sah-btn-ghost px-3 py-1.5 text-xs' : 'sah-btn-primary px-3 py-1.5 text-xs'}
                  >
                    {c.joined ? t.common.joined : t.common.join}
                  </button>
                </div>

                {c.voteCounts && (
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2 text-xs">
                    <div className="font-bold text-[var(--gold)] flex items-center gap-1.5"><Vote size={14} /> {t.community.activeVoteChess}</div>
                    {c.voteChessMoves && <div className="font-mono-num text-[var(--fg-muted)]">{c.voteChessMoves}</div>}
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(c.voteCounts).map(([mv, count]) => (
                        <button
                          key={mv}
                          onClick={() => voteMove(c.id, mv)}
                          className="sah-btn-ghost px-3 py-1 font-mono-num hover:border-[var(--accent)]"
                        >
                          {mv} ({count})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === 'insights' && (() => {
        const offline = loadOfflineStats();
        const showOffline = !user || (!insights && offline.gamesPlayed + offline.puzzleAttempted > 0);
        const totalGames = insights?.totalGames ?? offline.gamesPlayed;
        const wins = insights?.wins ?? offline.wins;
        const draws = insights?.draws ?? offline.draws;
        const losses = insights?.losses ?? offline.losses;
        const winRate = insights?.winRate ?? (totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0);
        const puzzlesSolved = insights?.puzzleStats.solved ?? offline.puzzleSolved;
        return (
          <div className="sah-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg flex items-center gap-2">
                {t.community.personalInsights}
                {showOffline && (
                  <span className="px-1.5 py-0.5 rounded-[3px] font-display text-[9px] uppercase bg-[var(--parchment-alt)] text-[var(--ink)] border border-[var(--brass)]/60">
                    {t.common.sf19Offline}
                  </span>
                )}
                <TierBadge tier="pro" locked={!canDeepInsights} />
              </h2>
              {!canDeepInsights && (
                <button onClick={() => setActiveTab('settings')} className="sah-btn-ghost px-3 py-1.5 text-xs">{t.analyze.tryProDemo}</button>
              )}
            </div>
            {!user && (
              <div className="text-xs text-[var(--fg-muted)]">
                <button onClick={() => setShowAuthModal(true)} className="text-[var(--accent)] underline cursor-pointer">{t.common.signIn}</button> — {t.community.signInInsightsHint}
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-4 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--fg-muted)]">{t.common.games}</div>
                <div className="font-mono-num text-2xl font-extrabold">{totalGames}</div>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--fg-muted)]">{t.community.winRate}</div>
                <div className="font-mono-num text-2xl font-extrabold text-[var(--accent)]">{winRate}%</div>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--fg-muted)]">{t.community.wdl}</div>
                <div className="font-mono-num text-lg font-bold">{wins}/{draws}/{losses}</div>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-elev)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--fg-muted)]">{t.community.puzzlesSolved}</div>
                <div className="font-mono-num text-2xl font-extrabold text-[var(--warn)]">{puzzlesSolved}</div>
              </div>
            </div>
            {showOffline && (
              <div className="text-[11px] font-mono-num text-[var(--fg-muted)] flex flex-wrap gap-4 pt-1">
                <span>{t.puzzles.localRating}: <strong>{offline.puzzleRating}</strong></span>
                <span>{t.common.best} ({t.puzzles.streak}): <strong>{offline.puzzleBestStreak}</strong></span>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};
