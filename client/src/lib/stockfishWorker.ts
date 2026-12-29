import { Chess } from 'chess.js';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface StockfishLine {
  multipv: number;
  depth: number;
  evalCp: number; // Always normalized to White's perspective
  mate?: number;  // Positive = White mates in N, negative = Black mates in N
  pvUci: string[];
  pvSan: string[];
  nps?: number;
}

export interface StockfishSearchResult {
  bestMoveUci: string;
  bestMoveSan: string;
  evalCp: number;
  mate?: number;
  depth: number;
  lines: StockfishLine[];
  source: 'stockfish-wasm';
}

function uciPvToSan(fen: string, uciMoves: string[]): string[] {
  const chess = new Chess(fen);
  const sans: string[] = [];
  for (const uci of uciMoves.slice(0, 8)) {
    if (uci.length < 4) break;
    try {
      const m = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length > 4 ? uci[4] : undefined,
      });
      if (!m) break;
      sans.push(m.san);
    } catch {
      break;
    }
  }
  return sans;
}

/**
 * Serialized singleton UCI Web Worker wrapper around Stockfish 19 WASM
 * (`/stockfish/stockfish.js` + `/stockfish/stockfish.wasm`).
 */
export class StockfishClient {
  private worker: Worker | null = null;
  private status: EngineStatus = 'idle';
  private errorMessage: string | null = null;
  private initPromise: Promise<boolean> | null = null;
  private statusListeners = new Set<(s: EngineStatus) => void>();

  // Serial search queue (one active search at a time)
  private currentSearchId = 0;
  private lineHandler: ((line: string) => void) | null = null;
  private busy = false;
  private pendingCancel: (() => void) | null = null;

  public getStatus(): EngineStatus {
    return this.status;
  }

  public getErrorMessage(): string | null {
    return this.errorMessage;
  }

  public onStatusChange(cb: (s: EngineStatus) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => this.statusListeners.delete(cb);
  }

  private setStatus(s: EngineStatus): void {
    this.status = s;
    for (const cb of this.statusListeners) cb(s);
  }

  public init(forceRetry = false): Promise<boolean> {
    if (this.status === 'ready') return Promise.resolve(true);
    if (this.status === 'error' && !forceRetry) return Promise.resolve(false);
    if (this.initPromise && !forceRetry) return this.initPromise;
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      this.errorMessage = 'Web Workers are unavailable in this browser.';
      this.setStatus('error');
      return Promise.resolve(false);
    }

    this.errorMessage = null;
    this.setStatus('loading');
    this.initPromise = new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (ok: boolean, errMsg?: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (!ok) {
          this.errorMessage = errMsg || 'Failed to initialize Stockfish 19 WASM worker.';
          console.warn('[Sah Stockfish]', this.errorMessage);
          this.worker?.terminate();
          this.worker = null;
          this.initPromise = null;
          this.setStatus('error');
        } else {
          this.errorMessage = null;
          this.setStatus('ready');
        }
        resolve(ok);
      };

      const timeout = setTimeout(() => done(false, 'Timed out waiting for uciok/readyok (12s).'), 12_000);

