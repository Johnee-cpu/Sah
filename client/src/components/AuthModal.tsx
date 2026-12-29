import React, { useState } from 'react';
import { X, LogIn, UserPlus, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/store';
import type { UserPublic } from '@sah/shared';

export const AuthModal: React.FC = () => {
  const { showAuthModal, setShowAuthModal, setUser, refreshUser } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  if (!showAuthModal) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await apiFetch<{ user: UserPublic }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password }),
        });
        setUser(res.user);
      } else {
        const res = await apiFetch<{ user: UserPublic }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, email, password }),
        });
        setUser(res.user);
      }
      await refreshUser();
      setShowAuthModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const playAsGuest = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ user: UserPublic }>('/api/auth/guest', { method: 'POST' });
      setUser(res.user);
      await refreshUser();
      setShowAuthModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create guest session');
    } finally {
      setBusy(false);
    }
  };

  const tryOAuth = async (provider: 'google' | 'lichess') => {
    setError('');
    try {
      const res = await fetch(`/api/auth/oauth/${provider}`);
      const data = (await res.json()) as { message?: string };
      setNotice(data.message || 'OAuth stub reached.');
    } catch {
      setNotice('OAuth endpoint unavailable offline.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="sah-card w-full max-w-md p-6 relative space-y-4">
        <button
          onClick={() => setShowAuthModal(false)}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[var(--fg-muted)] hover:bg-[var(--card-hover)] cursor-pointer"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="space-y-1">
          <h2 className="text-xl font-bold">{mode === 'login' ? 'Sign in to Sah' : 'Create your Sah account'}</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Sync ratings, games, studies, clubs, and daily streaks — or jump in immediately as a guest.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-xs font-semibold">
          <button
            onClick={() => { setMode('login'); setError(''); }}
            className={`py-2 rounded-lg cursor-pointer transition ${
              mode === 'login' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--fg-muted)]'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setMode('register'); setError(''); }}
            className={`py-2 rounded-lg cursor-pointer transition ${
              mode === 'register' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--fg-muted)]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3 text-sm">
          {mode === 'login' ? (
            <input
              type="text"
              required
              placeholder="Email or username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="sah-input w-full px-3.5 py-2.5"
            />
          ) : (
            <>
              <input
                type="text"
                required
                placeholder="Username (letters, numbers, _)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="sah-input w-full px-3.5 py-2.5"
              />
              <input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sah-input w-full px-3.5 py-2.5"
              />
            </>
          )}
          <input
            type="password"
            required
            placeholder="Password (6+ characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="sah-input w-full px-3.5 py-2.5"
          />

          {error && <div className="text-xs text-[var(--danger)] font-medium">{error}</div>}
          {notice && <div className="text-xs text-[var(--gold)]">{notice}</div>}

          <button type="submit" disabled={busy} className="sah-btn-primary w-full py-2.5 flex items-center justify-center gap-2">
            {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            onClick={playAsGuest}
            disabled={busy}
            className="sah-btn-ghost flex-1 py-2 flex items-center justify-center gap-1.5"
          >
            <Sparkles size={14} className="text-[var(--gold)]" /> Play as Guest
          </button>
          <button
            onClick={() => {
              setMode('login');
              setIdentifier('elena@sah.chess');
              setPassword('password123');
            }}
            className="sah-btn-ghost flex-1 py-2 text-[var(--fg-muted)]"
          >
            Fill Demo (Pro)
          </button>
        </div>

        <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2 text-xs">
          <button onClick={() => tryOAuth('google')} className="sah-btn-ghost py-2">
            Google OAuth (stub)
          </button>
          <button onClick={() => tryOAuth('lichess')} className="sah-btn-ghost py-2">
            Lichess OAuth (stub)
          </button>
        </div>
      </div>
    </div>
  );
};
