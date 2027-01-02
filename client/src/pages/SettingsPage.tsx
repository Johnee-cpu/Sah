import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Cpu,
  Globe,
  Mic,
  Palette,
  Play,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
  Volume2,
  X,
} from 'lucide-react';
import {
  TIER_CONFIGS,
  hasFeature,
  type BoardPalette,
  type MoveInputMode,
  type PieceSetId,
  type ThemeMode,
  type TierId,
  type WoodThemeId,
} from '@sah/shared';
import { useApp } from '../lib/store';
import { getPack, LANGUAGE_LIST } from '../lib/i18n';
import { ChessBoard } from '../components/ChessBoard';
import { TierBadge } from '../components/TierBadge';
import { stockfishClient, type EngineStatus, type UciLogEntry } from '../lib/stockfishWorker';
import { isVoiceRecognitionSupported, speakImmediate } from '../lib/voice';
import { playChessSound } from '../lib/audio';
import { triggerHaptic } from '../lib/haptics';

const WOOD_THEMES: Array<{
  id: WoodThemeId;
  woodDeep: string;
  boardDark: string;
  boardLight: string;
}> = [
  { id: 'walnut', woodDeep: '#23150D', boardDark: '#7A4B2A', boardLight: '#E6D5B8' },
  { id: 'oak', woodDeep: '#5E3A18', boardDark: '#A86F38', boardLight: '#F2E5CE' },
  { id: 'maple', woodDeep: '#C2A47C', boardDark: '#B58958', boardLight: '#F7EFE0' },
  { id: 'ebony', woodDeep: '#141312', boardDark: '#363330', boardLight: '#E8DEC8' },
  { id: 'mahogany', woodDeep: '#3B1410', boardDark: '#78281F', boardLight: '#EFE0C9' },
];

