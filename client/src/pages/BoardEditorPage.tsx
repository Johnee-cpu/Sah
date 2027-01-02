import React, { useState, useMemo } from 'react';
import { Chess } from 'chess.js';
import {
  Copy,
  Check,
  FlipVertical2,
  Microscope,
  RotateCcw,
  Swords,
  Trash2,
} from 'lucide-react';
import { ChessPiece } from '../components/PieceSVGs';
import { useApp } from '../lib/store';
import { getPack } from '../lib/i18n';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS_DESC = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const EMPTY_FEN = '8/8/8/8/8/8/8/8 w - - 0 1';

type Brush = 'pointer' | 'trash' | 'wK' | 'wQ' | 'wR' | 'wB' | 'wN' | 'wP' | 'bK' | 'bQ' | 'bR' | 'bB' | 'bN' | 'bP';

function parseBoard(fen: string): (string | null)[][] {
  const placement = fen.split(' ')[0] || '8/8/8/8/8/8/8/8';
  const rows = placement.split('/');
  const board: (string | null)[][] = [];
  for (let r = 0; r < 8; r++) {
    const row: (string | null)[] = [];
    const line = rows[r] || '8';
    for (const ch of line) {
      if (ch >= '1' && ch <= '8') {
        for (let i = 0; i < Number(ch); i++) row.push(null);
      } else {
        const color = ch === ch.toUpperCase() ? 'w' : 'b';
        row.push(`${color}${ch.toUpperCase()}`);
      }
    }
    while (row.length < 8) row.push(null);
    board.push(row.slice(0, 8));
  }
  return board;
}

function boardToPlacement(board: (string | null)[][]): string {
  return board
    .map((row) => {
      let out = '';
      let empty = 0;
      for (const cell of row) {
        if (!cell) {
          empty++;
        } else {
          if (empty > 0) {
            out += String(empty);
            empty = 0;
          }
          const letter = cell[1];
          out += cell[0] === 'w' ? letter.toUpperCase() : letter.toLowerCase();
        }
      }
      if (empty > 0) out += String(empty);
      return out;
    })
    .join('/');
}

