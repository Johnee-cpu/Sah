/**
 * Realistic acoustic wood-on-wood chess board sounds synthesized via Web Audio API
 * (filtered noise transient + resonant wooden body thud). Zero external MP3 assets,
 * works 100% offline in browser, PWA, iOS Safari, and Android APK.
 */

let audioCtx: AudioContext | null = null;
let unlockBound = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Unlock iOS Safari / Android WebView audio automatically on the first user touch. */
export function ensureAudioUnlocked(): void {
  if (typeof window === 'undefined' || unlockBound) return;
  unlockBound = true;
  const unlock = () => {
    const ctx = getCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function woodThud(
  ctx: AudioContext,
  t: number,
  pitch = 180,
  vol = 0.42,
  sharpness = 950
) {
  // 1. Short filtered impact noise burst (wooden piece hitting board surface)
  const len = Math.floor(ctx.sampleRate * 0.045);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.0075));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(sharpness, t);
  bp.Q.setValueAtTime(1.8, t);

  const ng = ctx.createGain();
  ng.gain.setValueAtTime(vol * 0.9, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.042);

  noise.connect(bp);
  bp.connect(ng);
  ng.connect(ctx.destination);
  noise.start(t);

  // 2. Resonant wooden board body thump
  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch * 1.45, t);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.62, t + 0.055);
  og.gain.setValueAtTime(vol, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

  osc.connect(og);
  og.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.08);
}

export type SoundKind =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promote'
  | 'end'
  | 'notify'
  | 'error';

export function playChessSound(kind: SoundKind, enabled = true): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  switch (kind) {
    case 'move':
      woodThud(ctx, now, 185, 0.45, 920);
      break;
    case 'capture':
      woodThud(ctx, now, 260, 0.42, 1650);
      woodThud(ctx, now + 0.032, 145, 0.55, 800);
      break;
    case 'castle':
      woodThud(ctx, now, 170, 0.42, 850);
      woodThud(ctx, now + 0.11, 205, 0.46, 1050);
      break;
    case 'check': {
      woodThud(ctx, now, 220, 0.46, 1300);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(880, now + 0.02);
      g.gain.setValueAtTime(0.13, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now + 0.02);
      o.stop(now + 0.25);
      break;
    }
    case 'promote': {
      woodThud(ctx, now, 210, 0.4, 1100);
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + 0.04 + idx * 0.055);
        g.gain.setValueAtTime(0.11, now + 0.04 + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22 + idx * 0.055);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + 0.04 + idx * 0.055);
        o.stop(now + 0.24 + idx * 0.055);
      });
      break;
    }
    case 'end': {
      woodThud(ctx, now, 165, 0.42, 900);
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + 0.05 + idx * 0.07);
        g.gain.setValueAtTime(0.11, now + 0.05 + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.55 + idx * 0.07);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + 0.05 + idx * 0.07);
        o.stop(now + 0.56 + idx * 0.07);
      });
      break;
    }
    case 'notify': {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(587.33, now);
      o.frequency.setValueAtTime(880, now + 0.08);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.25);
      break;
    }
    case 'error':
      woodThud(ctx, now, 115, 0.48, 420);
      woodThud(ctx, now + 0.12, 95, 0.44, 360);
      break;
  }
}
