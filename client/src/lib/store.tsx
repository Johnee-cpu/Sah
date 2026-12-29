import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type {
  BoardPalette,
  MoveInputMode,
  PieceSetId,
  ThemeMode,
  TierId,
  UserPublic,
} from '@sah/shared';
import { apiFetch } from './api';
import { auth } from './firebase';
import { getClientToken, getSocket } from './socket';

export interface AppSettings {
  theme: ThemeMode;
  boardPalette: BoardPalette;
  pieceSet: PieceSetId;
  moveInput: MoveInputMode;
  premoves: boolean;
  soundEnabled: boolean;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  zenMode: boolean;
  offlinePuzzleCount: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  boardPalette: 'emerald',
  pieceSet: 'modern',
  moveInput: 'both',
  premoves: true,
  soundEnabled: true,
  showCoordinates: true,
  showLegalMoves: true,
  zenMode: false,
  offlinePuzzleCount: 24,
};

interface DailyUsageState {
  gameReviews: number;
  puzzleRush: number;
  puzzleBattle: number;
}

interface AppContextValue {
  user: UserPublic | null;
  authLoading: boolean;
  usage: DailyUsageState;
  settings: AppSettings;
  activeTab: TabId;
  setActiveTab: (t: TabId) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  refreshUser: () => Promise<void>;
  setUser: (u: UserPublic | null) => void;
  switchTier: (tier: TierId) => Promise<void>;
  demoTierOverride: TierId;
  effectiveTier: TierId;
  pendingAnalysis: { initialFen?: string; moves?: string[]; whiteName?: string; blackName?: string } | null;
  openInAnalyze: (payload: { initialFen?: string; moves?: string[]; whiteName?: string; blackName?: string }) => void;
  clearPendingAnalysis: () => void;
  liveSpectateId: string | null;
  setLiveSpectateId: (id: string | null) => void;
  showAuthModal: boolean;
  setShowAuthModal: (v: boolean) => void;
}

export type TabId = 'play' | 'puzzles' | 'learn' | 'analyze' | 'watch' | 'community' | 'settings';

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [usage, setUsage] = useState<DailyUsageState>({ gameReviews: 0, puzzleRush: 0, puzzleBattle: 0 });
  const [activeTab, setActiveTab] = useState<TabId>('play');
  const [demoTierOverride, setDemoTierOverride] = useState<TierId>(() => {
    const saved = localStorage.getItem('sah_demo_tier');
    return saved === 'plus' || saved === 'pro' ? saved : 'free';
  });
  const [pendingAnalysis, setPendingAnalysis] = useState<AppContextValue['pendingAnalysis']>(null);
  const [liveSpectateId, setLiveSpectateId] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem('sah_settings');
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem('sah_settings', JSON.stringify(next));
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        settings.theme === 'amoled' ? '#000000' : settings.theme === 'light' ? '#f4f1ea' : '#0c1116'
      );
    }
  }, [settings.theme]);

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: UserPublic | null; usage?: DailyUsageState }>('/api/auth/me');
      setUser(data.user);
      if (data.usage) setUsage(data.usage);
      if (data.user) {
        const sock = getSocket();
        sock.emit('identity:set', {
          userId: data.user.id,
          clientToken: getClientToken(),
          username: data.user.username,
          rating: data.user.ratings.blitz,
        });
      }
    } catch {
      // Backend temporarily unavailable
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const sock = getSocket();
    const sendIdentity = () => {
      sock.emit('identity:set', {
        userId: user?.id ?? null,
        clientToken: getClientToken(),
        username: user?.username,
        rating: user?.ratings.blitz ?? 1500,
      });
    };
    sendIdentity();
    sock.on('connect', sendIdentity);
    return () => {
      sock.off('connect', sendIdentity);
    };
  }, [user]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        refreshUser();
      } else {
        setUser(null);
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, [refreshUser]);

  const switchTier = useCallback(
    async (tier: TierId) => {
      setDemoTierOverride(tier);
      localStorage.setItem('sah_demo_tier', tier);
      if (auth.currentUser) {
        try {
          const data = await apiFetch<{ user: UserPublic }>('/api/auth/tier', {
            method: 'POST',
            body: JSON.stringify({ tier }),
          });
          setUser(data.user);
        } catch {
          // ignore if offline
        }
      }
    },
    []
  );

  const openInAnalyze = useCallback((payload: AppContextValue['pendingAnalysis']) => {
    setPendingAnalysis(payload);
    setActiveTab('analyze');
  }, []);

  const clearPendingAnalysis = useCallback(() => setPendingAnalysis(null), []);

  const effectiveTier: TierId = user ? user.tier : demoTierOverride;

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        usage,
        settings,
        activeTab,
        setActiveTab,
        updateSettings,
        refreshUser,
        setUser,
        switchTier,
        demoTierOverride,
        effectiveTier,
        pendingAnalysis,
        openInAnalyze,
        clearPendingAnalysis,
        liveSpectateId,
        setLiveSpectateId,
        showAuthModal,
        setShowAuthModal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
