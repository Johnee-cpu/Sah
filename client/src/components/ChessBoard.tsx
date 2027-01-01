import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { BoardPalette, MoveInputMode, PieceSetId } from '@sah/shared';
import { ChessPiece } from './PieceSVGs';
import { useApp } from '../lib/store';

export interface BoardArrow {
  from: string;
  to: string;
  color?: string;
}

interface ChessBoardProps {
  fen: string;
  orientation?: 'w' | 'b';
  onMove?: (move: { from: Square; to: Square; promotion?: string }) => boolean | void;
  interactive?: boolean;
  allowedColor?: 'w' | 'b' | 'both';
  palette?: BoardPalette;
  pieceSet?: PieceSetId;
  moveInput?: MoveInputMode;
  showCoordinates?: boolean;
  showLegalMoves?: boolean;
  lastMove?: { from: string; to: string } | null;
  arrows?: BoardArrow[];
  premoves?: Array<{ from: string; to: string }>;
  onPremove?: (move: { from: Square; to: Square; promotion?: string }) => void;
  onClearPremoves?: () => void;
  rotateTopPieces?: boolean;
  highlightSquares?: Record<string, string>;
  onSquareClick?: (square: Square) => void;
  className?: string;
}

const PALETTES: Record<BoardPalette, { light: string; dark: string; lightLabel: string; darkLabel: string }> = {
  wood:     { light: 'var(--board-light)', dark: 'var(--board-dark)', lightLabel: 'var(--board-dark)', darkLabel: 'var(--board-light)' },
  emerald:  { light: '#eaeed8', dark: '#4f7c5f', lightLabel: '#4f7c5f', darkLabel: '#eaeed8' },
  walnut:   { light: '#E6D5B8', dark: '#7A4B2A', lightLabel: '#7A4B2A', darkLabel: '#E6D5B8' },
  slate:    { light: '#dee3ea', dark: '#5b6c82', lightLabel: '#5b6c82', darkLabel: '#dee3ea' },
  ice:      { light: '#e8f1f8', dark: '#4d7ea8', lightLabel: '#4d7ea8', darkLabel: '#e8f1f8' },
  mahogany: { light: '#EFE0C9', dark: '#78281F', lightLabel: '#78281F', darkLabel: '#EFE0C9' },
  'high-contrast': { light: '#ffffff', dark: '#1f2937', lightLabel: '#000000', darkLabel: '#ffd700' },
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation = 'w',
  onMove,
  interactive = true,
  allowedColor = 'both',
  palette = 'wood',
  pieceSet = 'staunton',
  moveInput = 'both',
  showCoordinates = true,
  showLegalMoves = true,
  lastMove = null,
  arrows = [],
  premoves = [],
  onPremove,
  onClearPremoves,
  rotateTopPieces = false,
  highlightSquares = {},
  onSquareClick,
  className = '',
}) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const dragGhostRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{
    from: Square;
    piece: { color: 'w' | 'b'; type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k' };
    x: number;
    y: number;
    pointerId: number;
  } | null>(null);
  const [selected, setSelected] = useState<Square | null>(null);
  const [dragging, setDragging] = useState<{
    from: Square;
    piece: { color: 'w' | 'b'; type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k' };
    x: number;
    y: number;
  } | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square; color: 'w' | 'b' } | null>(null);
  const [userArrows, setUserArrows] = useState<BoardArrow[]>([]);
  const [userHighlights, setUserHighlights] = useState<Set<string>>(new Set());
  const rightDragFrom = useRef<Square | null>(null);

  const { settings } = useApp();
  const pal = PALETTES[palette] ?? PALETTES.wood;
  const useBlenderBoard = palette !== 'high-contrast';
  const boardTexId = palette === 'wood' ? (settings.woodTheme || 'walnut') : palette;
  const blenderBoardUrl = useBlenderBoard ? `/assets/blender/boards/${boardTexId}.png` : null;
  const bezelWoodUrl = useBlenderBoard ? `/assets/blender/woods/${settings.woodTheme || 'walnut'}.png` : null;

  const { chess, boardMap, kingInCheckSquare } = useMemo(() => {
    let c: Chess;
    try {
      c = new Chess(fen);
    } catch {
      c = new Chess();
    }
    const map = new Map<string, { color: 'w' | 'b'; type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k' }>();
    const matrix = c.board();
    let checkSq: string | null = null;
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = `${FILES[f]}${RANKS[r]}`;
        const p = matrix[r][f];
        if (p) {
          map.set(sq, { color: p.color, type: p.type });
          if (p.type === 'k' && p.color === c.turn() && c.inCheck()) {
            checkSq = sq;
          }
        }
      }
    }
    return { chess: c, boardMap: map, kingInCheckSquare: checkSq };
  }, [fen]);

  const legalTargets = useMemo(() => {
    if (!selected || !showLegalMoves) return new Set<string>();
    const piece = boardMap.get(selected);
    if (!piece) return new Set<string>();
    if (piece.color !== chess.turn()) return new Set<string>();
    const moves = chess.moves({ square: selected, verbose: true });
    return new Set(moves.map((m) => m.to));
  }, [selected, chess, boardMap, showLegalMoves]);

  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();
  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();

  const getSquareFromPoint = (clientX: number, clientY: number): Square | null => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const col = Math.floor((x / rect.width) * 8);
    const row = Math.floor((y / rect.height) * 8);
    return `${displayFiles[col]}${displayRanks[row]}` as Square;
  };

  const getSquareCenterPercent = (sq: string): { x: number; y: number } => {
    const fileIdx = displayFiles.indexOf(sq[0]);
    const rankIdx = displayRanks.indexOf(sq[1]);
    return { x: (fileIdx + 0.5) * 12.5, y: (rankIdx + 0.5) * 12.5 };
  };

  const attemptMove = (from: Square, to: Square) => {
    if (!interactive || !onMove) return;
    if (from === to) return;
    const piece = boardMap.get(from);
    if (!piece) return;

    // Premove flow if it's not this player's turn yet
    if (allowedColor !== 'both' && piece.color === allowedColor && chess.turn() !== allowedColor) {
      if (onPremove) {
        const promo = piece.type === 'p' && (to[1] === '8' || to[1] === '1') ? 'q' : undefined;
        onPremove({ from, to, promotion: promo });
      }
      setSelected(null);
      return;
    }

    if (allowedColor !== 'both' && piece.color !== allowedColor) {
      setSelected(null);
      return;
    }

    // Check promotion
    const moves = chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (moves.length === 0) {
      setSelected(null);
      return;
    }
    const isPromo = moves.some((m) => Boolean(m.promotion));
    if (isPromo) {
      setPendingPromo({ from, to, color: piece.color });
      setSelected(null);
      return;
    }

    onMove({ from, to });
    setSelected(null);
    setUserArrows([]);
    setUserHighlights(new Set());
  };

  const finishDragRef = useRef<(clientX: number, clientY: number, pointerId?: number) => void>(() => {});
  const finishDrag = (clientX: number, clientY: number, pointerId?: number) => {
    const active = draggingRef.current;
    if (!active) return;
    if (pointerId !== undefined && active.pointerId !== pointerId) return;
    const from = active.from;
    draggingRef.current = null;
    setDragging(null);
    try {
      if (pointerId !== undefined && boardRef.current?.hasPointerCapture(pointerId)) {
        boardRef.current.releasePointerCapture(pointerId);
      }
    } catch {
      // ignore
    }
    const target = getSquareFromPoint(clientX, clientY);
    if (target && target !== from) {
      attemptMove(from, target);
    }
  };
  finishDragRef.current = finishDrag;

  useEffect(() => {
    if (!dragging) return;
    const onWinMove = (e: PointerEvent) => {
      const active = draggingRef.current;
      if (!active || active.pointerId !== e.pointerId) return;
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      active.x = x;
      active.y = y;
      if (dragGhostRef.current) {
        dragGhostRef.current.style.left = `${x}px`;
        dragGhostRef.current.style.top = `${y}px`;
      }
    };
    const onWinUp = (e: PointerEvent) => {
      finishDragRef.current(e.clientX, e.clientY, e.pointerId);
    };
    const onWinCancel = (e: PointerEvent) => {
      const active = draggingRef.current;
      if (!active || active.pointerId !== e.pointerId) return;
      draggingRef.current = null;
      setDragging(null);
    };
    window.addEventListener('pointermove', onWinMove, { passive: true });
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinCancel);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinCancel);
    };
  }, [dragging]);

  const handlePointerDown = (e: React.PointerEvent, sq: Square) => {
    if (e.button === 2) {
      rightDragFrom.current = sq;
      return;
    }
    if (e.pointerType !== 'touch' && e.button !== 0) return;

    // Clear drawings on left click
    if (userArrows.length || userHighlights.size) {
      setUserArrows([]);
      setUserHighlights(new Set());
    }

    if (onSquareClick) {
      onSquareClick(sq);
      return;
    }

    if (!interactive) return;

    const piece = boardMap.get(sq);
    const canPickPiece =
      piece && (allowedColor === 'both' || piece.color === allowedColor);

    if (selected && selected !== sq) {
      const selPiece = boardMap.get(selected);
      if (selPiece && (allowedColor === 'both' || selPiece.color === allowedColor)) {
        // Attempt move if target is legal OR premove
        const isOwnTurn = selPiece.color === chess.turn();
        if (isOwnTurn && chess.moves({ square: selected, verbose: true }).some((m) => m.to === sq)) {
          attemptMove(selected, sq);
          return;
        }
        if (!isOwnTurn && onPremove && allowedColor !== 'both') {
          attemptMove(selected, sq);
          return;
        }
      }
    }

    if (canPickPiece && piece) {
      if (onClearPremoves && premoves.length > 0 && piece.color === allowedColor && chess.turn() !== allowedColor) {
        // Allow replacing premoves by picking again
      }
      setSelected(sq);
      if (moveInput !== 'tap') {
        const rect = boardRef.current?.getBoundingClientRect();
        if (rect) {
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          draggingRef.current = { from: sq, piece, x, y, pointerId: e.pointerId };
          setDragging({ from: sq, piece, x, y });
          try {
            boardRef.current?.setPointerCapture(e.pointerId);
          } catch {
            // Mobile WebViews/Safari may throw on synthetic or cancelled pointer IDs
          }
        }
      }
    } else {
      setSelected(null);
      if (onClearPremoves && premoves.length > 0) onClearPremoves();
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const active = draggingRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    active.x = x;
    active.y = y;
    if (dragGhostRef.current) {
      dragGhostRef.current.style.left = `${x}px`;
      dragGhostRef.current.style.top = `${y}px`;
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.button === 2 && rightDragFrom.current) {
      const target = getSquareFromPoint(e.clientX, e.clientY);
      const from = rightDragFrom.current;
      rightDragFrom.current = null;
      const arrowColor = e.shiftKey
        ? '#10b981'
        : e.ctrlKey || e.metaKey
          ? '#ef4444'
          : e.altKey
            ? '#3b82f6'
            : '#eab308';
      if (target) {
        if (target === from) {
          setUserHighlights((prev) => {
            const next = new Set(prev);
            if (next.has(target)) next.delete(target);
            else next.add(target);
            return next;
          });
        } else {
          setUserArrows((prev) => {
            const idx = prev.findIndex((a) => a.from === from && a.to === target);
            if (idx >= 0) return prev.filter((_, i) => i !== idx);
            return [...prev, { from, to: target, color: arrowColor }];
          });
        }
      }
      return;
    }

    finishDrag(e.clientX, e.clientY, e.pointerId);
  };

  const [focusedSq, setFocusedSq] = useState<Square | null>(null);

  const handleBoardKeyDown = (e: React.KeyboardEvent) => {
    if (!interactive) return;
    const current = focusedSq ?? (orientation === 'w' ? 'e2' : 'e7');
    const fIdx = displayFiles.indexOf(current[0]);
    const rIdx = displayRanks.indexOf(current[1]);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setFocusedSq(`${displayFiles[Math.min(7, fIdx + 1)]}${displayRanks[rIdx]}` as Square);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setFocusedSq(`${displayFiles[Math.max(0, fIdx - 1)]}${displayRanks[rIdx]}` as Square);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedSq(`${displayFiles[fIdx]}${displayRanks[Math.max(0, rIdx - 1)]}` as Square);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedSq(`${displayFiles[fIdx]}${displayRanks[Math.min(7, rIdx + 1)]}` as Square);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (selected && selected !== current) {
        const selPiece = boardMap.get(selected);
        if (selPiece && (allowedColor === 'both' || selPiece.color === allowedColor)) {
          if (chess.moves({ square: selected, verbose: true }).some((m) => m.to === current)) {
            attemptMove(selected, current);
            return;
          }
        }
      }
      const p = boardMap.get(current);
      if (p && (allowedColor === 'both' || p.color === allowedColor)) {
        setSelected(current);
      } else {
        setSelected(null);
      }
    } else if (e.key === 'Escape') {
      setSelected(null);
    }
  };

  const allArrows = [...arrows, ...userArrows];

  return (
    <div
      className={`p-2.5 rounded-[5px] border-[1.5px] border-[var(--brass)] ${className}`}
      style={{
        backgroundColor: 'var(--wood-bezel)',
        backgroundImage: bezelWoodUrl
          ? `linear-gradient(145deg, rgba(255,235,195,0.14) 0%, transparent 40%, rgba(0,0,0,0.34) 100%), url('${bezelWoodUrl}')`
          : undefined,
        backgroundSize: 'cover',
        boxShadow:
          'inset 0 1px 1px rgba(255, 238, 200, 0.35), inset 0 -2px 4px rgba(0, 0, 0, 0.5), 0 12px 28px rgba(0, 0, 0, 0.6)',
      }}
    >
      <div
        className="relative select-none touch-none w-full aspect-square rounded-[2px] overflow-hidden border-[1.5px] border-[var(--brass)] sah-board-surface"
        style={{
          boxShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.45)',
        }}
        ref={boardRef}
        tabIndex={interactive ? 0 : -1}
        role="grid"
        aria-label="Chess board — use arrow keys to move focus and Enter to select or move a piece"
        onKeyDown={handleBoardKeyDown}
        onContextMenu={(e) => e.preventDefault()}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          draggingRef.current = null;
          setDragging(null);
        }}
      >
      {/* Blender 3D Beveled Woodgrain 8x8 Board Surface (horizontally aligned so a8 & h1 are light) */}
      {blenderBoardUrl && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `url('${blenderBoardUrl}')`,
            backgroundSize: '100% 100%',
            transform: 'scaleX(-1)',
          }}
        />
      )}
      {/* 8x8 Grid */}
      <div className="relative z-[1] grid grid-cols-8 grid-rows-8 w-full h-full">
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, fIdx) => {
            const sq = `${file}${rank}` as Square;
            const isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 0;
            const piece = boardMap.get(sq);
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isSel = selected === sq;
            const isFocused = focusedSq === sq;
            const isCheck = kingInCheckSquare === sq;
            const isTarget = legalTargets.has(sq);
            const isUserHl = userHighlights.has(sq);
            const isPremoveSq = premoves.some((pm) => pm.from === sq || pm.to === sq);
            const customHl = highlightSquares[sq];
            const isBeingDragged = dragging?.from === sq;

            const bg = blenderBoardUrl ? 'transparent' : (isLight ? pal.light : pal.dark);
            const overlayStyle: React.CSSProperties = {};
            if (isCheck) {
              overlayStyle.background = 'radial-gradient(circle, rgba(185,28,28,0.88) 0%, rgba(127,29,29,0.48) 70%, transparent 100%)';
            } else if (isPremoveSq) {
              overlayStyle.background = 'rgba(30, 70, 50, 0.55)';
              overlayStyle.boxShadow = 'inset 0 0 0 1.5px #D4B475';
            } else if (isSel) {
              overlayStyle.background = 'rgba(212, 180, 117, 0.48)';
              overlayStyle.boxShadow = 'inset 0 0 0 2px #D4B475';
            } else if (isLast) {
              overlayStyle.background = 'rgba(30, 70, 50, 0.55)';
              overlayStyle.boxShadow = 'inset 0 0 0 1.5px #D4B475';
            } else if (isUserHl) {
              overlayStyle.background = 'rgba(181, 148, 91, 0.5)';
            } else if (customHl) {
              overlayStyle.background = customHl;
            }

            return (
              <div
                key={sq}
                data-square={sq}
                role="gridcell"
                aria-label={piece ? `${sq}, ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : `${sq}, empty`}
                onPointerDown={(e) => handlePointerDown(e, sq)}
                className="relative flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: bg,
                  outline: isFocused ? '3px solid #D4B475' : undefined,
                  outlineOffset: isFocused ? '-3px' : undefined,
                }}
              >
                <div className="absolute inset-0 pointer-events-none" style={overlayStyle} />

                {/* Cinzel 10px Coordinates */}
                {showCoordinates && fIdx === 0 && (
                  <span
                    className="font-display absolute top-0.5 left-1 text-[10px] font-bold leading-none pointer-events-none"
                    style={{ color: isLight ? pal.lightLabel : pal.darkLabel }}
                  >
                    {rank}
                  </span>
                )}
                {showCoordinates && rIdx === 7 && (
                  <span
                    className="font-display absolute bottom-0.5 right-1 text-[10px] font-bold leading-none pointer-events-none"
                    style={{ color: isLight ? pal.lightLabel : pal.darkLabel }}
                  >
                    {file}
                  </span>
                )}

                {/* Legal target dots */}
                {isTarget && !piece && (
                  <span className="w-[28%] h-[28%] rounded-full bg-black/22 pointer-events-none z-10" />
                )}
                {isTarget && piece && (
                  <span className="absolute inset-[5%] rounded-full border-[5px] border-black/22 pointer-events-none z-10" />
                )}

                {/* Piece */}
                {piece && !isBeingDragged && (
                  <div
                    className="w-full h-full flex items-center justify-center z-10 pointer-events-none"
                    style={{
                      transform: rotateTopPieces && piece.color === 'b' ? 'rotate(180deg)' : undefined,
                    }}
                  >
                    <ChessPiece color={piece.color} type={piece.type} set={pieceSet} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* SVG Arrow Layer */}
      {allArrows.length > 0 && (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none z-20">
          <defs>
            {allArrows.map((a, idx) => (
              <marker
                key={idx}
                id={`arrow-head-${idx}`}
                markerWidth="4"
                markerHeight="4"
                refX="2.4"
                refY="2"
                orient="auto"
              >
                <path d="M0,0 L4,2 L0,4 Z" fill={a.color || '#10b981'} fillOpacity="0.88" />
              </marker>
            ))}
          </defs>
          {allArrows.map((a, idx) => {
            const p1 = getSquareCenterPercent(a.from);
            const p2 = getSquareCenterPercent(a.to);
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy) || 1;
            const x2 = p2.x - (dx / len) * 2.8;
            const y2 = p2.y - (dy / len) * 2.8;
            return (
              <line
                key={idx}
                x1={p1.x}
                y1={p1.y}
                x2={x2}
                y2={y2}
                stroke={a.color || '#10b981'}
                strokeWidth="2.1"
                strokeOpacity="0.85"
                strokeLinecap="round"
                markerEnd={`url(#arrow-head-${idx})`}
              />
            );
          })}
        </svg>
      )}

      {/* Drag Ghost Piece */}
      {dragging && (
        <div
          ref={dragGhostRef}
          className="absolute pointer-events-none z-30 w-[13.5%] h-[13.5%]"
          style={{
            left: dragging.x,
            top: dragging.y,
            transform: 'translate(-50%, -55%) scale(1.1)',
          }}
        >
          <ChessPiece color={dragging.piece.color} type={dragging.piece.type} set={pieceSet} />
        </div>
      )}

      {/* Promotion Chooser */}
      {pendingPromo && (
        <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex items-center justify-center z-40">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-3 flex items-center gap-2 shadow-2xl">
            {(['q', 'r', 'b', 'n'] as const).map((pt) => (
              <button
                key={pt}
                onClick={() => {
                  onMove?.({ from: pendingPromo.from, to: pendingPromo.to, promotion: pt });
                  setPendingPromo(null);
                }}
                className="w-14 h-14 p-1.5 rounded-xl bg-[var(--bg-elev)] hover:bg-[var(--card-hover)] border border-[var(--border)] transition cursor-pointer"
                title={`Promote to ${pt.toUpperCase()}`}
              >
                <ChessPiece color={pendingPromo.color} type={pt} set={pieceSet} />
              </button>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
