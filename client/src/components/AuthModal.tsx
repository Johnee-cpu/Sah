import React, { useEffect, useRef, useState } from 'react';
import { X, LogIn, ExternalLink, Loader2 } from 'lucide-react';
import { isStandaloneApp, signInWithGoogle, signInWithGoogleStandalone } from '../lib/firebase';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';

export const AuthModal: React.FC = () => {
  const { showAuthModal, setShowAuthModal, refreshUser, settings } = useApp();
  const t = getPack(settings.language);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [waitingBrowser, setWaitingBrowser] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const standalone = isStandaloneApp();
  const [showStandaloneLink, setShowStandaloneLink] = useState(
    () => typeof window !== 'undefined' && !standalone && window.self !== window.top
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!showAuthModal) return null;

  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
  }

  const handleClose = () => {
    abortRef.current?.abort();
    setWaitingBrowser(false);
    setBusy(false);
    setShowAuthModal(false);
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      if (standalone) {
        abortRef.current?.abort();
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        setWaitingBrowser(true);
        const fbUser = await signInWithGoogleStandalone(ctrl.signal);
        if (fbUser) {
          await refreshUser();
          setShowAuthModal(false);
        }
      } else {
        const fbUser = await signInWithGoogle();
        if (fbUser) {
          await refreshUser();
          setShowAuthModal(false);
        }
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        !standalone &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/popup-closed-by-user' ||
          code === 'auth/cancelled-popup-request' ||
          code === 'auth/unauthorized-domain')
      ) {
        setShowStandaloneLink(true);
        setError(t.auth.popupBlocked);
      } else {
        setError(err instanceof Error ? err.message : t.auth.signInFailed);
      }
    } finally {
      setWaitingBrowser(false);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="sah-card w-full max-w-md p-6 relative space-y-5">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[var(--fg-muted)] hover:bg-[var(--card-hover)] cursor-pointer"
          aria-label={t.common.close}
        >
          <X size={18} />
        </button>

        <div className="space-y-1.5">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center font-extrabold text-xl">
            ♞
          </div>
          <h2 className="text-xl font-bold pt-1">{t.auth.title}</h2>
          <p className="text-xs text-[var(--fg-muted)]">{t.auth.subtitle}</p>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={busy}
          className="sah-btn-primary w-full py-3 text-sm flex items-center justify-center gap-2"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
          {busy ? t.auth.openingGoogle : t.common.signInGoogle}
        </button>

        {waitingBrowser && (
          <div className="p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border)] text-xs space-y-2">
            <div className="text-[var(--fg)] font-medium">{t.auth.waitingBrowser}</div>
            <button
              onClick={() => abortRef.current?.abort()}
              className="sah-btn-ghost px-3 py-1 text-xs"
            >
              {t.common.cancel}
            </button>
          </div>
        )}

        {error && <div className="text-xs text-[var(--danger)] font-medium">{error}</div>}

        {showStandaloneLink && !standalone && (
          <a
            href={standaloneUrl.toString()}
            target="_blank"
            rel="noopener noreferrer"
            className="sah-btn-ghost w-full py-2.5 text-xs flex items-center justify-center gap-1.5"
          >
            {t.auth.openInBrowser} <ExternalLink size={13} />
          </a>
        )}

        <p className="text-[11px] text-[var(--fg-muted)] text-center">{t.auth.offlineNote}</p>
      </div>
    </div>
  );
};