export const BoardEditorPage: React.FC = () => {
  const { settings, openInAnalyze, openInPlay } = useApp();
  const t = getPack(settings.language);
  const [board, setBoard] = useState<(string | null)[][]>(() => parseBoard(START_FEN));
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [castling, setCastling] = useState({ K: true, Q: true, k: true, q: true });
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [brush, setBrush] = useState<Brush>('wQ');
  const [fenInput, setFenInput] = useState(START_FEN);
  const [copied, setCopied] = useState(false);
  const [fenErr, setFenErr] = useState<string | null>(null);

  const builtFen = useMemo(() => {
    const castleStr =
      `${castling.K ? 'K' : ''}${castling.Q ? 'Q' : ''}${castling.k ? 'k' : ''}${castling.q ? 'q' : ''}` || '-';
    return `${boardToPlacement(board)} ${turn} ${castleStr} - 0 1`;
  }, [board, turn, castling]);

  const isLegalFen = useMemo(() => {
    try {
      new Chess(builtFen);
      return true;
    } catch {
      return false;
    }
  }, [builtFen]);

  const handleSquareClick = (r: number, c: number) => {
    setBoard((prev) => {
      const next = prev.map((row) => [...row]);
      if (brush === 'trash') {
        next[r][c] = null;
      } else if (brush === 'pointer') {
        // Clicking toggles clearing when pointer is selected
        next[r][c] = null;
      } else {
        next[r][c] = next[r][c] === brush ? null : brush;
      }
      return next;
    });
  };

  const applyFen = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    try {
      const parts = trimmed.split(/\s+/);
      setBoard(parseBoard(trimmed));
      setTurn(parts[1] === 'b' ? 'b' : 'w');
      const cs = parts[2] || '-';
      setCastling({
        K: cs.includes('K'),
        Q: cs.includes('Q'),
        k: cs.includes('k'),
        q: cs.includes('q'),
      });
      setFenErr(null);
      setFenInput(trimmed);
    } catch {
      setFenErr(t.editor.invalidFen);
    }
  };

  const copyFen = () => {
    navigator.clipboard?.writeText(builtFen).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const whitePieces: Brush[] = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP'];
  const blackPieces: Brush[] = ['bK', 'bQ', 'bR', 'bB', 'bN', 'bP'];

  const renderPaletteRow = (pieces: Brush[], label: string) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="font-display text-[10px] text-[var(--ink-muted)] min-w-12">{label}</span>
      {pieces.map((p) => {
        const active = brush === p;
        return (
          <button
            key={p}
            type="button"
            onClick={() => setBrush(p)}
            title={p}
            aria-label={p}
            className={`w-11 h-11 rounded-[4px] border-[1.5px] flex items-center justify-center cursor-pointer transition ${
              active
                ? 'bg-[var(--forest)] border-[var(--brass-bright)] ring-1 ring-[var(--brass-bright)]'
                : 'bg-[var(--parchment-alt)] border-[var(--brass)]/60 hover:border-[var(--brass-bright)]'
            }`}
          >
            <ChessPiece
              type={p[1].toLowerCase() as 'k' | 'q' | 'r' | 'b' | 'n' | 'p'}
              color={p[0] as 'w' | 'b'}
              set={settings.pieceSet}
              className="w-8 h-8"
            />
          </button>
        );
      })}
    </div>
  );

  const displayRows = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const displayCols = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div className="max-w-6xl mx-auto p-3 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-xl md:text-2xl text-[var(--text-on-wood)]">{t.editor.title}</h1>
          <p className="font-body text-sm text-[var(--text-muted-wood)]">
            {t.editor.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyFen(START_FEN)}
            className="sah-btn px-3 py-2 min-h-[38px] text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={13} /> {t.editor.startingPosition}
          </button>
          <button
            type="button"
            onClick={() => applyFen(EMPTY_FEN)}
            className="sah-btn px-3 py-2 min-h-[38px] text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 size={13} /> {t.editor.clearBoard}
          </button>
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
            className="sah-btn px-3 py-2 min-h-[38px] text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <FlipVertical2 size={13} /> {t.common.flip}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_1fr] gap-5 items-start">
        {/* Interactive Editor Board */}
        <div className="space-y-3">
          <div className="sah-card p-2">
            {renderPaletteRow(blackPieces, t.common.black)}
          </div>

          <div
            className="w-full aspect-square grid grid-cols-8 grid-rows-8 rounded-[4px] overflow-hidden border-[3px] border-[var(--wood-bezel)] shadow-[0_6px_24px_rgba(0,0,0,0.55)] ring-1 ring-[var(--brass)] select-none"
            aria-label={t.editor.title}
          >
            {displayRows.map((r) =>
              displayCols.map((c) => {
                const isLight = (r + c) % 2 === 0;
                const piece = board[r][c];
                const sqLabel = `${FILES[c]}${RANKS_DESC[r]}`;
                return (
                  <button
                    key={sqLabel}
                    type="button"
                    onClick={() => handleSquareClick(r, c)}
                    title={sqLabel}
                    aria-label={`${sqLabel}${piece ? ` ${piece}` : ''}`}
                    className="relative flex items-center justify-center cursor-pointer hover:brightness-95 transition"
                    style={{
                      backgroundColor: isLight ? 'var(--board-light)' : 'var(--board-dark)',
                    }}
                  >
                    {piece && (
                      <ChessPiece
                        type={piece[1].toLowerCase() as 'k' | 'q' | 'r' | 'b' | 'n' | 'p'}
                        color={piece[0] as 'w' | 'b'}
                        set={settings.pieceSet}
                        className="w-[88%] h-[88%] pointer-events-none"
                      />
                    )}
                    {c === displayCols[0] && (
                      <span
                        className="absolute top-0.5 left-1 font-display text-[9px] font-bold opacity-70 pointer-events-none"
                        style={{ color: isLight ? 'var(--board-dark)' : 'var(--board-light)' }}
                      >
                        {RANKS_DESC[r]}
                      </span>
                    )}
                    {r === displayRows[7] && (
                      <span
                        className="absolute bottom-0.5 right-1 font-display text-[9px] font-bold opacity-70 pointer-events-none"
                        style={{ color: isLight ? 'var(--board-dark)' : 'var(--board-light)' }}
                      >
                        {FILES[c]}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="sah-card p-2">
            {renderPaletteRow(whitePieces, t.common.white)}
          </div>
        </div>

        {/* Controls & FEN Panel */}
        <div className="space-y-4">
          <div className="sah-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs uppercase text-[var(--ink)]">{t.editor.tool}</span>
              <button
                type="button"
                onClick={() => setBrush('trash')}
                className={`px-3 py-2 min-h-[38px] rounded-[4px] text-xs font-display border-[1.5px] flex items-center gap-1.5 cursor-pointer ${
                  brush === 'trash' ? 'sah-btn-active' : 'sah-btn'
                }`}
              >
                <Trash2 size={13} /> {t.editor.deletePiece}
              </button>
            </div>
            <p className="font-body text-xs text-[var(--ink-muted)]">
              {t.editor.helpText}
            </p>
          </div>

          <div className="sah-card p-4 space-y-3">
            <div className="font-display text-xs uppercase text-[var(--ink)]">{t.editor.sideToMove}</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTurn('w')}
                className={`py-2 min-h-[38px] text-xs font-display cursor-pointer ${turn === 'w' ? 'sah-btn-active' : 'sah-btn'}`}
              >
                {t.editor.whiteToMove}
              </button>
              <button
                type="button"
                onClick={() => setTurn('b')}
                className={`py-2 min-h-[38px] text-xs font-display cursor-pointer ${turn === 'b' ? 'sah-btn-active' : 'sah-btn'}`}
              >
                {t.editor.blackToMove}
              </button>
            </div>

            <div className="font-display text-xs uppercase text-[var(--ink)] pt-2">{t.editor.castlingRights}</div>
            <div className="grid grid-cols-2 gap-2 text-xs font-body text-[var(--ink)]">
              {([
                ['K', t.editor.whiteShortCastle],
                ['Q', t.editor.whiteLongCastle],
                ['k', t.editor.blackShortCastle],
                ['q', t.editor.blackLongCastle],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 py-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={castling[key]}
                    onChange={(e) => setCastling((prev) => ({ ...prev, [key]: e.target.checked }))}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="sah-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs uppercase text-[var(--ink)]">FEN</span>
              <span
                className={`text-[10px] font-display px-1.5 py-0.5 rounded-[3px] border ${
                  isLegalFen
                    ? 'bg-[var(--forest)]/15 text-[var(--forest)] border-[var(--forest)]/40'
                    : 'bg-red-900/15 text-red-800 border-red-700/40'
                }`}
              >
                {isLegalFen ? t.editor.valid : t.editor.illegalPosition}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={builtFen}
                onChange={(e) => applyFen(e.target.value)}
                aria-label="Board FEN"
                className="flex-1 px-2.5 py-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)] text-xs font-mono-num text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={copyFen}
                className="sah-btn px-3 py-2 min-h-[38px] text-xs flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? t.editor.copied : t.editor.copy}
              </button>
            </div>
            {fenErr && <p className="text-xs text-red-800">{fenErr}</p>}

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={fenInput}
                onChange={(e) => setFenInput(e.target.value)}
                placeholder={t.editor.pasteFenPlaceholder}
                className="flex-1 px-2.5 py-2 rounded-[4px] bg-[var(--parchment-alt)] border border-[var(--brass)]/60 text-xs font-mono-num text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => applyFen(fenInput)}
                className="sah-btn px-3 py-2 min-h-[38px] text-xs cursor-pointer"
              >
                {t.editor.load}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                disabled={!isLegalFen}
                onClick={() => openInAnalyze({ initialFen: builtFen })}
                className="sah-btn-active py-2.5 min-h-[40px] text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Microscope size={14} /> {t.editor.analyzePosition}
              </button>
              <button
                type="button"
                disabled={!isLegalFen}
                onClick={() => openInPlay({ initialFen: builtFen, orientation })}
                className="sah-btn py-2.5 min-h-[40px] text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Swords size={14} /> {t.editor.playFromHere}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
