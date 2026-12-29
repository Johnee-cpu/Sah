import React, { useEffect, useState } from 'react';
import {
  EyeOff,
  GraduationCap,
  LogOut,
  Microscope,
  Puzzle,
  Radio,
  Settings,
  Swords,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { AppProvider, useApp, type TabId } from './lib/store';
import { getPack } from './lib/i18n';
import { AuthModal } from './components/AuthModal';
import { AppAuthHandoffPage } from './components/AppAuthHandoffPage';
import { SplashScreen } from './components/SplashScreen';
import { TierBadge } from './components/TierBadge';
import { PlayPage } from './pages/PlayPage';
import { PuzzlesPage } from './pages/PuzzlesPage';
import { LearnPage } from './pages/LearnPage';
import { AnalyzePage } from './pages/AnalyzePage';
import { WatchPage } from './pages/WatchPage';
import { CommunityPage } from './pages/CommunityPage';
import { SettingsPage } from './pages/SettingsPage';
import { signOutFirebase } from './lib/firebase';
import { stockfishClient, type EngineStatus } from './lib/stockfishWorker';

const AppShell: React.FC = () => {
  const appAuthSession =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('app_auth')
      : null;

  const {
    user,
    setUser,
    effectiveTier,
    activeTab,
    setActiveTab,
    settings,
    updateSettings,
    setShowAuthModal,
    showSplash,
    dismissSplash,
  } = useApp();

  const [sfStatus, setSfStatus] = useState<EngineStatus>(stockfishClient.getStatus());

  useEffect(() => {
    if (appAuthSession) return;
    const unsub = stockfishClient.onStatusChange(setSfStatus);
    stockfishClient.init().catch(() => {});
    return unsub;
  }, [appAuthSession]);

  if (appAuthSession) {
    return <AppAuthHandoffPage sessionId={appAuthSession} />;
  }

  const t = getPack(settings.language);

  const primaryNav: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
    { id: 'play', label: t.nav.play, icon: Swords },
    { id: 'puzzles', label: t.nav.puzzles, icon: Puzzle },
    { id: 'learn', label: t.nav.learn, icon: GraduationCap },
    { id: 'analyze', label: t.nav.analyze, icon: Microscope },
    { id: 'watch', label: t.nav.watch, icon: Radio },
  ];

  const secondaryNav: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
    { id: 'community', label: t.nav.community, icon: Users },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const logout = async () => {
    try {
      await signOutFirebase();
    } catch {
      // ignore
    }
    setUser(null);
  };

  const renderPage = () => {
    switch (activeTab) {
      case 'play': return <PlayPage />;
      case 'puzzles': return <PuzzlesPage />;
      case 'learn': return <LearnPage />;
      case 'analyze': return <AnalyzePage />;
      case 'watch': return <WatchPage />;
      case 'community': return <CommunityPage />;
      case 'settings': return <SettingsPage />;
    }
  };

  return (
    <div className={`min-h-screen md:h-screen md:overflow-hidden flex bg-[var(--bg)] text-[var(--fg)] ${settings.zenMode ? 'zen-active' : ''}`}>
      {showSplash && <SplashScreen onDone={dismissSplash} />}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-56 shrink-0 bg-[var(--bg-elev)]/95 backdrop-blur border-r border-[var(--border)] p-4 justify-between zen-hide sticky top-0 h-screen">
        <div className="space-y-6">
          <button onClick={() => setActiveTab('play')} className="flex items-center gap-2.5 px-2 cursor-pointer">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 flex items-center justify-center font-extrabold text-xl shadow-md">
              ♞
            </div>
            <div className="text-left leading-tight">
              <div className="font-black text-lg tracking-wider">SAH</div>
              <div className="text-[10px] text-[var(--fg-muted)] uppercase tracking-wider flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${sfStatus === 'ready' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                {sfStatus === 'ready' ? t.common.sf19Ready : t.common.sf19Offline}
              </div>
            </div>
          </button>

          <nav className="space-y-1" aria-label="Main navigation">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--card)]'
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
            <div className="my-3 border-t border-[var(--border-subtle)]" />
            {secondaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[var(--card)] text-[var(--accent)] border border-[var(--border)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--card)]'
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Footer */}
        <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
          {user ? (
            <div className="p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] space-y-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate">{user.displayName}</div>
                  <TierBadge tier={effectiveTier} onClick={() => setActiveTab('settings')} />
                </div>
              </div>
              <button
                onClick={logout}
                className="w-full py-1.5 rounded-lg text-[11px] text-[var(--fg-muted)] hover:text-[var(--danger)] hover:bg-[var(--bg-elev)] flex items-center justify-center gap-1 cursor-pointer"
              >
                <LogOut size={12} /> {t.common.signOut}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button onClick={() => setShowAuthModal(true)} className="sah-btn-primary w-full py-2.5 text-sm">
                {t.common.signInGoogle}
              </button>
              <div className="flex items-center justify-between px-1 text-[11px] text-[var(--fg-muted)]">
                <span>{t.common.activeTier}</span>
                <TierBadge tier={effectiveTier} onClick={() => setActiveTab('settings')} />
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 md:h-screen">
        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-elev)]/95 backdrop-blur border-b border-[var(--border)] px-4 py-2.5 flex items-center justify-between zen-hide">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 flex items-center justify-center font-bold">♞</div>
            <span className="font-black tracking-wider text-base">SAH</span>
            {sfStatus === 'ready' && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                SF19
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setActiveTab('community')} className="p-2 rounded-lg text-[var(--fg-muted)]" aria-label={t.nav.community}><Users size={18} /></button>
            <button onClick={() => setActiveTab('settings')} className="p-2 rounded-lg text-[var(--fg-muted)]" aria-label={t.nav.settings}><Settings size={18} /></button>
            {!user && (
              <button onClick={() => setShowAuthModal(true)} className="sah-btn-primary px-3 py-1 text-xs">
                {t.common.signIn}
              </button>
            )}
          </div>
        </header>

        {/* Zen Mode Exit Pill */}
        {settings.zenMode && (
          <button
            onClick={() => updateSettings({ zenMode: false })}
            className="fixed top-3 right-3 z-50 sah-btn-ghost px-3 py-1.5 text-xs flex items-center gap-1.5"
          >
            <EyeOff size={14} /> {t.common.exitZen}
          </button>
        )}

        <main className="flex-1 p-4 sm:p-6 pb-24 md:pb-8 overflow-y-auto sah-stable-scroll">
          {renderPage()}
        </main>

        {/* Mobile 5-Tab Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--bg-elev)]/95 backdrop-blur border-t border-[var(--border)] grid grid-cols-5 px-1 py-1.5 zen-hide" aria-label="Mobile navigation">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-semibold gap-0.5 cursor-pointer ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--fg-muted)]'
                }`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <AuthModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
