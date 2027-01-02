import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Compass,
  EyeOff,
  GraduationCap,
  Grid3X3,
  LogOut,
  Microscope,
  Puzzle,
  Radio,
  Settings,
  Swords,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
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
import { BoardEditorPage } from './pages/BoardEditorPage';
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
    setBufferOpen,
    showSplash,
    dismissSplash,
  } = useApp();

  const [sfStatus, setSfStatus] = useState<EngineStatus>(stockfishClient.getStatus());
  const [toolsOpen, setToolsOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sah_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sah_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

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
    { id: 'watch', label: t.nav.watch, icon: Radio },
  ];

  const toolsNav: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
    { id: 'openings', label: t.nav.openings, icon: Compass },
    { id: 'analyze', label: t.nav.analyze, icon: Microscope },
    { id: 'board-editor', label: t.nav.boardEditor, icon: Grid3X3 },
  ];
  const isToolActive = toolsNav.some((item) => item.id === activeTab);

  const secondaryNav: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
    { id: 'community', label: t.nav.community, icon: Users },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    setToolsOpen(false);
  };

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
      case 'learn': return <LearnPage key="learn-page" mode="learn" />;
      case 'openings': return <LearnPage key="openings-tool" mode="openings" />;
      case 'analyze': return <AnalyzePage />;
      case 'board-editor': return <BoardEditorPage />;
      case 'watch': return <WatchPage />;
      case 'community': return <CommunityPage />;
      case 'settings': return <SettingsPage />;
    }
  };

  return (
    <div className={`min-h-screen md:h-screen md:overflow-hidden flex sah-wood-bg ${settings.zenMode ? 'zen-active' : ''}`}>
      {showSplash && <SplashScreen onDone={dismissSplash} />}

      {/* Desktop Sidebar (retractable icon rail with generous hitboxes and gap-free Tools flyout) */}
      <aside
        className={`hidden md:flex flex-col shrink-0 sah-velvet-menu border-r-[1.5px] border-[var(--brass)] justify-between zen-hide sticky top-0 h-screen text-[var(--text-on-wood)] transition-all duration-200 relative z-30 ${
          sidebarCollapsed ? 'w-[74px] px-2 py-2.5 items-center' : 'w-56 p-3.5'
        }`}
      >
        {/* Expand / Collapse Toggle */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? t.nav.expandSidebar : t.nav.collapseSidebar}
          title={sidebarCollapsed ? t.nav.expandSidebar : t.nav.collapseSidebar}
          className="absolute -right-4 top-4 w-8 h-8 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass-bright)] shadow-md flex items-center justify-center cursor-pointer hover:bg-[var(--parchment-alt)] transition z-40"
        >
          {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        <div className={`space-y-4 w-full ${sidebarCollapsed ? 'flex flex-col items-center' : ''}`}>
          <button
            onClick={() => selectTab('play')}
            title="GrandSquare Chess"
            className={`flex items-center cursor-pointer text-left ${sidebarCollapsed ? 'w-full h-12 justify-center p-1 rounded-[4px] hover:bg-black/10' : 'gap-2.5 px-1'}`}
          >
            <img
              src="/assets/grandsquare-medallion.png"
              alt="GrandSquare Chess"
              className={`${sidebarCollapsed ? 'w-10 h-10' : 'w-11 h-11'} object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.55)] shrink-0`}
            />
            {!sidebarCollapsed && (
              <div className="leading-tight">
                <div className="font-display text-sm tracking-[0.08em] leading-tight text-[var(--text-on-wood)]">GRANDSQUARE</div>
                <div className="font-display text-[9px] tracking-[0.18em] text-[var(--wood-accent)]">CHESS</div>
                <div className="mt-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[var(--forest)] border border-[var(--brass-bright)] text-[9px] font-display text-[var(--accent-fg)]">
                  <span className={`w-1.5 h-1.5 rounded-full ${sfStatus === 'ready' ? 'bg-[var(--brass-bright)]' : 'bg-amber-300'}`} />
                  {sfStatus === 'ready' ? 'SF19' : 'LOCAL'}
                </div>
              </div>
            )}
          </button>

          <nav className={`space-y-1.5 w-full ${sidebarCollapsed ? 'flex flex-col items-center' : ''}`} aria-label="Main navigation">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  aria-label={item.label}
                  className={`group relative flex items-center rounded-[4px] font-display text-xs transition cursor-pointer border-[1.5px] ${
                    sidebarCollapsed ? 'w-full h-12 min-h-[46px] justify-center p-0' : 'w-full min-h-[42px] gap-3 px-3 py-2.5'
                  } ${
                    active
                      ? 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)] shadow-sm'
                      : 'bg-transparent border-transparent text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)] hover:border-[var(--brass)]/50 hover:bg-black/10'
                  }`}
                >
                  <Icon size={sidebarCollapsed ? 20 : 17} className="shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                  {sidebarCollapsed && (
                    <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-full ml-3 px-2.5 py-1.5 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass)] shadow-lg font-display text-[11px] font-bold whitespace-nowrap z-50">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Tools Dropdown / Gap-Free Collapsed Flyout */}
            <div
              className={`w-full ${sidebarCollapsed ? 'flex flex-col items-center relative group' : ''}`}
              onMouseLeave={() => {
                if (sidebarCollapsed) setToolsOpen(false);
              }}
            >
              <button
                type="button"
                onClick={() => setToolsOpen((o) => !o)}
                aria-expanded={toolsOpen}
                aria-label={t.nav.tools}
                className={`flex items-center rounded-[4px] font-display text-xs transition cursor-pointer border-[1.5px] ${
                  sidebarCollapsed ? 'w-full h-12 min-h-[46px] justify-center p-0' : 'w-full min-h-[42px] justify-between px-3 py-2.5'
                } ${
                  isToolActive || (sidebarCollapsed && toolsOpen)
                    ? 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)] shadow-sm'
                    : 'bg-transparent border-transparent text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)] hover:border-[var(--brass)]/50 hover:bg-black/10'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Wrench size={sidebarCollapsed ? 20 : 17} className="shrink-0" />
                  {!sidebarCollapsed && <span>{t.nav.tools}</span>}
                </span>
                {!sidebarCollapsed && (
                  <ChevronDown size={14} className={`transition-transform ${toolsOpen || isToolActive ? 'rotate-180' : ''}`} />
                )}
              </button>

              {!sidebarCollapsed && (toolsOpen || isToolActive) && (
                <div className="mt-1 ml-3 pl-2.5 border-l border-[var(--brass)]/50 space-y-1">
                  {toolsNav.map((tool) => {
                    const ToolIcon = tool.icon;
                    const active = activeTab === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setActiveTab(tool.id)}
                        className={`w-full min-h-[38px] flex items-center gap-2.5 px-3 py-2 rounded-[4px] font-display text-[11px] transition cursor-pointer border ${
                          active
                            ? 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)]'
                            : 'bg-transparent border-transparent text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)] hover:border-[var(--brass)]/45 hover:bg-black/10'
                        }`}
                      >
                        <ToolIcon size={15} className="shrink-0" />
                        <span>{tool.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {sidebarCollapsed && (
                /* Flush invisible bridge (pl-2.5, -top-2, pb-2) so moving cursor from Tools icon to options never drops hover */
                <div
                  className={`${
                    toolsOpen ? 'flex' : 'hidden group-hover:flex group-focus-within:flex'
                  } absolute left-full -top-2 pl-2.5 pt-2 pb-2 z-50`}
                >
                  <div className="flex flex-col p-2 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass)] shadow-2xl min-w-[205px] space-y-1">
                    <div className="px-2.5 py-1 font-display text-[10px] font-bold text-[var(--forest)] uppercase border-b border-[var(--brass)]/40">
                      {t.nav.tools}
                    </div>
                    {toolsNav.map((tool) => {
                      const ToolIcon = tool.icon;
                      const active = activeTab === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => selectTab(tool.id)}
                          className={`w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-[4px] font-display text-xs cursor-pointer whitespace-nowrap transition ${
                            active
                              ? 'bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)]'
                              : 'text-[var(--ink)] hover:bg-[var(--parchment-alt)] border border-transparent'
                          }`}
                        >
                          <ToolIcon size={15} className="shrink-0" />
                          <span>{tool.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <div className="my-2 border-t border-[var(--brass)]/45 w-full" />
            {secondaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  aria-label={item.label}
                  className={`group relative flex items-center rounded-[4px] font-display text-xs transition cursor-pointer border-[1.5px] ${
                    sidebarCollapsed ? 'w-full h-12 min-h-[46px] justify-center p-0' : 'w-full min-h-[42px] gap-3 px-3 py-2.5'
                  } ${
                    active
                      ? 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)] shadow-sm'
                      : 'bg-transparent border-transparent text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)] hover:border-[var(--brass)]/50 hover:bg-black/10'
                  }`}
                >
                  <Icon size={sidebarCollapsed ? 20 : 17} className="shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                  {sidebarCollapsed && (
                    <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-full ml-3 px-2.5 py-1.5 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass)] shadow-lg font-display text-[11px] font-bold whitespace-nowrap z-50">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setToolsOpen(false);
                setBufferOpen(true);
              }}
              aria-label={t.nav.buffer}
              className={`group relative flex items-center rounded-[4px] font-display text-xs transition cursor-pointer border-[1.5px] bg-transparent border-transparent text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)] hover:border-[var(--brass)]/50 hover:bg-black/10 ${
                sidebarCollapsed ? 'w-full h-12 min-h-[46px] justify-center p-0' : 'w-full min-h-[42px] gap-3 px-3 py-2.5'
              }`}
            >
              <Clipboard size={sidebarCollapsed ? 20 : 17} className="shrink-0" />
              {!sidebarCollapsed && <span>{t.nav.buffer}</span>}
              {sidebarCollapsed && (
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-full ml-3 px-2.5 py-1.5 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass)] shadow-lg font-display text-[11px] font-bold whitespace-nowrap z-50">
                  {t.nav.buffer}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* User Footer */}
        <div className={`space-y-2 pt-3 border-t border-[var(--brass)]/45 w-full ${sidebarCollapsed ? 'flex flex-col items-center' : ''}`}>
          {user ? (
            sidebarCollapsed ? (
              <button
                type="button"
                onClick={logout}
                aria-label={t.common.signOut}
                className="group relative w-full h-11 min-h-[44px] rounded-[4px] border border-[var(--brass)] flex items-center justify-center text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: user.avatarColor }}
              >
                {user.username.slice(0, 2).toUpperCase()}
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-full ml-3 px-2.5 py-1.5 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass)] shadow-lg font-display text-[11px] font-bold whitespace-nowrap z-50">
                  {user.displayName} ({t.common.signOut})
                </span>
              </button>
            ) : (
              <div className="sah-card p-2.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-[4px] border border-[var(--brass)] flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: user.avatarColor }}
                  >
                    {user.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate text-[var(--ink)]">{user.displayName}</div>
                    <TierBadge tier={effectiveTier} onClick={() => selectTab('settings')} />
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="w-full py-1.5 rounded-[4px] text-[11px] font-display text-[var(--ink-muted)] hover:text-[var(--danger)] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <LogOut size={12} /> {t.common.signOut}
                </button>
              </div>
            )
          ) : sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              aria-label={t.common.signInGoogle}
              className="group relative sah-btn-active w-full h-12 min-h-[46px] flex items-center justify-center text-[10px]"
            >
              <Users size={18} />
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-full ml-3 px-2.5 py-1.5 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass)] shadow-lg font-display text-[11px] font-bold whitespace-nowrap z-50">
                {t.common.signInGoogle}
              </span>
            </button>
          ) : (
            <div className="space-y-2">
              <button onClick={() => setShowAuthModal(true)} className="sah-btn-active w-full py-2.5 text-xs">
                {t.common.signInGoogle}
              </button>
              <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-muted-wood)]">
                <span className="font-display text-[10px]">{t.common.activeTier}</span>
                <TierBadge tier={effectiveTier} onClick={() => selectTab('settings')} />
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 md:h-screen">
        {/* Top Header Bar (Mobile) */}
        <header className="md:hidden sticky top-0 z-30 bg-[var(--wood-deep)] border-b-[1.5px] border-[var(--brass)] px-3.5 py-2 flex items-center justify-between zen-hide">
          <button onClick={() => selectTab('play')} className="flex items-center gap-2 cursor-pointer">
            <img
              src="/assets/grandsquare-medallion.png"
              alt="GrandSquare Chess"
              className="w-9 h-9 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)] shrink-0"
            />
            <span className="font-display text-sm tracking-[0.1em] text-[var(--text-on-wood)]">GRANDSQUARE</span>
            <span className="px-1.5 py-0.5 rounded-[3px] text-[10px] font-display bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)]">
              SF19
            </span>
          </button>
          <div className="flex items-center gap-1">
            <button onClick={() => setBufferOpen(true)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[4px] text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)]" aria-label={t.nav.buffer} title={t.nav.buffer}><Clipboard size={19} /></button>
            <button onClick={() => selectTab('community')} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[4px] text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)]" aria-label={t.nav.community}><Users size={19} /></button>
            <button onClick={() => selectTab('settings')} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[4px] text-[var(--text-muted-wood)] hover:text-[var(--text-on-wood)]" aria-label={t.nav.settings}><Settings size={19} /></button>
            {!user && (
              <button onClick={() => setShowAuthModal(true)} className="sah-btn-active px-3 py-1.5 min-h-[36px] text-[11px]">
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

        {/* Mobile Tools Popup Sheet */}
        {toolsOpen && (
          <div className="md:hidden fixed bottom-[62px] right-2 z-40 w-56 rounded-[4px] bg-[var(--parchment)] text-[var(--ink)] border-[1.5px] border-[var(--brass)] shadow-2xl p-2 space-y-1 zen-hide">
            <div className="px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-[var(--forest)] border-b border-[var(--brass)]/40">
              {t.nav.tools}
            </div>
            {toolsNav.map((tool) => {
              const ToolIcon = tool.icon;
              const active = activeTab === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => selectTab(tool.id)}
                  className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2.5 rounded-[4px] font-display text-xs cursor-pointer ${
                    active
                      ? 'bg-[var(--forest)] text-[var(--accent-fg)] border border-[var(--brass-bright)]'
                      : 'text-[var(--ink)] hover:bg-[var(--parchment-alt)]'
                  }`}
                >
                  <ToolIcon size={16} />
                  <span>{tool.label}</span>
                </button>
              );
            })}
          </div>
        )}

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
                onClick={() => selectTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-2.5 min-h-[54px] font-display text-[10px] gap-0.5 cursor-pointer transition ${
                  active
                    ? 'bg-[var(--forest)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted-wood)]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--brass-bright)]" />
                )}
                <Icon size={19} />
                <span className="truncate max-w-full px-0.5">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setToolsOpen((o) => !o)}
            className={`relative flex flex-col items-center justify-center py-2.5 min-h-[54px] font-display text-[10px] gap-0.5 cursor-pointer transition ${
              isToolActive || toolsOpen
                ? 'bg-[var(--forest)] text-[var(--accent-fg)]'
                : 'text-[var(--text-muted-wood)]'
            }`}
          >
            {(isToolActive || toolsOpen) && (
              <span className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--brass-bright)]" />
            )}
            <Wrench size={19} />
            <span className="truncate max-w-full px-0.5">{t.nav.tools}</span>
          </button>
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
