import React, { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Clipboard, Copy, Pencil, Plus, Trash2, X, Microscope, Swords, BookOpen } from 'lucide-react';
import {
  addBufferEntry,
  deleteBufferEntry,
  detectBufferType,
  loadBuffer,
  renameBufferEntry,
  type BufferEntry,
  type BufferEntryType,
} from '../lib/clipboardBuffer';
import { useApp } from '../lib/store';

export const BufferDrawer: React.FC = () => {
  const { bufferOpen, setBufferOpen, openInAnalyze, openInPlay, openInStudy } = useApp();
  const [entries, setEntries] = useState<BufferEntry[]>([]);
  const [filter, setFilter] = useState<'all' | BufferEntryType>('all');
  const [newName, setNewName] = useState('');
  const [newValue, setNewValue] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (bufferOpen) setEntries(loadBuffer());
  }, [bufferOpen]);

  const filtered = useMemo(
    () => (filter === 'all' ? entries : entries.filter((e) => e.type === filter)),
    [entries, filter]
  );

  if (!bufferOpen) return null;

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2000);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newValue.trim();
    if (!raw) return;
    const type = detectBufferType(raw);
    const next = addBufferEntry({ name: newName.trim() || undefined, value: raw, type });
    setEntries(next);
    setNewName('');
    setNewValue('');
    flash(`Saved ${type.toUpperCase()}`);
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) setNewValue(text.trim());
    } catch {
      flash('Clipboard unavailable');
    }
  };

  const handleLoad = (entry: BufferEntry, target: 'analyze' | 'play' | 'study') => {
    if (entry.type === 'fen') {
      try {
        new Chess(entry.value);
      } catch {
        flash('Invalid FEN');
        return;
      }
      if (target === 'analyze') {
        openInAnalyze({ initialFen: entry.value, moves: [] });
      } else if (target === 'play') {
        openInPlay({ initialFen: entry.value });
      } else {
        openInStudy({ title: entry.name, fen: entry.value, pgn: '' });
      }
    } else {
      try {
        const c = new Chess();
        c.loadPgn(entry.value);
        const hist = c.history();
        const startFen = c.header()?.FEN ?? undefined;
        if (target === 'analyze') {
          openInAnalyze({ initialFen: startFen, moves: hist });
        } else if (target === 'play') {
          openInPlay({ initialFen: c.fen() });
        } else {
          openInStudy({ title: entry.name, fen: startFen, pgn: entry.value });
        }
      } catch {
        flash('Invalid PGN');
        return;
      }
    }
    setBufferOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55" onClick={() => setBufferOpen(false)}>
      <aside
        className="w-full max-w-md h-full sah-wood-bg border-l-[1.5px] border-[var(--brass)] flex flex-col p-4 space-y-3 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        aria-label="PGN/FEN Buffer Drawer"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--brass)]/40">
          <div className="flex items-center gap-2">
            <Clipboard size={18} className="text-[var(--brass-bright)]" />
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-[var(--text-on-wood)]">
              PGN / FEN Buffer
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setBufferOpen(false)}
            className="sah-btn p-1.5"
            aria-label="Close buffer drawer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Add entry */}
        <form onSubmit={handleAdd} className="sah-card p-3 space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Label (optional)"
              className="sah-input flex-1 px-2.5 py-1.5"
            />
            <button type="button" onClick={handlePasteClipboard} className="sah-btn px-2.5 py-1.5">
              Paste
            </button>
          </div>
          <textarea
            rows={2}
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="Paste FEN or PGN..."
            className="sah-input w-full px-2.5 py-1.5 font-mono-num"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="font-body text-[var(--ink-muted)]">{notice}</span>
            <button type="submit" className="sah-btn-active px-3 py-1.5 flex items-center gap-1">
              <Plus size={13} /> Save
            </button>
          </div>
        </form>

        {/* Filter bar */}
        <div className="flex items-center gap-1.5 text-xs">
          {(['all', 'fen', 'pgn'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1 ${filter === f ? 'sah-btn-active' : 'sah-btn'}`}
            >
              {f === 'all' ? `All (${entries.length})` : f.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Saved items */}
        <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
          {filtered.length === 0 ? (
            <div className="sah-card p-6 text-center font-body text-sm text-[var(--ink-muted)]">
              No saved {filter === 'all' ? 'FEN/PGN entries' : filter.toUpperCase()} yet.
            </div>
          ) : (
            filtered.map((entry) => (
              <div key={entry.id} className="sah-card p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  {editingId === entry.id ? (
                    <div className="flex-1 flex items-center gap-1">
                      <input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="sah-input flex-1 px-2 py-1"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setEntries(renameBufferEntry(entry.id, editingName));
                          setEditingId(null);
                        }}
                        className="sah-btn-active px-2 py-1"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="px-1.5 py-0.5 rounded-[3px] font-display text-[9px] uppercase bg-[var(--forest)] text-[#F5EBD6] border border-[var(--brass-bright)] shrink-0">
                        {entry.type}
                      </span>
                      <span className="font-display font-bold truncate text-[var(--ink)]">{entry.name}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title="Copy"
                      onClick={() => {
                        navigator.clipboard?.writeText(entry.value).catch(() => {});
                        flash('Copied!');
                      }}
                      className="sah-btn p-1"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      title="Rename"
                      onClick={() => {
                        setEditingId(entry.id);
                        setEditingName(entry.name);
                      }}
                      className="sah-btn p-1"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      onClick={() => setEntries(deleteBufferEntry(entry.id))}
                      className="sah-btn p-1"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <div className="font-mono-num text-[10px] text-[var(--ink-muted)] line-clamp-2 break-all bg-[var(--parchment-alt)] px-2 py-1 rounded-[3px]">
                  {entry.value}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button type="button" onClick={() => handleLoad(entry, 'analyze')} className="sah-btn py-1 flex items-center justify-center gap-1 text-[10px]">
                    <Microscope size={11} /> Analyze
                  </button>
                  <button type="button" onClick={() => handleLoad(entry, 'play')} className="sah-btn py-1 flex items-center justify-center gap-1 text-[10px]">
                    <Swords size={11} /> Play
                  </button>
                  <button type="button" onClick={() => handleLoad(entry, 'study')} className="sah-btn py-1 flex items-center justify-center gap-1 text-[10px]">
                    <BookOpen size={11} /> Study
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
