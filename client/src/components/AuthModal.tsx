import React, { useState } from 'react';
import { X, LogIn, ExternalLink } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';
import { useApp } from '../lib/store';

export const AuthModal: React.FC = () => {
  const { showAuthModal, setShowAuthModal, refreshUser } = useApp();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showStandaloneLink, setShowStandaloneLink] = useState(
    () => typeof window !== 'undefined' && window.self !== window.top
  );

  if (!showAuthModal) return null;

  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
  }

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      const fbUser = await signInWithGoogle();
      if (fbUser) {
        await refreshUser();
        setShowAuthModal(false);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setShowStandaloneLink(true);
        setError('Sign-in popup could not complete inside this frame. Open in a full browser window to sign in.');
      } else {
        setError(err instanceof Error ? err.message : 'Sign-in failed');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="sah-card w-full max-w-md p-6 relative space-y-5">
        <button
          onClick={() => setShowAuthModal(false)}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[var(--fg-muted)] hover:bg-[var(--card-hover)] cursor-pointer"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="space-y-1.5">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center font-extrabold text-xl">
            ♞
          </div>
          <h2 className="text-xl font-bold pt-1">Sign in to Sah</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Save your games, track ratings, create studies, join clubs &amp; tournaments, and sync across devices.
          </p>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={busy}
          className="sah-btn-primary w-full py-3 text-sm flex items-center justify-center gap-2"
        >
          <LogIn size={16} />
          {busy ? 'Opening Google Sign-In…' : 'Sign in with Google'}
        </button>

        {error && <div className="text-xs text-[var(--danger)] font-medium">{error}</div>}

        {showStandaloneLink && (
          <a
            href={standaloneUrl.toString()}
            target="_blank"
            rel="noopener noreferrer"
            className="sah-btn-ghost w-full py-2.5 text-xs flex items-center justify-center gap-1.5"
          >
            Open in Browser to Sign In <ExternalLink size={13} />
          </a>
        )}

        <p className="text-[11px] text-[var(--fg-muted)] text-center">
          You can play offline against bots, solve puzzles, and analyze games without signing in.
        </p>
      </div>
    </div>
  );
};
