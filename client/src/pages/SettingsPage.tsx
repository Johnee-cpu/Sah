import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Cpu,
  Globe,
  Mic,
  Palette,
  Play,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  TIER_CONFIGS,
  hasFeature,
  type BoardPalette,
  type MoveInputMode,
  type PieceSetId,
  type ThemeMode,
  type TierId,
} from '@sah/shared';
import { useApp } from '../lib/store';
import { getPack, LANGUAGE_LIST } from '../lib/i18n';
import { ChessBoard } from '../components/ChessBoard';
import { TierBadge } from '../components/TierBadge';
import { stockfishClient, type EngineStatus } from '../lib/stockfishWorker';
import { isVoiceRecognitionSupported, speakImmediate } from '../lib/voice';
import { playChessSound } from '../lib/audio';

const BOARD_PALETTE_IDS: Array<{ id: BoardPalette; locked?: boolean }> = [
  { id: 'emerald' },
  { id: 'walnut' },
  { id: 'high-contrast' },
  { id: 'slate', locked: true },
  { id: 'ice', locked: true },
  { id: 'mahogany', locked: true },
];

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, effectiveTier, switchTier, user, setShowAuthModal, replaySplash } = useApp();
  const t = getPack(settings.language);
  const extraThemes = hasFeature(effectiveTier, 'extraThemes');
  const [sfStatus, setSfStatus] = useState<EngineStatus>(stockfishClient.getStatus());

  useEffect(() => stockfishClient.onStatusChange(setSfStatus), []);

  const voiceSupported = isVoiceRecognitionSupported();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Settings size={22} className="text-[var(--accent)]" /> {t.settings.title}
        </h1>
        <p className="text-xs text-[var(--fg-muted)]">{t.settings.subtitle}</p>
      </div>

      {/* Appearance & Board Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* Theme, Board & Piece Sets */}
          <section className="sah-card p-5 space-y-4">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Palette size={16} className="text-[var(--accent)]" /> {t.settings.themeBoardTitle}
            </h2>

            <div className="space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--fg-muted)]">{t.settings.appTheme}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/35">
                  {t.settings.highContrast} · {t.common.freeAllTiers}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([
                  { id: 'dark', label: t.settings.darkObsidian },
                  { id: 'amoled', label: t.settings.amoledBlack },
                  { id: 'light', label: t.settings.lightClassic },
                  { id: 'high-contrast', label: `★ ${t.settings.highContrast}` },
                ] as Array<{ id: ThemeMode; label: string }>).map((th) => (
                  <button
                    key={th.id}
                    onClick={() => {
                      updateSettings({
                        theme: th.id,
                        ...(th.id === 'high-contrast' ? { boardPalette: 'high-contrast' } : {}),
                      });
                    }}
                    className={`py-2.5 px-2 rounded-xl border font-semibold cursor-pointer transition ${
                      settings.theme === th.id
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : th.id === 'high-contrast'
                          ? 'bg-black text-yellow-300 border-yellow-300'
                          : 'bg-[var(--bg-elev)] border-[var(--border)]'
                    }`}
                  >
                    {th.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-[var(--fg-muted)]">{t.settings.boardPalette}</div>
              <div className="flex flex-wrap gap-2">
                {BOARD_PALETTE_IDS.map((p) => {
                  const locked = Boolean(p.locked && !extraThemes);
                  return (
                    <button
                      key={p.id}
                      onClick={() => { if (!locked) updateSettings({ boardPalette: p.id }); }}
                      className={`px-3 py-2 rounded-xl border flex items-center gap-1.5 cursor-pointer ${
                        settings.boardPalette === p.id
                          ? 'border-[var(--accent)] bg-[var(--card-hover)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--bg-elev)]'
                      } ${locked ? 'opacity-60' : ''}`}
                    >
                      <span>{t.settings.palettes[p.id]}</span>
                      {locked && <TierBadge tier="plus" locked />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-[var(--fg-muted)]">{t.settings.pieceSet}</div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {(['staunton', 'merida', 'modern', 'classic', 'minimal'] as PieceSetId[]).map((ps) => (
                  <button
                    key={ps}
                    onClick={() => updateSettings({ pieceSet: ps })}
                    className={`py-2 rounded-xl border font-semibold cursor-pointer ${
                      settings.pieceSet === ps
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--bg-elev)] border-[var(--border)]'
                    }`}
                  >
                    {t.settings.pieces[ps]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 9-Language Packs */}
          <section className="sah-card p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Globe size={16} className="text-[var(--accent)]" /> {t.settings.languageTitle}
              </h2>
              <span className="font-mono-num text-[11px] text-[var(--accent)]">{t.locale}</span>
            </div>
            <p className="text-[var(--fg-muted)]">{t.settings.languageDesc}</p>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGE_LIST.map((lp) => {
                const active = settings.language === lp.code;
                return (
                  <button
                    key={lp.code}
                    onClick={() => {
                      updateSettings({ language: lp.code });
                      if (settings.spokenMovesEnabled) {
                        void speakImmediate(lp.nativeName, lp.code, true, settings.speechRate);
                      }
                    }}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)] font-bold'
                        : 'bg-[var(--bg-elev)] border-[var(--border)] hover:bg-[var(--card-hover)]'
                    }`}
                  >
                    <div className="truncate">{lp.flag} {lp.nativeName}</div>
                    <div className="text-[10px] font-mono-num opacity-75">{lp.locale}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Blind & Vision-Impaired Accessibility + Voice Control */}
          <section className="sah-card p-5 space-y-3.5 text-xs">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Accessibility size={16} className="text-[var(--accent)]" /> {t.settings.accessibilityTitle}
              </h2>
              <p className="text-[var(--fg-muted)] mt-0.5">{t.settings.accessibilityDesc}</p>
            </div>

            <label className="flex items-center justify-between gap-3 cursor-pointer p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border)]">
              <div className="space-y-0.5">
                <div className="font-bold flex items-center gap-1.5">
                  <Mic size={14} className="text-[var(--accent)]" /> {t.settings.voiceControl}
                </div>
                <div className="text-[11px] text-[var(--fg-muted)]">
                  {t.settings.voiceControlDesc}
                  {!voiceSupported && ` (${t.settings.voiceUnsupportedNote})`}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.voiceControlEnabled}
                onChange={(e) => updateSettings({ voiceControlEnabled: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)] shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border)]">
              <div className="space-y-0.5">
                <div className="font-bold flex items-center gap-1.5">
                  <Volume2 size={14} className="text-[var(--accent)]" /> {t.settings.spokenMoves}
                </div>
                <div className="text-[11px] text-[var(--fg-muted)]">{t.settings.spokenMovesDesc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings.spokenMovesEnabled}
                onChange={(e) => {
                  const on = e.target.checked;
                  updateSettings({ spokenMovesEnabled: on });
                  if (on) void speakImmediate(t.speech.yourTurn, settings.language, true, settings.speechRate);
                }}
                className="w-4 h-4 accent-[var(--accent)] shrink-0"
              />
            </label>

            {/* Speech Speed Selector */}
            <div className="p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border)] space-y-2">
              <div className="font-bold">{t.settings.speechRate}</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { rate: 0.75, label: t.settings.speechSlow },
                  { rate: 0.9, label: t.settings.speechNormal },
                  { rate: 1.05, label: t.settings.speechFast },
                ].map((opt) => (
                  <button
                    key={opt.rate}
                    type="button"
                    onClick={() => {
                      updateSettings({ speechRate: opt.rate });
                      if (settings.spokenMovesEnabled) {
                        void speakImmediate(t.speech.yourTurn, settings.language, true, opt.rate);
                      }
                    }}
                    className={`py-1.5 px-2 rounded-lg border font-semibold cursor-pointer ${
                      Math.abs(settings.speechRate - opt.rate) < 0.05
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--card)] border-[var(--border)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Pause After Spoken Move Selector (Critical for Blind Users) */}
            <div className="p-3 rounded-xl bg-[var(--bg-elev)] border border-[var(--border)] space-y-2">
              <div>
                <div className="font-bold">{t.settings.moveSpeechPause}</div>
                <div className="text-[11px] text-[var(--fg-muted)]">{t.settings.moveSpeechPauseDesc}</div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { ms: 800, label: t.settings.pauseShort },
                  { ms: 1400, label: t.settings.pauseMedium },
                  { ms: 2400, label: t.settings.pauseLong },
                ].map((opt) => (
                  <button
                    key={opt.ms}
                    type="button"
                    onClick={() => updateSettings({ moveSpeechPauseMs: opt.ms })}
                    className={`py-1.5 px-2 rounded-lg border font-semibold cursor-pointer ${
                      settings.moveSpeechPauseMs === opt.ms
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--card)] border-[var(--border)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-muted)]">
              {t.settings.keyboardNav}
            </div>
          </section>

          {/* Gameplay Controls */}
          <section className="sah-card p-5 space-y-4 text-xs">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Sliders size={16} className="text-[var(--accent)]" /> {t.settings.gameplayControls}
            </h2>

            <div className="flex items-center justify-between">
              <span className="font-medium">{t.settings.moveInput}</span>
              <select
                value={settings.moveInput}
                onChange={(e) => updateSettings({ moveInput: e.target.value as MoveInputMode })}
                className="sah-input px-3 py-1.5"
              >
                <option value="both">{t.settings.dragAndTap}</option>
                <option value="drag">{t.settings.dragOnly}</option>
                <option value="tap">{t.settings.tapOnly}</option>
                <option value="release">{t.settings.moveOnRelease}</option>
              </select>
            </div>

            {[
              { key: 'premoves' as const, label: t.settings.enablePremoves },
              { key: 'soundEnabled' as const, label: t.settings.soundEffects },
              { key: 'showCoordinates' as const, label: t.settings.showCoordinates },
              { key: 'showLegalMoves' as const, label: t.settings.highlightLegal },
              { key: 'zenMode' as const, label: t.settings.zenFocusMode },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between cursor-pointer">
                <span className="font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => {
                    updateSettings({ [item.key]: e.target.checked });
                    if (item.key === 'soundEnabled' && e.target.checked) playChessSound('move', true);
                  }}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
              </label>
            ))}

            <button
              onClick={replaySplash}
              className="sah-btn-ghost w-full py-2 flex items-center justify-center gap-1.5"
            >
              <Play size={13} /> {t.settings.replaySplash}
            </button>
          </section>
        </div>

        {/* Right Preview Column (sticky so board stays pinned while scrolling settings) */}
        <div className="lg:col-span-5 lg:sticky lg:top-0 sah-card p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">{t.settings.liveBoardPreview}</div>
          <ChessBoard
            fen="r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 3 9"
            interactive={false}
            palette={settings.boardPalette}
            pieceSet={settings.pieceSet}
            showCoordinates={settings.showCoordinates}
            arrows={[{ from: 'f1', to: 'c4', color: '#10b981' }]}
          />
          <p className="text-[11px] text-[var(--fg-muted)] flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-[var(--accent)] shrink-0" /> {t.settings.rightClickArrows}
          </p>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center gap-1.5"><Cpu size={14} className="text-[var(--accent)]" /> {t.settings.stockfishOfflineTitle}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                sfStatus === 'ready'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : sfStatus === 'loading'
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'bg-[var(--bg-elev)] text-[var(--fg-muted)]'
              }`}>
                {sfStatus}
              </span>
            </div>
            <p className="text-[11px] text-[var(--fg-muted)]">{t.settings.stockfishOfflineDesc}</p>
            {sfStatus === 'error' && stockfishClient.getErrorMessage() && (
              <div className="text-[11px] text-[var(--danger)] font-mono-num break-words bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5">
                {stockfishClient.getErrorMessage()}
              </div>
            )}
            <button
              onClick={() => stockfishClient.init(true)}
              disabled={sfStatus === 'ready' || sfStatus === 'loading'}
              className="sah-btn-ghost w-full py-2"
            >
              {sfStatus === 'ready' ? t.settings.engineReadyCached : sfStatus === 'loading' ? t.settings.loadingWasm : t.settings.preloadStockfish}
            </button>
          </div>
        </div>
      </div>

      {/* Configurable 3-Tier Demo Switcher */}
      <section className="sah-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2"><Sparkles size={16} className="text-[var(--gold)]" /> {t.settings.demoTierTitle}</h2>
            <p className="text-xs text-[var(--fg-muted)]">{t.settings.demoTierDesc}</p>
          </div>
          {!user && (
            <button onClick={() => setShowAuthModal(true)} className="sah-btn-ghost px-3 py-1.5 text-xs">
              {t.common.signIn}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {(['free', 'plus', 'pro'] as TierId[]).map((tid) => {
            const cfg = TIER_CONFIGS[tid];
            const active = effectiveTier === tid;
            return (
              <button
                key={tid}
                onClick={() => switchTier(tid)}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col gap-2 ${
                  active
                    ? 'bg-[var(--card-hover)] border-[var(--accent)]'
                    : 'bg-[var(--bg-elev)] border-[var(--border)] hover:bg-[var(--card-hover)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-base">{cfg.name}</span>
                  <span className="font-mono-num text-xs font-bold text-[var(--accent)]">{cfg.priceLabel}</span>
                </div>
                <p className="text-xs text-[var(--fg-muted)] flex-1">{cfg.tagline}</p>
                <div className="text-[11px] font-semibold text-[var(--fg)] pt-1">
                  {active ? t.settings.activeTierBadge : `${t.settings.switchTo} ${cfg.name}`}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
