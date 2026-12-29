import React, { useEffect, useState } from 'react';
import { Cpu, Palette, Settings, ShieldCheck, Sliders, Volume2, Sparkles } from 'lucide-react';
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
import { ChessBoard } from '../components/ChessBoard';
import { TierBadge } from '../components/TierBadge';
import { stockfishClient, type EngineStatus } from '../lib/stockfishWorker';

const BOARD_PALETTES: Array<{ id: BoardPalette; label: string; locked?: boolean }> = [
  { id: 'emerald', label: 'Emerald' },
  { id: 'walnut', label: 'Walnut' },
  { id: 'slate', label: 'Slate', locked: true },
  { id: 'ice', label: 'Ice', locked: true },
  { id: 'mahogany', label: 'Mahogany', locked: true },
];

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, effectiveTier, switchTier, user, setShowAuthModal } = useApp();
  const extraThemes = hasFeature(effectiveTier, 'extraThemes');
  const [sfStatus, setSfStatus] = useState<EngineStatus>(stockfishClient.getStatus());

  useEffect(() => stockfishClient.onStatusChange(setSfStatus), []);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2"><Settings size={22} className="text-[var(--accent)]" /> Settings &amp; Tiers</h1>
        <p className="text-xs text-[var(--fg-muted)]">Customize themes (Dark / Light / AMOLED), board feel, piece sets, audio, and preview Free / Plus / Pro tiers.</p>
      </div>

      {/* Appearance & Board Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <section className="sah-card p-5 space-y-4">
            <h2 className="text-sm font-bold flex items-center gap-2"><Palette size={16} className="text-[var(--accent)]" /> Theme &amp; Board Style</h2>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-[var(--fg-muted)]">App Theme</div>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'dark', label: 'Dark Obsidian' },
                  { id: 'amoled', label: 'AMOLED Black' },
                  { id: 'light', label: 'Light Classic' },
                ] as Array<{ id: ThemeMode; label: string }>).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => updateSettings({ theme: t.id })}
                    className={`py-2.5 rounded-xl border font-semibold cursor-pointer transition ${
                      settings.theme === t.id
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--bg-elev)] border-[var(--border)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-[var(--fg-muted)]">Board Palette</div>
              <div className="flex flex-wrap gap-2">
                {BOARD_PALETTES.map((p) => {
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
                      <span>{p.label}</span>
                      {locked && <TierBadge tier="plus" locked />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-[var(--fg-muted)]">Piece Set</div>
              <div className="grid grid-cols-3 gap-2">
                {(['modern', 'classic', 'minimal'] as PieceSetId[]).map((ps) => (
                  <button
                    key={ps}
                    onClick={() => updateSettings({ pieceSet: ps })}
                    className={`py-2 rounded-xl border capitalize font-medium cursor-pointer ${
                      settings.pieceSet === ps
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--bg-elev)] border-[var(--border)]'
                    }`}
                  >
                    {ps}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="sah-card p-5 space-y-4 text-xs">
            <h2 className="text-sm font-bold flex items-center gap-2"><Sliders size={16} className="text-[var(--accent)]" /> Gameplay Controls</h2>

            <div className="flex items-center justify-between">
              <span className="font-medium">Move Input</span>
              <select
                value={settings.moveInput}
                onChange={(e) => updateSettings({ moveInput: e.target.value as MoveInputMode })}
                className="sah-input px-3 py-1.5"
              >
                <option value="both">Drag &amp; Tap</option>
                <option value="drag">Drag Only</option>
                <option value="tap">Tap Only</option>
                <option value="release">Move on Release</option>
              </select>
            </div>

            {[
              { key: 'premoves' as const, label: 'Enable Multi-Premoves' },
              { key: 'soundEnabled' as const, label: 'Synthesized Audio Sounds', icon: Volume2 },
              { key: 'showCoordinates' as const, label: 'Show Board Coordinates' },
              { key: 'showLegalMoves' as const, label: 'Highlight Legal Moves' },
              { key: 'zenMode' as const, label: 'Zen Focus Mode (Hide Chrome)' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between cursor-pointer">
                <span className="font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
              </label>
            ))}
          </section>
        </div>

        <div className="lg:col-span-5 sah-card p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">Live Board Preview</div>
          <ChessBoard
            fen="r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4"
            interactive={false}
            palette={settings.boardPalette}
            pieceSet={settings.pieceSet}
            showCoordinates={settings.showCoordinates}
            arrows={[{ from: 'f3', to: 'g5', color: '#10b981' }]}
          />
          <p className="text-[11px] text-[var(--fg-muted)] flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-[var(--accent)]" /> Right-click &amp; drag on any live board to draw arrows.
          </p>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center gap-1.5"><Cpu size={14} className="text-[var(--accent)]" /> Stockfish 19 WASM (Offline)</span>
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
            <p className="text-[11px] text-[var(--fg-muted)]">
              1.76 MB single-threaded WASM engine cached by the PWA for deep offline analysis, Game Review, and bots.
            </p>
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
              {sfStatus === 'ready' ? '✓ Engine Ready & Offline-Cached' : sfStatus === 'loading' ? 'Loading WASM…' : 'Preload Stockfish 19 Now'}
            </button>
          </div>
        </div>
      </div>

      {/* Configurable 3-Tier Demo Switcher */}
      <section className="sah-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2"><Sparkles size={16} className="text-[var(--gold)]" /> Demo Tier Switcher (Free / Plus / Pro)</h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Controlled by <code className="font-mono-num text-[var(--accent)]">shared/src/tiers.ts</code>. Core play, rated puzzles, Storm/Streak &amp; local analysis stay free forever.
            </p>
          </div>
          {!user && (
            <button onClick={() => setShowAuthModal(true)} className="sah-btn-ghost px-3 py-1.5 text-xs">
              Sign in to persist tier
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
                  {active ? '✓ Active Tier' : 'Switch to ' + cfg.name}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