      try {
        const workerUrl = new URL('/stockfish/stockfish.js', window.location.origin).href;
        const w = new Worker(workerUrl);
        this.worker = w;

        let uciOk = false;
        w.onmessage = (evt: MessageEvent) => {
          const msg = typeof evt.data === 'string' ? evt.data : String(evt.data ?? '');
          const lines = msg.split(/\r?\n/);
          for (const raw of lines) {
            const line = raw.trim();
            if (!line) continue;
            if (!settled) {
              if (line === 'uciok') {
                uciOk = true;
                w.postMessage('setoption name Hash value 32');
                w.postMessage('setoption name Threads value 1');
                w.postMessage('isready');
              } else if (uciOk && line === 'readyok') {
                done(true);
              }
            }
            this.lineHandler?.(line);
          }
        };

        w.onerror = (evt) => {
          done(false, `Worker error: ${evt.message || 'failed to load /stockfish/stockfish.js'}`);
        };
        w.onmessageerror = () => {
          done(false, 'Worker message deserialization error.');
        };
        w.postMessage('uci');
      } catch (e) {
        done(false, e instanceof Error ? e.message : String(e));
      }
    });

    return this.initPromise;
  }

  public stop(): void {
    this.currentSearchId += 1;
    if (this.worker && this.busy) {
      this.worker.postMessage('stop');
    }
    this.pendingCancel?.();
  }

  /**
   * Run a UCI search on a FEN with optional MultiPV streaming updates.
   * Automatically cancels any previous active search.
   */
  public async search(params: {
    fen: string;
    depth?: number;
    movetimeMs?: number;
    multiPv?: number;
    skillLevel?: number;
    onUpdate?: (lines: StockfishLine[], depth: number) => void;
  }): Promise<StockfishSearchResult | null> {
    const ok = await this.init();
    if (!ok || !this.worker) return null;

    // Cancel any running search before launching a new one
    if (this.busy) {
      this.stop();
      await new Promise((r) => setTimeout(r, 15));
    }

    const searchId = ++this.currentSearchId;
    const worker = this.worker;
    const fenTurn = params.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const sideSign = fenTurn === 'w' ? 1 : -1;
    const multiPv = Math.max(1, Math.min(4, params.multiPv ?? 1));
    const skillLevel = Math.max(0, Math.min(20, params.skillLevel ?? 20));
    const linesMap = new Map<number, StockfishLine>();
    let bestDepth = 0;

    return new Promise<StockfishSearchResult | null>((resolve) => {
      let finished = false;
      this.busy = true;

      const finish = (result: StockfishSearchResult | null) => {
        if (finished) return;
        finished = true;
        clearTimeout(safetyTimer);
        if (this.currentSearchId === searchId) {
          this.lineHandler = null;
          this.busy = false;
          this.pendingCancel = null;
        }
        resolve(result);
      };

      this.pendingCancel = () => finish(null);
      const safetyTimer = setTimeout(() => {
        if (!finished) {
          worker.postMessage('stop');
          setTimeout(() => finish(null), 500);
        }
      }, Math.max(6000, (params.movetimeMs ?? 4000) + 8000));

      this.lineHandler = (line: string) => {
        if (this.currentSearchId !== searchId) return;

        if (line.startsWith('info ') && line.includes(' pv ')) {
          const depthMatch = line.match(/\bdepth (\d+)/);
          const mpvMatch = line.match(/\bmultipv (\d+)/);
          const cpMatch = line.match(/\bscore cp (-?\d+)/);
          const mateMatch = line.match(/\bscore mate (-?\d+)/);
          const npsMatch = line.match(/\bnps (\d+)/);
          const pvIdx = line.indexOf(' pv ');
          if (!depthMatch || pvIdx === -1) return;

          const depth = Number(depthMatch[1]);
          const multipv = mpvMatch ? Number(mpvMatch[1]) : 1;
          const pvUci = line.slice(pvIdx + 4).trim().split(/\s+/).filter(Boolean);
          let evalCp = 0;
          let mate: number | undefined;
          if (mateMatch) {
            mate = Number(mateMatch[1]) * sideSign;
            evalCp = mate > 0 ? 15000 - Math.abs(mate) * 10 : -15000 + Math.abs(mate) * 10;
          } else if (cpMatch) {
            evalCp = Number(cpMatch[1]) * sideSign;
          }

          if (depth >= bestDepth) bestDepth = depth;
          const existing = linesMap.get(multipv);
          if (!existing || depth >= existing.depth) {
            linesMap.set(multipv, {
              multipv,
              depth,
              evalCp,
              mate,
              pvUci,
              pvSan: uciPvToSan(params.fen, pvUci),
              nps: npsMatch ? Number(npsMatch[1]) : undefined,
            });
          }

          if (params.onUpdate) {
            const ordered = Array.from(linesMap.values()).sort((a, b) => a.multipv - b.multipv);
            params.onUpdate(ordered, bestDepth);
          }
          return;
        }

        if (line.startsWith('bestmove ')) {
          const bestMoveUci = line.split(/\s+/)[1] || '';
          const ordered = Array.from(linesMap.values()).sort((a, b) => a.multipv - b.multipv);
          const top = ordered[0];
          let bestMoveSan = top?.pvSan[0] || '';
          if (!bestMoveSan && bestMoveUci && bestMoveUci !== '(none)') {
            bestMoveSan = uciPvToSan(params.fen, [bestMoveUci])[0] || bestMoveUci;
          }

          finish({
            bestMoveUci: bestMoveUci === '(none)' ? '' : bestMoveUci,
            bestMoveSan,
            evalCp: top?.evalCp ?? 0,
            mate: top?.mate,
            depth: top?.depth ?? bestDepth,
            lines: ordered,
            source: 'stockfish-wasm',
          });
        }
      };

      worker.postMessage(`setoption name Skill Level value ${skillLevel}`);
      worker.postMessage(`setoption name MultiPV value ${multiPv}`);
      worker.postMessage(`position fen ${params.fen}`);

      if (params.movetimeMs) {
        worker.postMessage(`go movetime ${Math.round(params.movetimeMs)}`);
      } else {
        worker.postMessage(`go depth ${Math.max(1, Math.min(22, params.depth ?? 12))}`);
      }
    });
  }
}

export const stockfishClient = new StockfishClient();
