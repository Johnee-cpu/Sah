import { Chess } from 'chess.js';

export function exportTextFile(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates a high-contrast snapshot PNG storyboard (or animated WebM clip)
 * directly from any game's PGN/move list using an offscreen Canvas.
 */
export function renderGameSnapshotPng(initialFen: string, moves: string[], label = 'Sah Game'): string {
  const chess = new Chess(initialFen);
  for (const m of moves) {
    try {
      chess.move(m);
    } catch {
      break;
    }
  }
  const size = 480;
  const sq = size / 8;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size + 44;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1116';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const unicodeMap: Record<string, string> = {
    wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
    bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
  };

  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      ctx.fillStyle = (r + f) % 2 === 0 ? '#ebecd0' : '#4a7a5c';
      ctx.fillRect(f * sq, r * sq, sq, sq);
      const p = board[r][f];
      if (p) {
        const glyph = unicodeMap[`${p.color}${p.type}`];
        ctx.font = `${Math.floor(sq * 0.72)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = p.color === 'w' ? '#111827' : '#0b0f14';
        ctx.fillText(glyph, f * sq + sq / 2, r * sq + sq / 2 + 2);
      }
    }
  }

  ctx.fillStyle = '#edf2f7';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label}  •  ${moves.length} plies`, 14, size + 26);

  return canvas.toDataURL('image/png');
}

export async function recordGameReplayWebm(
  initialFen: string,
  moves: string[],
  label = 'Sah Replay'
): Promise<Blob | null> {
  if (typeof MediaRecorder === 'undefined') return null;
  const chess = new Chess(initialFen);
  const size = 400;
  const sq = size / 8;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size + 36;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const stream = canvas.captureStream(8);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const unicodeMap: Record<string, string> = {
    wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
    bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
  };

  const drawFrame = (ply: number) => {
    ctx.fillStyle = '#0c1116';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        ctx.fillStyle = (r + f) % 2 === 0 ? '#ebecd0' : '#4a7a5c';
        ctx.fillRect(f * sq, r * sq, sq, sq);
        const p = board[r][f];
        if (p) {
          ctx.font = `${Math.floor(sq * 0.72)}px serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#111827';
          ctx.fillText(unicodeMap[`${p.color}${p.type}`], f * sq + sq / 2, r * sq + sq / 2 + 2);
        }
      }
    }
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${label}  •  ply ${ply}/${moves.length}`, 12, size + 22);
  };

  recorder.start();
  drawFrame(0);
  await new Promise((r) => setTimeout(r, 250));
  for (let i = 0; i < moves.length; i++) {
    try {
      chess.move(moves[i]);
    } catch {
      break;
    }
    drawFrame(i + 1);
    await new Promise((r) => setTimeout(r, 220));
  }
  await new Promise((r) => setTimeout(r, 300));
  recorder.stop();

  return new Promise((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
  });
}
