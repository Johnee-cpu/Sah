import React, { useEffect, useState } from 'react';
import {
  Clipboard,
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
import type { WoodThemeId } from '@sah/shared';
import { AppProvider, useApp, type TabId } from './lib/store';
import { getPack } from './lib/i18n';
import { AuthModal } from './components/AuthModal';
import { BufferDrawer } from './components/BufferDrawer';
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

const WOOD_QUICK_SWATCHES: Array<{ id: WoodThemeId; label: string; deep: string; dark: string }> = [
  { id: 'walnut', label: 'Walnut', deep: '#23150D', dark: '#7A4B2A' },
  { id: 'oak', label: 'Oak', deep: '#5E3A18', dark: '#A86F38' },
  { id: 'maple', label: 'Maple', deep: '#C2A47C', dark: '#B58958' },
  { id: 'ebony', label: 'Ebony', deep: '#141312', dark: '#363330' },
  { id: 'mahogany', label: 'Mahogany', deep: '#3B1410', dark: '#78281F' },
];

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
    setBufferOpen,
    showSplash,
    dismissSplash,
  } = useApp();

  const [sfStatus, setSfStatus] = useState<EngineStatus>(stockfishClient.getStatus());

  useEffect(() => {
    stockfishClient.setHashMb(settings.engineHashMb || 32);
  }, [settings.engineHashMb]);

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
    <div className={`min-h-screen md:h-screen md:overflow-hidden flex sah-wood-bg ${settings.zenMode ? 'zen-active' : ''}`}>
      {showSplash && <SplashScreen onDone={dismissSplash} />}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 sah-velvet-menu border-r-[1.5px] border-[var(--brass)] p-4 justify-between zen-hide sticky top-0 h-screen text-[var(--text-on-wood)]">
        <div className="space-y-5">
          <button onClick={() => setActiveTab('play')} className="flex items-center gap-2.5 px-1 cursor-pointer text-left">
            <div className="w-10 h-10 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass-bright)] flex items-center justify-center font-bold text-2xl shadow-md">
              ♞
            </div>
            <div className="leading-tight">
              <div className="font-display text-sm tracking-[0.08em] leading-tight text-[var(--text-on-wood)]">GRANDSQUARE</div>
              <div className="font-display text-[9px] tracking-[0.18em] text-[var(--brass-bright)]">CHESS</div>
              <div className="mt-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[var(--forest)] border border-[var(--brass-bright)] text-[9px] font-display text-[#F5EBD6]">
                <span className={`w-1.5 h-1.5 rounded-full ${sfStatus === 'ready' ? 'bg-[var(--brass-bright)]' : 'bg-amber-300'}`} />
                {sfStatus === 'ready' ? 'SF19' : 'OFFLINE'}
              </div>
            </div>
          </button>

          {/* Quick Wood Theme Swatches */}
          <div className="flex items-center justify-between gap-1 px-1 py-1.5 border-y border-[var(--brass)]/35">
            <span className="font-display text-[10px] text-[var(--text-muted-wood)]">Wood</span>
            <div className="flex items-center gap-1.5">
              {WOOD_QUICK_SWATCHES.map((w) => {
                const active = settings.woodTheme === w.id && settings.theme !== 'high-contrast';
                return (
                  <button
                    key={w.id}
                    type="button"
                    title={w.label}
                    aria-label={w.label}
                    onClick={() => updateSettings({ woodTheme: w.id, theme: 'dark', boardPalette: 'wood' })}
                    className={`w-5 h-5 rounded-full border-[1.5px] cursor-pointer transition ${
                      active ? 'border-[var(--brass-bright)] scale-110 ring-1 ring-[var(--brass-bright)]' : 'border-[var(--brass)]/60 opacity-80 hover:opacity-100'
                    }`}
                    style={{ background: `linear-gradient(135deg, ${w.deep} 50%, ${w.dark} 50%)` }}
                  />
                );
              })}
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="Main navigation">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] font-display text-xs transition cursor-pointer border-[1.5px] ${
                    active
                      ? 'bg-[var(--forest)] text-[#F5EBD6] border-[var(--brass-bright)] shadow-sm'
                      : 'bg-transparent border-transparent text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)] hover:border-[var(--brass)]/40'
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              );
            })}
            <div className="my-2.5 border-t border-[var(--brass)]/35" />
            {secondaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] font-display text-xs transition cursor-pointer border-[1.5px] ${
                    active
                      ? 'bg-[var(--forest)] text-[#F5EBD6] border-[var(--brass-bright)] shadow-sm'
                      : 'bg-transparent border-transparent text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)] hover:border-[var(--brass)]/40'
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setBufferOpen(true)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] font-display text-xs transition cursor-pointer border-[1.5px] bg-transparent border-transparent text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)] hover:border-[var(--brass)]/40"
            >
              <Clipboard size={16} />
              PGN / FEN Buffer
            </button>
          </nav>
        </div>

        {/* User Footer */}
        <div className="space-y-2 pt-3 border-t border-[var(--brass)]/35">
          {user ? (
            <div className="sah-card p-2.5 space-y-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-[4px] border border-[var(--brass)] flex items-center justify-center text-xs font-bold text-[#F5EBD6] shrink-0"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate text-[var(--ink)]">{user.displayName}</div>
                  <TierBadge tier={effectiveTier} onClick={() => setActiveTab('settings')} />
                </div>
              </div>
              <button
                onClick={logout}
                className="w-full py-1.5 rounded-[4px] text-[11px] font-display text-[var(--ink-muted)] hover:text-[var(--danger)] flex items-center justify-center gap-1 cursor-pointer"
              >
                <LogOut size={12} /> {t.common.signOut}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button onClick={() => setShowAuthModal(true)} className="sah-btn-active w-full py-2.5 text-xs">
                {t.common.signInGoogle}
              </button>
              <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-muted-wood)]">
                <span className="font-display text-[10px]">{t.common.activeTier}</span>
                <TierBadge tier={effectiveTier} onClick={() => setActiveTab('settings')} />
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 md:h-screen">
        {/* Top Header Bar (Mobile) */}
        <header className="md:hidden sticky top-0 z-30 bg-[var(--wood-deep)] border-b-[1.5px] border-[var(--brass)] px-3.5 py-2 flex items-center justify-between zen-hide">
          <button onClick={() => setActiveTab('play')} className="flex items-center gap-2 cursor-pointer">
            <div className="w-8 h-8 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass-bright)] flex items-center justify-center font-bold text-lg">
              ♞
            </div>
            <span className="font-display text-sm tracking-[0.1em] text-[var(--text-on-wood)]">GRANDSQUARE</span>
            <span className="px-1.5 py-0.5 rounded-[3px] text-[10px] font-display bg-[var(--forest)] text-[#F5EBD6] border border-[var(--brass-bright)]">
              SF19
            </span>
          </button>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setBufferOpen(true)} className="p-2 rounded-[4px] text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)]" aria-label="PGN/FEN Buffer" title="PGN/FEN Buffer"><Clipboard size={18} /></button>
            <button onClick={() => setActiveTab('community')} className="p-2 rounded-[4px] text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)]" aria-label={t.nav.community}><Users size={18} /></button>
            <button onClick={() => setActiveTab('settings')} className="p-2 rounded-[4px] text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)]" aria-label={t.nav.settings}><Settings size={18} /></button>
            {!user && (
              <button onClick={() => setShowAuthModal(true)} className="sah-btn-active px-2.5 py-1 text-[11px]">
                {t.common.signIn}
              </button>
            )}
          </div>
        </header>

        {/* Zen Mode Exit Pill */}
        {settings.zenMode && (
          <button
            onClick={() => updateSettings({ zenMode: false })}
            className="fixed top-3 right-3 z-50 sah-btn px-3 py-1.5 text-xs flex items-center gap-1.5"
          >
            <EyeOff size={14} /> {t.common.exitZen}
          </button>
        )}

        <main className="flex-1 p-4 sm:p-6 pb-24 md:pb-8 overflow-y-auto sah-stable-scroll">
          {renderPage()}
        </main>

        {/* Mobile 5-Tab Bottom Navigation Bar */}
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--wood-deep)] border-t-[1.5px] border-[var(--brass)] grid grid-cols-5 zen-hide"
          aria-label="Mobile navigation"
        >
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 font-display text-[10px] gap-0.5 cursor-pointer transition ${
                  active
                    ? 'bg-[var(--forest)] text-[#F5EBD6]'
                    : 'text-[var(--text-muted-wood)]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--brass-bright)]" />
                )}
                <Icon size={18} />
                <span className="truncate max-w-full px-0.5">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <AuthModal />
      <BufferDrawer />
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