const BOARD_PALETTE_IDS: Array<{ id: BoardPalette; locked?: boolean }> = [
  { id: 'wood' },
  { id: 'walnut' },
  { id: 'emerald' },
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
  const [showLogModal, setShowLogModal] = useState(false);
  const [uciLog, setUciLog] = useState<UciLogEntry[]>([]);

  useEffect(() => stockfishClient.onStatusChange(setSfStatus), []);
  useEffect(() => {
    if (!showLogModal) return;
    return stockfishClient.onLog(setUciLog);
  }, [showLogModal]);

  const voiceSupported = isVoiceRecognitionSupported();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl flex items-center gap-2 text-[var(--text-on-wood)]">
          <Settings size={22} className="text-[var(--wood-accent)]" /> {t.settings.title}
        </h1>
        <p className="font-body text-sm text-[var(--text-muted-wood)]">{t.settings.subtitle}</p>
      </div>

      {/* Appearance & Board Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* 5 Switchable Wood Themes + Piece Style */}
          <section className="sah-card p-5 space-y-4">
            <h2 className="font-display text-sm flex items-center gap-2 text-[var(--ink)]">
              <Palette size={16} className="text-[var(--forest)]" /> {t.settings.themeBoardTitle}
            </h2>

            {/* 5 Wood Theme Swatches */}
            <div className="space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-[11px] text-[var(--ink-muted)]">{t.settings.woodThemeHeader}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      theme: settings.theme === 'high-contrast' ? 'dark' : 'high-contrast',
                      ...(settings.theme !== 'high-contrast' ? { boardPalette: 'high-contrast' } : { boardPalette: 'wood' }),
                    })
                  }
                  className={`px-3 py-1.5 min-h-[34px] rounded-[4px] border-[1.5px] font-display text-[10px] cursor-pointer ${
                    settings.theme === 'high-contrast'
                      ? 'bg-black text-yellow-300 border-yellow-300'
                      : 'bg-[var(--parchment-alt)] text-[var(--ink)] border-[var(--brass)]'
                  }`}
                >
                  ★ {t.settings.highContrast} ({t.common.freeAllTiers})
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {WOOD_THEMES.map((wt) => {
                  const active = settings.woodTheme === wt.id && settings.theme !== 'high-contrast';
                  const loc = t.settings.woodThemes[wt.id];
                  return (
                    <button
                      key={wt.id}
                      type="button"
                      onClick={() => updateSettings({ woodTheme: wt.id, theme: 'dark', boardPalette: 'wood' })}
                      className={`p-2.5 rounded-[4px] border-[1.5px] text-left cursor-pointer transition flex flex-col items-center gap-1.5 ${
                        active
                          ? 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)] shadow-sm'
                          : 'bg-[var(--parchment-alt)] text-[var(--ink)] border-[var(--brass)] hover:bg-[var(--card-hover)]'
                      }`}
                    >
                      <span
                        className="w-8 h-8 rounded-full border-[2px] border-[#B5945B] shadow-inner shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${wt.woodDeep} 50%, ${wt.boardDark} 50%)`,
                        }}
                      />
                      <span className="font-display text-[10px] text-center leading-tight">{loc.name}</span>
                      <span className="text-[10px] opacity-80 text-center">{loc.subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Piece Style Toggle: Classic Wood Staunton vs Dubrovnik + others */}
            <div className="space-y-2 text-xs">
              <div className="font-display text-[11px] text-[var(--ink-muted)]">{t.settings.pieceSet}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {([
                  { id: 'staunton' as PieceSetId, label: t.settings.stauntonTitle, desc: t.settings.stauntonDesc },
                  { id: 'dubrovnik' as PieceSetId, label: t.settings.dubrovnikTitle, desc: t.settings.dubrovnikDesc },
                ]).map((ps) => {
                  const active = settings.pieceSet === ps.id;
                  return (
                    <button
                      key={ps.id}
                      type="button"
                      onClick={() => updateSettings({ pieceSet: ps.id })}
                      className={`p-2.5 rounded-[4px] border-[1.5px] text-left cursor-pointer transition ${
                        active
                          ? 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)]'
                          : 'bg-[var(--parchment-alt)] text-[var(--ink)] border-[var(--brass)] hover:bg-[var(--card-hover)]'
                      }`}
                    >
                      <div className="font-display text-[11px]">{ps.label}</div>
                      <div className="text-[11px] opacity-85 mt-0.5">{ps.desc}</div>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-4 gap-2 pt-1">
                {(['merida', 'modern', 'classic', 'minimal'] as PieceSetId[]).map((ps) => (
                  <button
                    key={ps}
                    type="button"
                    onClick={() => updateSettings({ pieceSet: ps })}
                    className={`py-2 min-h-[36px] rounded-[4px] border-[1.5px] font-display text-[10px] cursor-pointer ${
                      settings.pieceSet === ps
                        ? 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)]'
                        : 'bg-[var(--parchment-alt)] text-[var(--ink)] border-[var(--brass)]'
                    }`}
                  >
                    {t.settings.pieces[ps as keyof typeof t.settings.pieces] ?? ps}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-display text-[11px] text-[var(--ink-muted)]">{t.settings.boardPalette}</div>
              <div className="flex flex-wrap gap-2">
                {BOARD_PALETTE_IDS.map((p) => {
                  const locked = Boolean(p.locked && !extraThemes);
                  const label =
                    p.id === 'wood'
                      ? t.settings.matchWoodTheme
                      : t.settings.palettes[p.id as keyof typeof t.settings.palettes] ?? p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => { if (!locked) updateSettings({ boardPalette: p.id }); }}
                      className={`px-3 py-2 min-h-[36px] rounded-[4px] border-[1.5px] font-display text-[10px] flex items-center gap-1.5 cursor-pointer ${
                        settings.boardPalette === p.id
                          ? 'bg-[var(--forest)] text-[var(--accent-fg)] border-[var(--brass-bright)]'
                          : 'border-[var(--brass)] bg-[var(--parchment-alt)] text-[var(--ink)]'
                      } ${locked ? 'opacity-60' : ''}`}
                    >
                      <span>{label}</span>
                      {locked && <TierBadge tier="plus" locked />}
                    </button>
                  );
                })}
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
              { key: 'hapticsEnabled' as const, label: t.settings.hapticsLabel },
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
                    if (item.key === 'hapticsEnabled' && e.target.checked) triggerHaptic('move', true);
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

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center gap-1.5"><Cpu size={14} className="text-[var(--accent)]" /> {t.settings.stockfishOfflineTitle}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                sfStatus === 'ready'
                  ? 'bg-[var(--forest)]/15 text-[var(--forest)] border-[var(--forest)]/40'
                  : sfStatus === 'loading'
                    ? 'bg-amber-600/15 text-[var(--warn)] border-amber-700/40'
                    : 'bg-[var(--bg-elev)] text-[var(--fg-muted)] border-[var(--border)]'
              }`}>
                {sfStatus}
              </span>
            </div>
            <p className="text-[11px] text-[var(--fg-muted)]">{t.settings.stockfishOfflineDesc}</p>

            {/* Configurable SF19 Performance Controls */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <label className="space-y-1">
                <span className="text-[var(--fg-muted)] block">{t.settings.engineDepthLabel}</span>
                <select
                  value={settings.engineDepth}
                  onChange={(e) => updateSettings({ engineDepth: Number(e.target.value) })}
                  className="sah-input w-full px-2 py-1.5"
                >
                  {[10, 12, 14, 16, 18, 20, 22].map((d) => (
                    <option key={d} value={d}>{t.settings.engineDepthOption} {d}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--fg-muted)] block">{t.settings.engineMoveTimeLabel}</span>
                <select
                  value={settings.engineMovetimeMs}
                  onChange={(e) => updateSettings({ engineMovetimeMs: Number(e.target.value) })}
                  className="sah-input w-full px-2 py-1.5"
                >
                  <option value={0}>{t.settings.engineUseDepth}</option>
                  <option value={500}>0.5s</option>
                  <option value={1000}>1.0s</option>
                  <option value={2000}>2.0s</option>
                  <option value={5000}>5.0s</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--fg-muted)] block">{t.settings.engineHashLabel}</span>
                <select
                  value={settings.engineHashMb}
                  onChange={(e) => {
                    const mb = Number(e.target.value);
                    updateSettings({ engineHashMb: mb });
                    stockfishClient.setHashMb(mb);
                  }}
                  className="sah-input w-full px-2 py-1.5"
                >
                  {[16, 32, 64, 128].map((mb) => (
                    <option key={mb} value={mb}>{mb} MB</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--fg-muted)] block">{t.settings.engineMultiPvLabel}</span>
                <select
                  value={settings.engineMultiPv}
                  onChange={(e) => updateSettings({ engineMultiPv: Number(e.target.value) })}
                  className="sah-input w-full px-2 py-1.5"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n} {n === 1 ? t.settings.lineSingular : t.settings.linePlural}</option>
                  ))}
                </select>
              </label>
            </div>

            {sfStatus === 'error' && stockfishClient.getErrorMessage() && (
              <div className="text-[11px] text-[var(--danger)] font-mono-num break-words bg-[var(--bg)] border border-[var(--border)] rounded-lg px-2.5 py-1.5">
                {stockfishClient.getErrorMessage()}
              </div>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => stockfishClient.restart(settings.engineHashMb)}
                disabled={sfStatus === 'loading'}
                className="sah-btn py-2 min-h-[38px] flex items-center justify-center gap-1"
              >
                <RefreshCw size={12} className={sfStatus === 'loading' ? 'animate-spin' : ''} /> {t.settings.restartSf19}
              </button>
              <button
                type="button"
                onClick={() => setShowLogModal(true)}
                className="sah-btn py-2 min-h-[38px] flex items-center justify-center gap-1"
              >
                <Terminal size={12} /> {t.settings.uciLog}
              </button>
            </div>
            <button
              onClick={() => stockfishClient.init(true)}
              disabled={sfStatus === 'ready' || sfStatus === 'loading'}
              className="sah-btn-ghost w-full py-2 min-h-[38px]"
            >
              {sfStatus === 'ready' ? t.settings.engineReadyCached : sfStatus === 'loading' ? t.settings.loadingWasm : t.settings.preloadStockfish}
            </button>
          </div>
        </div>
      </div>

      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setShowLogModal(false)}>
          <div className="sah-card w-full max-w-2xl max-h-[80vh] flex flex-col p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--ink)] flex items-center gap-1.5">
                <Terminal size={15} /> {t.settings.uciLogTitle} ({uciLog.length})
              </h3>
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const text = uciLog.map((l) => `[${l.ts}] ${l.dir.toUpperCase()}: ${l.text}`).join('\n');
                    navigator.clipboard?.writeText(text).catch(() => {});
                  }}
                  className="sah-btn px-3 py-1.5 min-h-[36px]"
                >
                  {t.settings.copy}
                </button>
                <button type="button" onClick={() => stockfishClient.clearLog()} className="sah-btn px-3 py-1.5 min-h-[36px]">
                  {t.settings.clear}
                </button>
                <button type="button" onClick={() => setShowLogModal(false)} className="sah-btn min-w-[36px] min-h-[36px] flex items-center justify-center p-2 cursor-pointer" aria-label={t.common.close}>
                  <X size={14} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto bg-[#1b1612] text-[#f5ebd6] rounded-[4px] border border-[var(--brass)] p-3 font-mono-num text-[11px] space-y-1">
              {uciLog.length === 0 ? (
                <div className="opacity-60">{t.settings.uciLogEmpty}</div>
              ) : (
                uciLog.map((entry, idx) => (
                  <div key={`${entry.ts}-${idx}`} className="break-all leading-snug">
                    <span className="opacity-50 mr-1.5">{entry.ts}</span>
                    <span className={
                      entry.dir === 'out' ? 'text-emerald-300 font-bold mr-1.5' :
                      entry.dir === 'sys' ? 'text-amber-300 font-bold mr-1.5' :
                      'text-sky-300 mr-1.5'
                    }>
                      {entry.dir === 'out' ? '»' : entry.dir === 'sys' ? '!' : '«'}
                    </span>
                    <span>{entry.text}</span>
                  </div>
                ))
              )}
            </div>
            <p className="font-body text-[11px] text-[var(--ink-muted)]">
              {t.settings.uciLogNote}
            </p>
          </div>
        </div>
      )}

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
