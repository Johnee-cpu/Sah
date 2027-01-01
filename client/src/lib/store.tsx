import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type {
  BoardPalette,
  LanguageCode,
  MoveInputMode,
  PieceSetId,
  ThemeMode,
  TierId,
  UserPublic,
  WoodThemeId,
} from '@sah/shared';
import { apiFetch } from './api';
import { ensureAudioUnlocked } from './audio';
import { ensureSpeechUnlocked } from './voice';
import { auth } from './firebase';
import { getClientToken, getSocket } from './socket';

export interface AppSettings {
  theme: ThemeMode;
  woodTheme: WoodThemeId;
  boardPalette: BoardPalette;
  pieceSet: PieceSetId;
  moveInput: MoveInputMode;
  premoves: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  zenMode: boolean;
  offlinePuzzleCount: number;
  language: LanguageCode;
  voiceControlEnabled: boolean;
  spokenMovesEnabled: boolean;
  speechRate: number;
  moveSpeechPauseMs: number;
  engineDepth: number;
  engineMovetimeMs: number;
  engineHashMb: number;
  engineMultiPv: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  woodTheme: 'walnut',
  boardPalette: 'wood',
  pieceSet: 'staunton',
  moveInput: 'both',
  premoves: true,
  soundEnabled: true,
  hapticsEnabled: true,
  showCoordinates: true,
  showLegalMoves: true,
  zenMode: false,
  offlinePuzzleCount: 24,
  language: 'en',
  voiceControlEnabled: false,
  spokenMovesEnabled: false,
  speechRate: 0.9,
  moveSpeechPauseMs: 1400,
  engineDepth: 14,
  engineMovetimeMs: 0,
  engineHashMb: 32,
  engineMultiPv: 3,
};

interface DailyUsageState {
  gameReviews: number;
  puzzleRush: number;
  puzzleBattle: number;
}

export interface PendingPlayPayload {
  initialFen: string;
  variant?: 'standard' | 'chess960';
  orientation?: 'w' | 'b';
}

export interface PendingStudyPayload {
  title: string;
  pgn?: string;
  fen?: string;
  notes?: string;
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
  pendingPlay: PendingPlayPayload | null;
  openInPlay: (payload: PendingPlayPayload) => void;
  clearPendingPlay: () => void;
  pendingStudy: PendingStudyPayload | null;
  openInStudy: (payload: PendingStudyPayload) => void;
  clearPendingStudy: () => void;
  bufferOpen: boolean;
  setBufferOpen: (v: boolean) => void;
  liveSpectateId: string | null;
  setLiveSpectateId: (id: string | null) => void;
  showAuthModal: boolean;
  setShowAuthModal: (v: boolean) => void;
  showSplash: boolean;
  dismissSplash: () => void;
  replaySplash: () => void;
}

export type TabId = 'play' | 'puzzles' | 'learn' | 'openings' | 'analyze' | 'board-editor' | 'watch' | 'community' | 'settings';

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
  const [pendingPlay, setPendingPlay] = useState<PendingPlayPayload | null>(null);
  const [pendingStudy, setPendingStudy] = useState<PendingStudyPayload | null>(null);
  const [bufferOpen, setBufferOpen] = useState(false);
  const [liveSpectateId, setLiveSpectateId] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Show 5s chess-motif splash once per session (auto-skipped when joining a ?challenge= link)
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      const params = new URLSearchParams(window.location.search);
      if (params.get('challenge')) return false;
      if (sessionStorage.getItem('sah_splash_seen') === '1') return false;
      return true;
    } catch {
      return false;
    }
  });

  const dismissSplash = useCallback(() => {
    setShowSplash(false);
    try {
      sessionStorage.setItem('sah_splash_seen', '1');
    } catch {
      // ignore
    }
  }, []);

  const replaySplash = useCallback(() => {
    setShowSplash(true);
  }, []);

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
    ensureAudioUnlocked();
    ensureSpeechUnlocked();
  }, []);

  useEffect(() => {
    const woodTheme = settings.woodTheme || 'walnut';
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute('data-wood-theme', woodTheme);
    document.documentElement.setAttribute('lang', settings.language);
    try {
      localStorage.setItem('sah_wood_theme', woodTheme);
    } catch {
      // ignore
    }
    const woodColors: Record<WoodThemeId, string> = {
      walnut: '#23150D',
      oak: '#5E3A18',
      maple: '#C2A47C',
      ebony: '#141312',
      mahogany: '#3B1410',
    };
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        settings.theme === 'high-contrast' ? '#000000' : woodColors[woodTheme] || '#23150D'
      );
    }
  }, [settings.theme, settings.woodTheme, settings.language]);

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

  const openInPlay = useCallback((payload: PendingPlayPayload) => {
    setPendingPlay(payload);
    setActiveTab('play');
  }, []);

  const clearPendingPlay = useCallback(() => setPendingPlay(null), []);

  const openInStudy = useCallback((payload: PendingStudyPayload) => {
    setPendingStudy(payload);
    setActiveTab('learn');
  }, []);

  const clearPendingStudy = useCallback(() => setPendingStudy(null), []);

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
        pendingPlay,
        openInPlay,
        clearPendingPlay,
        pendingStudy,
        openInStudy,
        clearPendingStudy,
        bufferOpen,
        setBufferOpen,
        liveSpectateId,
        setLiveSpectateId,
        showAuthModal,
        setShowAuthModal,
        showSplash,
        dismissSplash,
        replaySplash,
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
