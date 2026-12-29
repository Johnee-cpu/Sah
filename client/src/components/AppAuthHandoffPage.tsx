import React, { useState } from 'react';
import { CheckCircle2, LogIn, ExternalLink } from 'lucide-react';
import { signInWithGoogleForAppHandoff } from '../lib/firebase';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';

interface AppAuthHandoffPageProps {
  sessionId: string;
}

const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '');

/**
 * Dedicated minimal browser page opened when a user clicks "Sign in with Google" inside
 * the standalone macOS (.dmg), Windows (.exe), Android (.apk), or iOS (.ipa) app.
 * Completes Google Sign-In, sends the one-time credential back to the standalone app,
 * and prompts returning to the app — never continuing gameplay in the browser.
 */
export const AppAuthHandoffPage: React.FC<AppAuthHandoffPageProps> = ({ sessionId }) => {
  const { settings } = useApp();
  const t = getPack(settings.language);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    setBusy(true);
    setError('');
    try {
      const { firebaseIdToken, oauthIdToken, oauthAccessToken } = await signInWithGoogleForAppHandoff();
      const res = await fetch(`${API_ORIGIN}/api/auth/handoff/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseIdToken}`,
        },
        body: JSON.stringify({
          sessionId,
          oauthIdToken,
          oauthAccessToken,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || 'Could not complete app sign-in.');
      }
      setDone(true);
      // Trigger custom URL scheme to focus the desktop/mobile app automatically
      try {
        window.location.href = 'sahchess://auth-done';
      } catch {
        // ignore if scheme not registered
      }
      setTimeout(() => {
        try {
          window.close();
        } catch {
          // ignore
        }
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--fg)]">
      <div className="sah-card w-full max-w-md p-6 space-y-5 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center font-extrabold text-2xl mx-auto">
          ♞
        </div>

        {done ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold text-lg">
              <CheckCircle2 size={22} /> {t.auth.handoffDoneTitle}
            </div>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              {t.auth.handoffDoneDesc}
            </p>
            <a
              href="sahchess://auth-done"
              className="sah-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-2"
            >
              <ExternalLink size={15} /> {t.auth.returnToApp}
            </a>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold">{t.auth.handoffTitle}</h1>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                {t.auth.handoffDesc}
              </p>
            </div>

            <button
              onClick={handleContinue}
              disabled={busy}
              className="sah-btn-primary w-full py-3 text-sm flex items-center justify-center gap-2"
            >
              <LogIn size={16} />
              {busy ? t.auth.openingGoogle : t.common.signInGoogle}
            </button>

            {error && <div className="text-xs text-[var(--danger)] font-medium">{error}</div>}
          </>
        )}
      </div>
    </div>
  );
};
