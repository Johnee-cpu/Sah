import { Chess } from 'chess.js';
import type { WdlStats } from '@sah/shared';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface StockfishLine {
  multipv: number;
  depth: number;
  evalCp: number; // Always normalized to White's perspective
  mate?: number;  // Positive = White mates in N, negative = Black mates in N
  wdl?: WdlStats; // Always normalized to White's perspective (win + draw + loss ≈ 1000)
  pvUci: string[];
  pvSan: string[];
  nps?: number;
}

export interface StockfishSearchResult {
  bestMoveUci: string;
  bestMoveSan: string;
  evalCp: number;
  mate?: number;
  wdl?: WdlStats;
  depth: number;
  lines: StockfishLine[];
  source: 'stockfish-wasm';
}

export interface UciLogEntry {
  ts: string;
  dir: 'in' | 'out' | 'sys';
  text: string;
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

const MAX_LOG_ENTRIES = 250;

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
  private logListeners = new Set<(entries: UciLogEntry[]) => void>();
  private uciLog: UciLogEntry[] = [];
  private hashMb = 32;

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

  public getHashMb(): number {
    return this.hashMb;
  }

  public setHashMb(mb: number): void {
    const clamped = Math.max(8, Math.min(256, Math.round(mb)));
    if (clamped === this.hashMb) return;
    this.hashMb = clamped;
    if (this.worker && this.status === 'ready') {
      this.send(`setoption name Hash value ${clamped}`);
    }
  }

  public getLog(): UciLogEntry[] {
    return this.uciLog.slice();
  }

  public clearLog(): void {
    this.uciLog = [];
    this.emitLog();
  }

  public onLog(cb: (entries: UciLogEntry[]) => void): () => void {
    this.logListeners.add(cb);
    cb(this.uciLog.slice());
    return () => this.logListeners.delete(cb);
  }

  private pushLog(dir: UciLogEntry['dir'], text: string): void {
    // Keep noisy depth=1..4 info spam trimmed only when buffer fills
    const d = new Date();
    const ts = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    this.uciLog.push({ ts, dir, text });
    if (this.uciLog.length > MAX_LOG_ENTRIES) {
      this.uciLog.splice(0, this.uciLog.length - MAX_LOG_ENTRIES);
    }
    this.emitLog();
  }

  private emitLog(): void {
    if (this.logListeners.size === 0) return;
    const snap = this.uciLog.slice();
    for (const cb of this.logListeners) cb(snap);
  }

  private send(cmd: string): void {
    if (!this.worker) return;
    this.pushLog('out', cmd);
    this.worker.postMessage(cmd);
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

  public async restart(hashMb?: number): Promise<boolean> {
    if (hashMb !== undefined) {
      this.hashMb = Math.max(8, Math.min(256, Math.round(hashMb)));
    }
    this.stop();
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // ignore
      }
      this.worker = null;
    }
    this.initPromise = null;
    this.busy = false;
    this.lineHandler = null;
    this.pendingCancel = null;
    this.setStatus('idle');
    this.pushLog('sys', `Restarting Stockfish 19 (Hash=${this.hashMb}MB)...`);
    return this.init(true);
  }

  public init(forceRetry = false): Promise<boolean> {
    if (this.status === 'ready') return Promise.resolve(true);
    if (this.status === 'error' && !forceRetry) return Promise.resolve(false);
    if (this.initPromise && !forceRetry) return this.initPromise;
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      this.errorMessage = 'Web Workers are unavailable in this browser.';
      this.pushLog('sys', this.errorMessage);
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
          this.pushLog('sys', `ERROR: ${this.errorMessage}`);
          console.warn('[Sah Stockfish]', this.errorMessage);
          this.worker?.terminate();
          this.worker = null;
          this.initPromise = null;
          this.setStatus('error');
        } else {
          this.errorMessage = null;
          this.pushLog('sys', 'Stockfish 19 ready.');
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
            // Log important lines and avoid overwhelming with currmove lines
            if (!line.startsWith('info currmove ')) {
              this.pushLog('in', line);
            }
            if (!settled) {
              if (line === 'uciok') {
                uciOk = true;
                this.send(`setoption name Hash value ${this.hashMb}`);
                this.send('setoption name Threads value 1');
                this.send('setoption name UCI_ShowWDL value true');
                this.send('isready');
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
        this.send('uci');
      } catch (e) {
        done(false, e instanceof Error ? e.message : String(e));
      }
    });

    return this.initPromise;
  }

  public stop(): void {
    this.currentSearchId += 1;
    if (this.worker && this.busy) {
      this.send('stop');
    }
    this.pendingCancel?.();
  }

  /**
   * Run a UCI search on a FEN with optional MultiPV streaming updates and WDL stats.
   * Automatically cancels any previous active search.
   */
  public async search(params: {
    fen: string;
    depth?: number;
    movetimeMs?: number;
    multiPv?: number;
    hashMb?: number;
    skillLevel?: number;
    onUpdate?: (lines: StockfishLine[], depth: number) => void;
  }): Promise<StockfishSearchResult | null> {
    if (params.hashMb !== undefined) {
      this.setHashMb(params.hashMb);
    }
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
    const multiPv = Math.max(1, Math.min(5, params.multiPv ?? 1));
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
          const wdlMatch = line.match(/\bwdl (\d+) (\d+) (\d+)/);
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

          let wdl: WdlStats | undefined;
          if (wdlMatch) {
            const w = Number(wdlMatch[1]);
            const d = Number(wdlMatch[2]);
            const l = Number(wdlMatch[3]);
            // Normalize to White's perspective
            wdl = fenTurn === 'w' ? { win: w, draw: d, loss: l } : { win: l, draw: d, loss: w };
          }

          if (depth >= bestDepth) bestDepth = depth;
          const existing = linesMap.get(multipv);
          if (!existing || depth >= existing.depth) {
            linesMap.set(multipv, {
              multipv,
              depth,
              evalCp,
              mate,
              wdl,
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
            wdl: top?.wdl,
            depth: top?.depth ?? bestDepth,
            lines: ordered,
            source: 'stockfish-wasm',
          });
        }
      };

      this.send(`setoption name Skill Level value ${skillLevel}`);
      this.send(`setoption name MultiPV value ${multiPv}`);
      this.send(`position fen ${params.fen}`);

      if (params.movetimeMs && params.movetimeMs > 0) {
        this.send(`go movetime ${Math.round(params.movetimeMs)}`);
      } else {
        this.send(`go depth ${Math.max(1, Math.min(24, params.depth ?? 12))}`);
      }
    });
  }
}

export const stockfishClient = new StockfishClient();
